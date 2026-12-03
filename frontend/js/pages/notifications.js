import { apiRequest } from '../api.js';
import { esc, renderLoading, showToast, statusBadge } from '../ui.js';

export async function renderNotifications(root, onBadgeRefresh) {
  renderLoading(root, 'Checking reminders...');

  try {
    const { notifications, unreadCount } = await apiRequest('/notifications');
    if (onBadgeRefresh) onBadgeRefresh(unreadCount);

    root.innerHTML = `
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4 animate-in">
        <div>
          <h2 class="fw-bold mb-1">Notifications &amp; Reminders</h2>
          <p class="text-muted small mb-0">Deduplicated alerts at 7 days, 3 days, 1 day, and overdue milestones.</p>
        </div>
        ${
          unreadCount > 0
            ? `<button class="btn btn-outline-primary btn-sm" id="markAllReadBtn">
                 <i class="bi bi-check2-all me-1"></i>Mark All Read
               </button>`
            : ''
        }
      </div>

      ${
        notifications.length === 0
          ? '<div class="dv-card p-5 text-center text-muted">No reminders yet. Add deadlines or load Demo Mode to see alerts.</div>'
          : `<div class="d-grid gap-2 animate-in" id="notificationsList">
              ${notifications
                .map((n) => {
                  const isOverdue = n.reminderType === 'overdue';
                  return `
                    <div class="dv-card p-3 ${n.isRead ? 'opacity-75' : 'border-primary-subtle'}">
                      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
                        <div>
                          <div class="d-flex align-items-center gap-2 mb-1">
                            <span class="badge ${isOverdue ? 'badge-soft-danger' : 'badge-soft-warning'} rounded-pill text-uppercase">
                              ${esc(n.reminderType)}
                            </span>
                            ${statusBadge(n.importance)}
                            ${!n.isRead ? '<span class="badge bg-primary rounded-pill">New</span>' : ''}
                          </div>
                          <div class="fw-medium">${esc(n.message)}</div>
                          <div class="small text-muted">${esc(n.category)} · Due ${esc(n.dueDate)}</div>
                        </div>
                        ${
                          !n.isRead
                            ? `<button class="btn btn-sm btn-outline-secondary" data-read-id="${n.id}">Mark Read</button>`
                            : '<span class="small text-muted">Read</span>'
                        }
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>`
      }
    `;

    document.getElementById('markAllReadBtn')?.addEventListener('click', async () => {
      await apiRequest('/notifications/read-all', { method: 'PATCH' });
      showToast('All reminders marked as read.', 'success');
      renderNotifications(root, onBadgeRefresh);
    });

    document.getElementById('notificationsList')?.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-read-id]');
      if (!btn) return;
      await apiRequest(`/notifications/${btn.dataset.readId}/read`, { method: 'PATCH' });
      renderNotifications(root, onBadgeRefresh);
    });
  } catch (err) {
    root.innerHTML = `<div class="alert alert-danger">${esc(err.message)}</div>`;
  }
}
