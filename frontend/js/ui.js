/**
 * Escape HTML to prevent XSS when rendering user data.
 */
export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Render a Bootstrap soft badge for deadline/document/importance statuses.
 */
export function statusBadge(status) {
  const map = {
    Completed: 'badge-soft-success',
    Ready: 'badge-soft-success',
    'Due Soon': 'badge-soft-warning',
    Medium: 'badge-soft-warning',
    Overdue: 'badge-soft-danger',
    Missing: 'badge-soft-danger',
    Expired: 'badge-soft-danger',
    High: 'badge-soft-danger',
    Upcoming: 'badge-soft-primary',
    Low: 'badge-soft-neutral',
  };
  const cls = map[status] || 'badge-soft-neutral';
  return `<span class="badge rounded-pill ${cls} px-2 py-1 fw-medium">${esc(status)}</span>`;
}

/**
 * Show a temporary Bootstrap toast notification.
 */
export function showToast(message, variant = 'primary') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const id = `toast-${Date.now()}`;
  const bgClass =
    variant === 'danger'
      ? 'text-bg-danger'
      : variant === 'success'
      ? 'text-bg-success'
      : 'text-bg-primary';

  container.insertAdjacentHTML(
    'beforeend',
    `
    <div id="${id}" class="toast align-items-center ${bgClass} border-0" role="alert">
      <div class="d-flex">
        <div class="toast-body">${esc(message)}</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
      </div>
    </div>
    `
  );

  const el = document.getElementById(id);
  const toast = new bootstrap.Toast(el, { delay: 3200 });
  toast.show();
  el.addEventListener('hidden.bs.toast', () => el.remove());
}

/**
 * Render a clean loading indicator inside a container.
 */
export function renderLoading(root, text = 'Loading...') {
  root.innerHTML = `
    <div class="text-center py-5 text-muted">
      <div class="spinner-border text-primary" role="status"></div>
      <p class="mt-2 mb-0">${esc(text)}</p>
    </div>
  `;
}

/**
 * Render document readiness chips for a deadline.
 */
export function renderReadinessChips(readiness) {
  if (!readiness || readiness.total === 0) {
    return '<span class="text-muted small">No required documents linked</span>';
  }
  return readiness.documents
    .map((doc) => {
      const icon =
        doc.status === 'Ready'
          ? 'bi-check-circle-fill text-success'
          : doc.status === 'Missing'
          ? 'bi-exclamation-triangle-fill text-danger'
          : 'bi-clock-history text-danger';
      return `
        <span class="badge bg-light text-dark border me-1 mb-1 fw-normal">
          <i class="bi ${icon} me-1"></i>${esc(doc.name)} (${esc(doc.status)})
        </span>
      `;
    })
    .join('');
}
