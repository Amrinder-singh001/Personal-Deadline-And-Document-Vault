const documentModel = require('../models/documentModel');
const { toIsoDate, todayIso } = require('../utils/dates');
const { createHttpError } = require('../utils/validators');

const VALID_DOC_STATUSES = ['Ready', 'Missing', 'Expired'];

/**
 * Compute effective document status based on stored status and expiry date.
 */
function computeEffectiveDocStatus(doc, referenceDate = todayIso()) {
  if (doc.status === 'Missing') return 'Missing';
  const expiry = toIsoDate(doc.expiry_date);
  if (expiry && expiry < referenceDate) return 'Expired';
  return doc.status || 'Ready';
}

function formatDocument(doc, linkedDeadlines = [], referenceDate = todayIso()) {
  const effectiveStatus = computeEffectiveDocStatus(doc, referenceDate);
  return {
    id: doc.id,
    name: doc.name,
    docType: doc.doc_type,
    issueDate: toIsoDate(doc.issue_date),
    expiryDate: toIsoDate(doc.expiry_date),
    status: effectiveStatus,
    storedStatus: doc.status,
    notes: doc.notes || '',
    linkedDeadlines: linkedDeadlines.map((d) => ({
      id: d.id,
      title: d.title,
      dueDate: toIsoDate(d.due_date),
      isCompleted: d.is_completed,
    })),
    createdAt: doc.created_at,
    updatedAt: doc.updated_at,
  };
}

async function listDocuments(userId, filters = {}) {
  const [rows, linkedMap] = await Promise.all([
    documentModel.findAllByUser(userId),
    documentModel.findLinkedDeadlinesMap(userId),
  ]);

  const today = todayIso();
  let items = rows.map((doc) => formatDocument(doc, linkedMap.get(doc.id) || [], today));

  if (filters.status) {
    items = items.filter((d) => d.status.toLowerCase() === String(filters.status).toLowerCase());
  }
  if (filters.docType) {
    items = items.filter((d) => d.docType.toLowerCase() === String(filters.docType).toLowerCase());
  }
  if (filters.search) {
    const q = String(filters.search).toLowerCase();
    items = items.filter(
      (d) => d.name.toLowerCase().includes(q) || d.docType.toLowerCase().includes(q)
    );
  }

  return items;
}

async function getDocumentById(id, userId) {
  const doc = await documentModel.findById(id, userId);
  if (!doc) throw createHttpError(404, 'Document not found');
  const linkedMap = await documentModel.findLinkedDeadlinesMap(userId);
  return formatDocument(doc, linkedMap.get(doc.id) || []);
}

function validateDocumentPayload(payload) {
  const status = payload.status || 'Ready';
  if (!VALID_DOC_STATUSES.includes(status)) {
    throw createHttpError(400, `Status must be one of: ${VALID_DOC_STATUSES.join(', ')}`);
  }
  if (payload.issueDate && payload.expiryDate && payload.expiryDate < payload.issueDate) {
    throw createHttpError(400, 'Expiry date cannot be earlier than issue date');
  }
  return {
    name: payload.name,
    docType: payload.docType,
    issueDate: payload.issueDate || null,
    expiryDate: payload.expiryDate || null,
    status,
    notes: payload.notes || '',
  };
}

async function createDocument(userId, payload) {
  const clean = validateDocumentPayload(payload);
  const created = await documentModel.create(userId, clean);
  return formatDocument(created, []);
}

async function updateDocument(id, userId, payload) {
  const clean = validateDocumentPayload(payload);
  const updated = await documentModel.update(id, userId, clean);
  if (!updated) throw createHttpError(404, 'Document not found');
  const linkedMap = await documentModel.findLinkedDeadlinesMap(userId);
  return formatDocument(updated, linkedMap.get(updated.id) || []);
}

async function deleteDocument(id, userId) {
  const deleted = await documentModel.remove(id, userId);
  if (!deleted) throw createHttpError(404, 'Document not found');
  return { deletedId: deleted.id };
}

module.exports = {
  VALID_DOC_STATUSES,
  computeEffectiveDocStatus,
  formatDocument,
  listDocuments,
  getDocumentById,
  createDocument,
  updateDocument,
  deleteDocument,
};
