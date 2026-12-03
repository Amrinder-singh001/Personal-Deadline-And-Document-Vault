import { apiRequest } from '../api.js';
import { clearSession, getUser } from '../auth.js';
import { esc, renderLoading, showToast } from '../ui.js';

export async function renderProfile(root, onAuthChange) {
  renderLoading(root, 'Loading profile...');

  try {
    const data = await apiRequest('/auth/me');
    const user = data.user || getUser();

    root.innerHTML = `
      <div class="row justify-content-center animate-in">
        <div class="col-lg-7">
          <div class="dv-card p-4 p-md-5">
            <div class="d-flex align-items-center gap-3 mb-4">
              <div class="brand-icon" style="width:48px;height:48px;font-size:1.4rem;">
                <i class="bi bi-person"></i>
              </div>
              <div>
                <h3 class="fw-bold mb-0">${esc(user.name)}</h3>
                <div class="text-muted small">${esc(user.email)}</div>
              </div>
            </div>

            <div class="border-top pt-4 mb-4">
              <h6 class="fw-semibold mb-2">Hackathon Demo Controls</h6>
              <p class="small text-muted mb-3">
                Reset your vault with strictly fictional Busy-Month data (overlapping deadlines, overdue/completed tasks, and missing/expired documents).
              </p>
              <button class="btn btn-outline-primary" id="profileDemoBtn">
                <i class="bi bi-magic me-1"></i>Load / Reset Busy-Month Demo Data
              </button>
            </div>

            <div class="border-top pt-4">
              <button class="btn btn-outline-danger" id="profileLogoutBtn">
                <i class="bi bi-box-arrow-right me-1"></i>Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById('profileDemoBtn').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      try {
        await apiRequest('/demo/load', { method: 'POST' });
        showToast('Busy-Month demo data loaded!', 'success');
        window.location.hash = '#/dashboard';
      } catch (err) {
        showToast(err.message, 'danger');
        btn.disabled = false;
      }
    });

    document.getElementById('profileLogoutBtn').addEventListener('click', () => {
      clearSession();
      onAuthChange();
      showToast('Signed out.', 'primary');
      window.location.hash = '#/login';
    });
  } catch (err) {
    root.innerHTML = `<div class="alert alert-danger">${esc(err.message)}</div>`;
  }
}
