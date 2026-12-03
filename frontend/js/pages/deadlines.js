import { apiRequest } from '../api.js';
import { esc, renderLoading, renderReadinessChips, showToast, statusBadge } from '../ui.js';

export async function renderDeadlines(root) {
  renderLoading(root, 'Loading deadlines...');

  try {
    const { deadlines } = await apiRequest('/deadlines');

    root.innerHTML = `
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4 animate-in">
        <div>
          <h2 class="fw-bold mb-1">Deadlines</h2>
          <p class="text-muted small mb-0">Track due dates, document readiness, yearly renewals, and reschedule impact.</p>
        </div>
        <a href="#/deadlines/new" class="btn btn-primary">
          <i class="bi bi-plus-lg me-1"></i>Add Deadline
        </a>
      </div>

      <!-- Filter Bar -->
      <div class="dv-card p-3 mb-4 animate-in">
        <div class="row g-2">
          <div class="col-md-5">
            <input type="search" id="dlSearch" class="form-control" placeholder="Search title, category, or description..." />
          </div>
          <div class="col-6 col-md-4">
            <select id="dlStatusFilter" class="form-select">
              <option value="All">All Statuses</option>
              <option value="Overdue">Overdue</option>
              <option value="Due Soon">Due Soon</option>
              <option value="Upcoming">Upcoming</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
          <div class="col-6 col-md-3">
            <select id="dlImportanceFilter" class="form-select">
              <option value="All">All Importance</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>
      </div>

      <div id="deadlinesList" class="d-grid gap-3"></div>
    `;

    const listEl = document.getElementById('deadlinesList');
    const searchEl = document.getElementById('dlSearch');
    const statusEl = document.getElementById('dlStatusFilter');
    const impEl = document.getElementById('dlImportanceFilter');

    function drawList() {
      const q = searchEl.value.trim().toLowerCase();
      const status = statusEl.value;
      const imp = impEl.value;

      const filtered = deadlines.filter((d) => {
        if (status !== 'All' && d.status !== status) return false;
        if (imp !== 'All' && d.importance !== imp) return false;
        if (q && !d.title.toLowerCase().includes(q) && !d.category.toLowerCase().includes(q)) return false;
        return true;
      });

      if (filtered.length === 0) {
        listEl.innerHTML = `
          <div class="dv-card p-5 text-center text-muted">
            No deadlines match the selected filters.
          </div>
        `;
        return;
      }

      listEl.innerHTML = filtered
        .map(
          (dl) => `
          <div class="dv-card dv-card-hover p-4 animate-in">
            <div class="d-flex flex-wrap justify-content-between align-items-start gap-2">
              <div>
                <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                  <h5 class="fw-semibold mb-0 ${dl.isCompleted ? 'text-decoration-line-through text-muted' : ''}">
                    ${esc(dl.title)}
                  </h5>
                  ${statusBadge(dl.status)}
                  ${statusBadge(dl.importance)}
                  ${
                    dl.isRecurring
                      ? '<span class="badge badge-soft-primary rounded-pill"><i class="bi bi-arrow-repeat me-1"></i>Yearly</span>'
                      : ''
                  }
                </div>
                <div class="small text-muted mb-2">
                  <i class="bi bi-calendar3 me-1"></i>Due <strong>${esc(dl.dueDate)}</strong> ·
                  <i class="bi bi-tag me-1"></i>${esc(dl.category)}
                </div>
                ${dl.description ? `<p class="small text-secondary mb-2">${esc(dl.description)}</p>` : ''}
                <div>${renderReadinessChips(dl.readiness)}</div>
              </div>

              <div class="d-flex flex-wrap gap-2">
                <button class="btn btn-sm ${dl.isCompleted ? 'btn-outline-secondary' : 'btn-outline-success'}" data-complete="${dl.id}" data-next="${!dl.isCompleted}">
                  <i class="bi ${dl.isCompleted ? 'bi-arrow-counterclockwise' : 'bi-check2'} me-1"></i>
                  ${dl.isCompleted ? 'Reopen' : 'Complete'}
                </button>
                ${
                  !dl.isCompleted
                    ? `<button class="btn btn-sm btn-outline-primary" data-reschedule="${dl.id}" data-date="${esc(dl.dueDate)}">
                         <i class="bi bi-calendar-event me-1"></i>Reschedule
                       </button>`
                    : ''
                }
                <a href="#/deadlines/${dl.id}/edit" class="btn btn-sm btn-outline-secondary">
                  <i class="bi bi-pencil"></i>
                </a>
                <button class="btn btn-sm btn-outline-danger" data-delete="${dl.id}">
                  <i class="bi bi-trash"></i>
                </button>
              </div>
            </div>
          </div>
        `
        )
        .join('');
    }

    drawList();
    searchEl.addEventListener('input', drawList);
    statusEl.addEventListener('change', drawList);
    impEl.addEventListener('change', drawList);

    listEl.addEventListener('click', async (e) => {
      const completeBtn = e.target.closest('[data-complete]');
      if (completeBtn) {
        const id = completeBtn.dataset.complete;
        const nextVal = completeBtn.dataset.next === 'true';
        try {
          const res = await apiRequest(`/deadlines/${id}/complete`, {
            method: 'PATCH',
            body: JSON.stringify({ isCompleted: nextVal }),
          });
          if (res.nextRecurringDeadline) {
            showToast(`Completed! Next yearly renewal scheduled for ${res.nextRecurringDeadline.dueDate}.`, 'success');
          } else {
            showToast(nextVal ? 'Deadline marked completed.' : 'Deadline reopened.', 'success');
          }
          renderDeadlines(root);
        } catch (err) {
          showToast(err.message, 'danger');
        }
        return;
      }

      const deleteBtn = e.target.closest('[data-delete]');
      if (deleteBtn) {
        if (!confirm('Delete this deadline?')) return;
        try {
          await apiRequest(`/deadlines/${deleteBtn.dataset.delete}`, { method: 'DELETE' });
          showToast('Deadline deleted.', 'success');
          renderDeadlines(root);
        } catch (err) {
          showToast(err.message, 'danger');
        }
        return;
      }

      const rescheduleBtn = e.target.closest('[data-reschedule]');
      if (rescheduleBtn) {
        openRescheduleModal(rescheduleBtn.dataset.reschedule, rescheduleBtn.dataset.date, () => renderDeadlines(root));
      }
    });
  } catch (err) {
    root.innerHTML = `<div class="alert alert-danger">${esc(err.message)}</div>`;
  }
}

