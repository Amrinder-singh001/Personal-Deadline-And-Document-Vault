import { apiRequest } from '../api.js';
import { esc, renderLoading, showToast, statusBadge } from '../ui.js';

export async function renderDocuments(root) {
  renderLoading(root, 'Loading documents...');

  try {
    const { documents } = await apiRequest('/documents');

    root.innerHTML = `
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4 animate-in">
        <div>
          <h2 class="fw-bold mb-1">Document Vault</h2>
          <p class="text-muted small mb-0">Track document readiness, expiry dates, and linked deadlines.</p>
        </div>
      </div>

      <div class="row g-4">
        <!-- Quick Add / Edit Document Form -->
        <div class="col-lg-4 animate-in">
          <div class="dv-card p-4">
            <h5 class="fw-semibold mb-3" id="docFormTitle">Add Document</h5>
            <div id="docFormError" class="alert alert-danger d-none small"></div>
            <form id="documentForm">
              <input type="hidden" name="id" value="" />
              <div class="mb-3">
                <label class="form-label small fw-medium">Document Name</label>
                <input type="text" class="form-control" name="name" placeholder="e.g. Income Certificate" required />
              </div>
              <div class="mb-3">
                <label class="form-label small fw-medium">Type</label>
                <select class="form-select" name="docType">
                  <option value="Identity">Identity</option>
                  <option value="Academic">Academic</option>
                  <option value="Financial">Financial</option>
                  <option value="Medical">Medical</option>
                  <option value="Legal">Legal</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div class="row g-2 mb-3">
                <div class="col-6">
                  <label class="form-label small fw-medium">Issue Date</label>
                  <input type="date" class="form-control" name="issueDate" />
                </div>
                <div class="col-6">
                  <label class="form-label small fw-medium">Expiry Date</label>
                  <input type="date" class="form-control" name="expiryDate" />
                </div>
              </div>
              <div class="mb-3">
                <label class="form-label small fw-medium">Status</label>
                <select class="form-select" name="status">
                  <option value="Ready">Ready</option>
                  <option value="Missing">Missing</option>
                  <option value="Expired">Expired</option>
                </select>
              </div>
              <div class="mb-3">
                <label class="form-label small fw-medium">Notes</label>
                <textarea class="form-control" name="notes" rows="2" placeholder="Optional folder or renewal notes..."></textarea>
              </div>
              <div class="d-flex gap-2">
                <button type="submit" class="btn btn-primary flex-grow-1" id="saveDocBtn">Save Document</button>
                <button type="button" class="btn btn-outline-secondary d-none" id="cancelDocEditBtn">Cancel</button>
              </div>
            </form>
          </div>
        </div>

        <!-- Document Records List -->
        <div class="col-lg-8 animate-in">
          <div class="dv-card p-3 mb-3">
            <select id="docStatusFilter" class="form-select form-select-sm w-auto">
              <option value="All">All Documents (${documents.length})</option>
              <option value="Ready">Ready</option>
              <option value="Missing">Missing</option>
              <option value="Expired">Expired</option>
            </select>
          </div>
          <div id="documentsList" class="d-grid gap-3"></div>
        </div>
      </div>
    `;

    const form = document.getElementById('documentForm');
    const formTitle = document.getElementById('docFormTitle');
    const errBox = document.getElementById('docFormError');
    const cancelBtn = document.getElementById('cancelDocEditBtn');
    const filterEl = document.getElementById('docStatusFilter');
    const listEl = document.getElementById('documentsList');

    function drawDocs() {
      const status = filterEl.value;
      const filtered = documents.filter((d) => status === 'All' || d.status === status);

      if (filtered.length === 0) {
        listEl.innerHTML = '<div class="dv-card p-5 text-center text-muted">No documents found.</div>';
        return;
      }

      listEl.innerHTML = filtered
        .map(
          (doc) => `
          <div class="dv-card dv-card-hover p-3">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div>
                <div class="d-flex align-items-center gap-2 mb-1">
                  <strong>${esc(doc.name)}</strong>
                  ${statusBadge(doc.status)}
                  <span class="badge bg-light text-dark border">${esc(doc.docType)}</span>
                </div>
                <div class="small text-muted">
                  Issue: ${doc.issueDate ? esc(doc.issueDate) : '—'} ·
                  Expiry: ${doc.expiryDate ? esc(doc.expiryDate) : 'No expiry'}
                </div>
                ${doc.notes ? `<div class="small text-secondary mt-1">${esc(doc.notes)}</div>` : ''}
                ${
                  doc.linkedDeadlines.length > 0
                    ? `<div class="small text-muted mt-1">
                         Used in: ${doc.linkedDeadlines.map((d) => esc(d.title)).join(', ')}
                       </div>`
                    : ''
                }
              </div>
              <div class="d-flex gap-1">
                <button class="btn btn-sm btn-outline-secondary" data-edit-doc="${doc.id}">
                  <i class="bi bi-pencil"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" data-del-doc="${doc.id}">
                  <i class="bi bi-trash"></i>
                </button>
              </div>
            </div>
          </div>
        `
        )
        .join('');
    }

    drawDocs();
    filterEl.addEventListener('change', drawDocs);

    cancelBtn.addEventListener('click', () => {
      form.reset();
      form.id.value = '';
      formTitle.textContent = 'Add Document';
      cancelBtn.classList.add('d-none');
    });

    listEl.addEventListener('click', async (e) => {
      const editBtn = e.target.closest('[data-edit-doc]');
      if (editBtn) {
        const doc = documents.find((d) => String(d.id) === editBtn.dataset.editDoc);
        if (!doc) return;
        form.id.value = doc.id;
        form.name.value = doc.name;
        form.docType.value = doc.docType;
        form.issueDate.value = doc.issueDate || '';
        form.expiryDate.value = doc.expiryDate || '';
        form.status.value = doc.storedStatus || doc.status;
        form.notes.value = doc.notes || '';
        formTitle.textContent = 'Edit Document';
        cancelBtn.classList.remove('d-none');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const delBtn = e.target.closest('[data-del-doc]');
      if (delBtn) {
        if (!confirm('Delete this document record?')) return;
        try {
          await apiRequest(`/documents/${delBtn.dataset.delDoc}`, { method: 'DELETE' });
          showToast('Document deleted.', 'success');
          renderDocuments(root);
        } catch (err) {
          showToast(err.message, 'danger');
        }
      }
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errBox.classList.add('d-none');

      const payload = {
        name: form.name.value.trim(),
        docType: form.docType.value,
        issueDate: form.issueDate.value || null,
        expiryDate: form.expiryDate.value || null,
        status: form.status.value,
        notes: form.notes.value.trim(),
      };

      try {
        if (form.id.value) {
          await apiRequest(`/documents/${form.id.value}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
          });
          showToast('Document updated.', 'success');
        } else {
          await apiRequest('/documents', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
          showToast('Document added to vault.', 'success');
        }
        renderDocuments(root);
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove('d-none');
      }
    });
  } catch (err) {
    root.innerHTML = `<div class="alert alert-danger">${esc(err.message)}</div>`;
  }
}
