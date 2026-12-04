const { toIsoDate, todayIso, diffDays } = require('../utils/dates');
const { computeEffectiveDocStatus } = require('./documentService');

/**
 * Compute deadline lifecycle status:
 * Completed | Overdue | Due Soon (<= 3 days) | Upcoming
 */
function computeDeadlineStatus(deadline, referenceDate = todayIso()) {
  if (deadline.is_completed) return 'Completed';
  const dueIso = toIsoDate(deadline.due_date);
  const remaining = diffDays(referenceDate, dueIso);
  if (remaining < 0) return 'Overdue';
  if (remaining <= 3) return 'Due Soon';
  return 'Upcoming';
}

/**
 * Evaluate readiness of required documents linked to a deadline.
 */
function computeReadiness(linkedDocs = [], referenceDate = todayIso()) {
  let readyCount = 0;
  let missingCount = 0;
  let expiredCount = 0;

  const documents = linkedDocs.map((doc) => {
    const effectiveStatus = computeEffectiveDocStatus(doc, referenceDate);
    if (effectiveStatus === 'Ready') readyCount += 1;
    else if (effectiveStatus === 'Missing') missingCount += 1;
    else if (effectiveStatus === 'Expired') expiredCount += 1;

    return {
      id: doc.id,
      name: doc.name,
      docType: doc.doc_type,
      expiryDate: toIsoDate(doc.expiry_date),
      status: effectiveStatus,
    };
  });

  return {
    total: documents.length,
    readyCount,
    missingCount,
    expiredCount,
    hasWarning: missingCount > 0 || expiredCount > 0,
    documents,
  };
}

module.exports = {
  computeDeadlineStatus,
  computeReadiness,
};