/**
 * Open the Reschedule Modal and fetch live Cascade/Impact Preview.
 */
function openRescheduleModal(deadlineId, currentDate, onSaved) {
  const modalEl = document.getElementById('rescheduleModal');
  const bodyEl = document.getElementById('rescheduleModalBody');
  const confirmBtn = document.getElementById('confirmRescheduleBtn');
  const modal = bootstrap.Modal.getOrCreateInstance(modalEl);

  bodyEl.innerHTML = `
    <div class="mb-3">
      <label class="form-label fw-medium">New Due Date</label>
      <input type="date" id="newRescheduleDate" class="form-control" value="${esc(currentDate)}" />
    </div>
    <div id="impactPreviewBox" class="small text-muted">
      Select a new date to see what else this change affects (document expiries, overlapping deadlines, and reminder shifts).
    </div>
  `;

  const dateInput = document.getElementById('newRescheduleDate');
  const impactBox = document.getElementById('impactPreviewBox');

  async function loadImpact() {
    const newDate = dateInput.value;
    if (!newDate) return;
    impactBox.innerHTML = '<div class="text-muted">Checking impact...</div>';
    try {
      const { impact } = await apiRequest(`/deadlines/${deadlineId}/reschedule-impact?newDate=${newDate}`);
      const docAlerts =
        impact.affectedDocuments.length > 0
          ? `<div class="alert alert-danger py-2 px-3 mb-2">
               <strong>Document Impact:</strong>
               <ul class="mb-0 ps-3">
                 ${impact.affectedDocuments.map((d) => `<li>${esc(d.name)} — ${esc(d.reason)}</li>`).join('')}
               </ul>
             </div>`
          : '<div class="alert alert-success py-2 px-3 mb-2">No linked document expiry conflicts for this date.</div>';

      const overlapAlerts =
        impact.overlappingDeadlines.length > 0
          ? `<div class="alert alert-warning py-2 px-3 mb-2">
               <strong>Overlapping Deadlines (±3 days):</strong>
               <ul class="mb-0 ps-3">
                 ${impact.overlappingDeadlines.map((d) => `<li>${esc(d.title)} (${esc(d.dueDate)} · ${esc(d.importance)})</li>`).join('')}
               </ul>
             </div>`
          : '<div class="text-muted mb-2">No other active deadlines within ±3 days.</div>';

      impactBox.innerHTML = `
        <div class="mb-2">New Status: ${statusBadge(impact.newStatus)}</div>
        ${docAlerts}
        ${overlapAlerts}
        <div class="bg-light rounded p-2 border">
          <strong>Updated Reminder Dates:</strong>
          7d: ${esc(impact.reminderSchedule.sevenDay)} ·
          3d: ${esc(impact.reminderSchedule.threeDay)} ·
          1d: ${esc(impact.reminderSchedule.oneDay)}
        </div>
      `;
    } catch (err) {
      impactBox.innerHTML = `<div class="text-danger">${esc(err.message)}</div>`;
    }
  }

  dateInput.addEventListener('change', loadImpact);
  loadImpact();

  confirmBtn.onclick = async () => {
    confirmBtn.disabled = true;
    try {
      await apiRequest(`/deadlines/${deadlineId}/reschedule`, {
        method: 'PATCH',
        body: JSON.stringify({ newDate: dateInput.value }),
      });
      modal.hide();
      showToast('Deadline rescheduled and reminders updated.', 'success');
      onSaved();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      confirmBtn.disabled = false;
    }
  };

  modal.show();
}

