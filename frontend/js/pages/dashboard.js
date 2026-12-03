import { apiRequest } from '../api.js';
import { esc, renderLoading, renderReadinessChips, showToast, statusBadge } from '../ui.js';

export async function renderDashboard(root, onBadgeRefresh) {
  renderLoading(root, 'Loading your dashboard...');

  try {
    const data = await apiRequest('/dashboard');
    const { summary, prioritizedTimeline, documentWarnings } = data;
    if (onBadgeRefresh) onBadgeRefresh(summary.unreadNotifications);

    root.innerHTML = `
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4 animate-in">
        <div>
          <h2 class="fw-bold mb-1">Dashboard</h2>
          <p class="text-muted small mb-0">Prioritized overview of deadlines, document readiness, and reminders.</p>
        </div>
        <div class="d-flex flex-wrap gap-2">
          <button class="btn btn-outline-primary" id="loadDemoBtn">
            <i class="bi bi-magic me-1"></i>Load Busy-Month Demo
          </button>
          <a href="#/deadlines/new" class="btn btn-primary">
            <i class="bi bi-plus-lg me-1"></i>Add Deadline
          </a>
        </div>
      </div>

      <!-- KPI Summary Cards -->
      <div class="row g-3 mb-4">
        <div class="col-6 col-lg-3 animate-in stagger-1">
          <div class="dv-card dv-card-hover p-3 h-100">
            <div class="text-muted small">Total Deadlines</div>
            <div class="fs-2 fw-bold mt-1">${summary.totalDeadlines}</div>
            <div class="small text-muted">${summary.completedDeadlines} completed</div>
          </div>
        </div>
        <div class="col-6 col-lg-3 animate-in stagger-2">
          <div class="dv-card dv-card-hover p-3 h-100">
            <div class="text-muted small">Upcoming &amp; Due Soon</div>
            <div class="fs-2 fw-bold text-primary mt-1">${summary.upcomingDeadlines + summary.dueSoonDeadlines}</div>
            <div class="small text-warning">${summary.dueSoonDeadlines} due within 3 days</div>
          </div>
        </div>
        <div class="col-6 col-lg-3 animate-in stagger-3">
          <div class="dv-card dv-card-hover p-3 h-100 ${summary.overdueDeadlines > 0 ? 'border-danger pulse-urgent' : ''}">
            <div class="text-muted small">Overdue Tasks</div>
            <div class="fs-2 fw-bold text-danger mt-1">${summary.overdueDeadlines}</div>
            <div class="small text-muted">Require immediate action</div>
          </div>
        </div>
        <div class="col-6 col-lg-3 animate-in stagger-4">
          <div class="dv-card dv-card-hover p-3 h-100">
            <div class="text-muted small">Documents Readiness</div>
            <div class="fs-2 fw-bold text-success mt-1">${summary.readyDocuments}/${summary.totalDocuments}</div>
            <div class="small text-danger">${summary.missingDocuments} missing · ${summary.expiredDocuments} expired</div>
          </div>
        </div>
      </div>

      <div class="row g-4">
        <!-- Prioritized Timeline -->
        <div class="col-lg-7 animate-in">
          <div class="dv-card p-4 h-100">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <h5 class="fw-bold mb-0"><i class="bi bi-list-task me-2 text-primary"></i>Prioritized Timeline</h5>
              <a href="#/deadlines" class="small text-decoration-none">View all &rarr;</a>
            </div>
            ${
              prioritizedTimeline.length === 0
                ? `<div class="text-center py-4 text-muted">
                     <p class="mb-2">No active deadlines yet.</p>
                     <button class="btn btn-sm btn-outline-primary" id="emptyDemoBtn">Load Busy-Month Demo</button>
                   </div>`
                : `<div class="timeline-list">
                    ${prioritizedTimeline
                      .map((dl) => {
                        const dotClass =
                          dl.status === 'Overdue'
                            ? 'dot-danger'
                            : dl.status === 'Due Soon'
                            ? 'dot-warning'
                            : '';
                        return `
                          <div class="timeline-item">
                            <span class="timeline-dot ${dotClass}"></span>
                            <div class="dv-card p-3">
                              <div class="d-flex flex-wrap justify-content-between align-items-start gap-2">
                                <div>
                                  <div class="fw-semibold">${esc(dl.title)}</div>
                                  <div class="small text-muted">
                                    Due <strong>${esc(dl.dueDate)}</strong> · ${esc(dl.category)}
                                    ${dl.isRecurring ? ' · <i class="bi bi-arrow-repeat"></i> Yearly' : ''}
                                  </div>
                                </div>
                                <div class="d-flex gap-1">
                                  ${statusBadge(dl.status)}
                                  ${statusBadge(dl.importance)}
                                </div>
                              </div>
                              <div class="mt-2">${renderReadinessChips(dl.readiness)}</div>
                            </div>
                          </div>
                        `;
                      })
                      .join('')}
                  </div>`
            }
          </div>
        </div>

        <!-- Missing / Expired Document Warnings -->
        <div class="col-lg-5 animate-in">
          <div class="dv-card p-4 h-100">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <h5 class="fw-bold mb-0 text-danger">
                <i class="bi bi-exclamation-octagon me-2"></i>Document Warnings
              </h5>
              <a href="#/documents" class="small text-decoration-none">Manage Docs &rarr;</a>
            </div>
            ${
              documentWarnings.length === 0
                ? `<div class="alert alert-success small mb-0">
                     <i class="bi bi-check-circle me-1"></i>All active deadlines have ready documents!
                   </div>`
                : `<div class="d-grid gap-3">
                    ${documentWarnings
                      .map(
                        (dl) => `
                        <div class="border border-danger-subtle bg-danger-subtle bg-opacity-10 rounded-3 p-3">
                          <div class="d-flex justify-content-between align-items-start">
                            <strong class="small">${esc(dl.title)}</strong>
                            ${statusBadge(dl.status)}
                          </div>
                          <div class="small text-muted mb-2">Due ${esc(dl.dueDate)}</div>
                          <div>${renderReadinessChips(dl.readiness)}</div>
                        </div>
                      `
                      )
                      .join('')}
                  </div>`
            }
          </div>
        </div>
      </div>
    `;

    const triggerDemo = async (btn) => {
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Loading Demo...';
      try {
        await apiRequest('/demo/load', { method: 'POST' });
        showToast('Busy-Month fictional demo data loaded!', 'success');
        renderDashboard(root, onBadgeRefresh);
      } catch (err) {
        showToast(err.message, 'danger');
        btn.disabled = false;
      }
    };

    document.getElementById('loadDemoBtn')?.addEventListener('click', (e) => triggerDemo(e.currentTarget));
    document.getElementById('emptyDemoBtn')?.addEventListener('click', (e) => triggerDemo(e.currentTarget));
  } catch (err) {
    root.innerHTML = `<div class="alert alert-danger">${esc(err.message)}</div>`;
  }
}
