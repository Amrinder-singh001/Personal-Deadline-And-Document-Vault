const { pool } = require('../config/db');
const { todayIso, addDays } = require('../utils/dates');
const { syncRemindersForUser } = require('./reminderService');

/**
 * Populate a synthetic "Busy Month" fictional dataset for the authenticated user.
 * Replaces existing user deadlines/documents so the demo can be cleanly reset anytime.
 */
async function loadBusyMonthDemo(userId) {
  const today = todayIso();
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    await client.query('DELETE FROM notifications WHERE user_id = $1', [userId]);
    await client.query('DELETE FROM deadlines WHERE user_id = $1', [userId]);
    await client.query('DELETE FROM documents WHERE user_id = $1', [userId]);

    // 1. Seed fictional documents (Ready, Missing, Expired)
    const docsInput = [
      {
        name: 'Student Photo ID Card',
        docType: 'Identity',
        issueDate: addDays(today, -300),
        expiryDate: addDays(today, 365),
        status: 'Ready',
        notes: 'Fictional campus ID card verified and stored.',
      },
      {
        name: 'Previous Semester Marksheet',
        docType: 'Academic',
        issueDate: addDays(today, -120),
        expiryDate: null,
        status: 'Ready',
        notes: 'Official transcript PDF ready for scholarship portal.',
      },
      {
        name: 'Family Income Certificate',
        docType: 'Financial',
        issueDate: addDays(today, -400),
        expiryDate: addDays(today, -15),
        status: 'Expired',
        notes: 'Expired 15 days ago — renewal required for fee waiver.',
      },
      {
        name: 'Bonafide Enrollment Letter',
        docType: 'Academic',
        issueDate: null,
        expiryDate: null,
        status: 'Missing',
        notes: 'Pending signature from registrar office.',
      },
      {
        name: 'Passport Booklet (Sample)',
        docType: 'Identity',
        issueDate: addDays(today, -3600),
        expiryDate: addDays(today, 12),
        status: 'Ready',
        notes: 'Expires in 12 days — check if rescheduling affects validity.',
      },
      {
        name: 'Health Insurance Policy Card',
        docType: 'Medical',
        issueDate: addDays(today, -350),
        expiryDate: addDays(today, 15),
        status: 'Ready',
        notes: 'Annual household policy schedule.',
      },
      {
        name: 'Address Proof Utility Bill',
        docType: 'Legal',
        issueDate: addDays(today, -20),
        expiryDate: addDays(today, 70),
        status: 'Ready',
        notes: 'Recent fictional electricity statement.',
      },
    ];

    const docIds = {};
    for (const d of docsInput) {
      const res = await client.query(
        `INSERT INTO documents (user_id, name, doc_type, issue_date, expiry_date, status, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id`,
        [userId, d.name, d.docType, d.issueDate, d.expiryDate, d.status, d.notes]
      );
      docIds[d.name] = res.rows[0].id;
    }

    // 2. Seed overlapping "Busy Month" deadlines
    const deadlinesInput = [
      {
        title: 'State Merit Scholarship Renewal',
        category: 'Scholarship',
        dueDate: addDays(today, -2),
        importance: 'High',
        description: 'Annual scholarship renewal submission with income certificate and marksheet.',
        isRecurring: true,
        isCompleted: false,
        docs: ['Previous Semester Marksheet', 'Family Income Certificate', 'Bonafide Enrollment Letter'],
      },
      {
        title: 'Semester Tuition Fee Payment',
        category: 'Fees',
        dueDate: addDays(today, 1),
        importance: 'High',
        description: 'Pay semester tuition before late-fine window starts.',
        isRecurring: true,
        isCompleted: false,
        docs: ['Student Photo ID Card', 'Family Income Certificate'],
      },
      {
        title: 'End-Semester Exam Registration Form',
        category: 'Exam',
        dueDate: addDays(today, 3),
        importance: 'High',
        description: 'Submit exam form and verify hall ticket eligibility.',
        isRecurring: false,
        isCompleted: false,
        docs: ['Student Photo ID Card', 'Previous Semester Marksheet'],
      },
      {
        title: 'Hostel Mess & Room Renewal',
        category: 'Fees',
        dueDate: addDays(today, 6),
        importance: 'Medium',
        description: 'Confirm next term hostel allocation and deposit receipt.',
        isRecurring: true,
        isCompleted: false,
        docs: ['Student Photo ID Card', 'Bonafide Enrollment Letter'],
      },
      {
        title: 'Household Health Insurance Renewal',
        category: 'Renewal',
        dueDate: addDays(today, 7),
        importance: 'High',
        description: 'Yearly family medical policy premium payment.',
        isRecurring: true,
        isCompleted: false,
        docs: ['Health Insurance Policy Card', 'Address Proof Utility Bill'],
      },
      {
        title: 'Passport Renewal Appointment',
        category: 'Renewal',
        dueDate: addDays(today, 10),
        importance: 'Medium',
        description: 'Book renewal slot before current booklet expires.',
        isRecurring: false,
        isCompleted: false,
        docs: ['Passport Booklet (Sample)', 'Address Proof Utility Bill'],
      },
      {
        title: 'Library Book & Lab Clearance',
        category: 'Other',
        dueDate: addDays(today, 18),
        importance: 'Low',
        description: 'Return borrowed reference books before term end.',
        isRecurring: false,
        isCompleted: false,
        docs: ['Student Photo ID Card'],
      },
      {
        title: 'Annual Vehicle PUC & Tax Check',
        category: 'Tax',
        dueDate: addDays(today, -6),
        importance: 'Medium',
        description: 'Completed earlier this month.',
        isRecurring: true,
        isCompleted: true,
        docs: ['Address Proof Utility Bill'],
      },
    ];

    for (const dl of deadlinesInput) {
      const res = await client.query(
        `INSERT INTO deadlines
          (user_id, title, category, due_date, importance, description, is_recurring, recurrence_interval, is_completed, completed_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CASE WHEN $9 THEN NOW() ELSE NULL END)
         RETURNING id`,
        [
          userId,
          dl.title,
          dl.category,
          dl.dueDate,
          dl.importance,
          dl.description,
          dl.isRecurring,
          dl.isRecurring ? 'yearly' : null,
          dl.isCompleted,
        ]
      );
      const deadlineId = res.rows[0].id;

      for (const docName of dl.docs) {
        const docId = docIds[docName];
        if (docId) {
          await client.query(
            'INSERT INTO deadline_documents (deadline_id, document_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
            [deadlineId, docId]
          );
        }
      }
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  await syncRemindersForUser(userId);
  return {
    message: 'Fictional Busy-Month demo data loaded successfully',
    documentsSeeded: 7,
    deadlinesSeeded: 8,
  };
}

module.exports = { loadBusyMonthDemo };