export async function renderDeadlineForm(root, editId = null) {
  renderLoading(root, 'Loading form...');

  try {
    const [{ documents }, existingData] = await Promise.all([
      apiRequest('/documents'),
      editId ? apiRequest(`/deadlines/${editId}`) : Promise.resolve(null),
    ]);
    const dl = existingData?.deadline || null;
    const selectedDocIds = new Set((dl?.readiness?.documents || []).map((d) => d.id));

    root.innerHTML = `
      <div class="row justify-content-center animate-in">
        <div class="col-lg-8">
          <div class="dv-card p-4 p-md-5">
            <div class="d-flex justify-content-between align-items-center mb-4">
              <h3 class="fw-bold mb-0">${dl ? 'Edit Deadline' : 'Add New Deadline'}</h3>
              <a href="#/deadlines" class="btn btn-sm btn-outline-secondary">Back</a>
            </div>
            <div id="dlFormError" class="alert alert-danger d-none small"></div>
            <form id="deadlineForm">
              <div class="row g-3">
                <div class="col-md-8">
                  <label class="form-label fw-medium">Title</label>
                  <input type="text" class="form-control" name="title" value="${esc(dl?.title || '')}" placeholder="e.g. Semester Tuition Fee Payment" required />
                </div>
                <div class="col-md-4">
                  <label class="form-label fw-medium">Category</label>
                  <select class="form-select" name="category">
                    ${['Fees', 'Scholarship', 'Exam', 'Renewal', 'Tax', 'Other']
                      .map((c) => `<option value="${c}" ${dl?.category === c ? 'selected' : ''}>${c}</option>`)
                      .join('')}
                  </select>
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">Due Date</label>
                  <input type="date" class="form-control" name="dueDate" value="${esc(dl?.dueDate || '')}" required />
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">Importance</label>
                  <select class="form-select" name="importance">
                    ${['High', 'Medium', 'Low']
                      .map((imp) => `<option value="${imp}" ${(dl?.importance || 'Medium') === imp ? 'selected' : ''}>${imp}</option>`)
                      .join('')}
                  </select>
                </div>
                <div class="col-12">
                  <label class="form-label fw-medium">Description</label>
                  <textarea class="form-control" name="description" rows="2" placeholder="Optional notes or portal link...">${esc(dl?.description || '')}</textarea>
                </div>
                <div class="col-12">
                  <div class="form-check">
                    <input class="form-check-input" type="checkbox" id="isRecurringCheck" name="isRecurring" ${dl?.isRecurring ? 'checked' : ''} />
                    <label class="form-check-label" for="isRecurringCheck">
                      Repeat yearly (automatically schedules next year's renewal when completed)
                    </label>
                  </div>
                </div>
                <div class="col-12">
                  <label class="form-label fw-medium">Required Documents</label>
                  ${
                    documents.length === 0
                      ? '<div class="small text-muted">No documents in vault yet. <a href="#/documents">Add documents first</a>.</div>'
                      : `<div class="row g-2">
                          ${documents
                            .map(
                              (doc) => `
                              <div class="col-md-6">
                                <label class="d-flex align-items-center gap-2 border rounded p-2 bg-light">
                                  <input class="form-check-input mt-0" type="checkbox" name="documentIds" value="${doc.id}" ${selectedDocIds.has(doc.id) ? 'checked' : ''} />
                                  <span class="small flex-grow-1">${esc(doc.name)}</span>
                                  ${statusBadge(doc.status)}
                                </label>
                              </div>
                            `
                            )
                            .join('')}
                        </div>`
                  }
                </div>
              </div>
              <div class="mt-4 d-flex gap-2">
                <button type="submit" class="btn btn-primary px-4" id="saveDlBtn">
                  ${dl ? 'Save Changes' : 'Create Deadline'}
                </button>
                <a href="#/deadlines" class="btn btn-outline-secondary">Cancel</a>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;

    const form = document.getElementById('deadlineForm');
    const errBox = document.getElementById('dlFormError');
    const saveBtn = document.getElementById('saveDlBtn');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errBox.classList.add('d-none');
      saveBtn.disabled = true;

      const checkedDocs = Array.from(form.querySelectorAll('input[name="documentIds"]:checked')).map((el) =>
        Number(el.value)
      );

      const payload = {
        title: form.title.value.trim(),
        category: form.category.value,
        dueDate: form.dueDate.value,
        importance: form.importance.value,
        description: form.description.value.trim(),
        isRecurring: form.isRecurring.checked,
        documentIds: checkedDocs,
      };

      try {
        if (dl) {
          await apiRequest(`/deadlines/${dl.id}`, { method: 'PUT', body: JSON.stringify(payload) });
          showToast('Deadline updated.', 'success');
        } else {
          await apiRequest('/deadlines', { method: 'POST', body: JSON.stringify(payload) });
          showToast('Deadline created.', 'success');
        }
        window.location.hash = '#/deadlines';
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove('d-none');
        saveBtn.disabled = false;
      }
    });
  } catch (err) {
    root.innerHTML = `<div class="alert alert-danger">${esc(err.message)}</div>`;
  }
}
