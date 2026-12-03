import { apiRequest } from '../api.js';
import { setSession } from '../auth.js';
import { showToast } from '../ui.js';

export function renderRegister(root, onAuthChange) {
  root.innerHTML = `
    <div class="row justify-content-center animate-in">
      <div class="col-md-6 col-lg-5">
        <div class="dv-card p-4 p-md-5">
          <h3 class="fw-bold mb-1">Create your Vault</h3>
          <p class="text-muted small mb-4">Manage deadlines, documents, and timely reminders in one place.</p>
          <div id="registerError" class="alert alert-danger d-none small"></div>
          <form id="registerForm">
            <div class="mb-3">
              <label class="form-label fw-medium">Full Name</label>
              <input type="text" class="form-control" name="name" placeholder="e.g. Aarav Sharma" required />
            </div>
            <div class="mb-3">
              <label class="form-label fw-medium">Email Address</label>
              <input type="email" class="form-control" name="email" placeholder="you@example.com" required />
            </div>
            <div class="mb-4">
              <label class="form-label fw-medium">Password</label>
              <input type="password" class="form-control" name="password" minlength="6" placeholder="At least 6 characters" required />
            </div>
            <button type="submit" class="btn btn-primary w-100 py-2" id="registerBtn">
              Create Account
            </button>
          </form>
          <p class="text-center small text-muted mt-3 mb-0">
            Already have an account? <a href="#/login">Sign in</a>
          </p>
        </div>
      </div>
    </div>
  `;

  const form = document.getElementById('registerForm');
  const errorBox = document.getElementById('registerError');
  const btn = document.getElementById('registerBtn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBox.classList.add('d-none');
    btn.disabled = true;
    btn.textContent = 'Creating account...';

    try {
      const payload = {
        name: form.name.value.trim(),
        email: form.email.value.trim(),
        password: form.password.value,
      };
      const data = await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setSession(data.token, data.user);
      onAuthChange();
      showToast('Account created! Welcome to DeadlineVault.', 'success');
      window.location.hash = '#/dashboard';
    } catch (err) {
      errorBox.textContent = err.message;
      errorBox.classList.remove('d-none');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Create Account';
    }
  });
}

export function renderLogin(root, onAuthChange) {
  root.innerHTML = `
    <div class="row justify-content-center animate-in">
      <div class="col-md-6 col-lg-5">
        <div class="dv-card p-4 p-md-5">
          <h3 class="fw-bold mb-1">Welcome back</h3>
          <p class="text-muted small mb-4">Sign in to access your deadlines and document vault.</p>
          <div id="loginError" class="alert alert-danger d-none small"></div>
          <form id="loginForm">
            <div class="mb-3">
              <label class="form-label fw-medium">Email Address</label>
              <input type="email" class="form-control" name="email" placeholder="you@example.com" required />
            </div>
            <div class="mb-4">
              <label class="form-label fw-medium">Password</label>
              <input type="password" class="form-control" name="password" required />
            </div>
            <button type="submit" class="btn btn-primary w-100 py-2" id="loginBtn">
              Sign In
            </button>
          </form>
          <p class="text-center small text-muted mt-3 mb-0">
            New to DeadlineVault? <a href="#/register">Create an account</a>
          </p>
        </div>
      </div>
    </div>
  `;

  const form = document.getElementById('loginForm');
  const errorBox = document.getElementById('loginError');
  const btn = document.getElementById('loginBtn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBox.classList.add('d-none');
    btn.disabled = true;
    btn.textContent = 'Signing in...';

    try {
      const payload = {
        email: form.email.value.trim(),
        password: form.password.value,
      };
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setSession(data.token, data.user);
      onAuthChange();
      showToast('Signed in successfully.', 'success');
      window.location.hash = '#/dashboard';
    } catch (err) {
      errorBox.textContent = err.message;
      errorBox.classList.remove('d-none');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Sign In';
    }
  });
}
