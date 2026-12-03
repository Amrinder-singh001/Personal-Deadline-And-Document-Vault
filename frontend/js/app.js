import { clearSession, getUser, isLoggedIn } from './auth.js';
import { renderLanding } from './pages/landing.js';
import { renderLogin, renderRegister } from './pages/authPages.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderDeadlineForm, renderDeadlines } from './pages/deadlines.js';
import { renderDocuments } from './pages/documents.js';
import { renderNotifications } from './pages/notifications.js';
import { renderProfile } from './pages/profile.js';

const appRoot = document.getElementById('appRoot');
const navLinks = document.getElementById('navLinks');
const navActions = document.getElementById('navActions');

let unreadBadgeCount = 0;

function updateUnreadBadge(count) {
  unreadBadgeCount = count;
  renderNavbar();
}

function renderNavbar() {
  const hash = window.location.hash || '#/';
  const loggedIn = isLoggedIn();
  const user = getUser();

  if (!loggedIn) {
    navLinks.innerHTML = '';
    navActions.innerHTML = `
      <a href="#/login" class="btn btn-outline-secondary btn-sm">Sign In</a>
      <a href="#/register" class="btn btn-primary btn-sm">Get Started</a>
    `;
    return;
  }

  const link = (href, label, icon) => `
    <li class="nav-item">
      <a class="nav-link ${hash === href ? 'active' : ''}" href="${href}">
        <i class="bi ${icon} me-1"></i>${label}
      </a>
    </li>
  `;

  navLinks.innerHTML = [
    link('#/dashboard', 'Dashboard', 'bi-speedometer2'),
    link('#/deadlines', 'Deadlines', 'bi-calendar-check'),
    link('#/documents', 'Documents', 'bi-folder2-open'),
    `
      <li class="nav-item">
        <a class="nav-link ${hash === '#/notifications' ? 'active' : ''}" href="#/notifications">
          <i class="bi bi-bell me-1"></i>Notifications
          ${
            unreadBadgeCount > 0
              ? `<span class="badge bg-danger rounded-pill ms-1">${unreadBadgeCount}</span>`
              : ''
          }
        </a>
      </li>
    `,
    link('#/profile', 'Profile', 'bi-person'),
  ].join('');

  navActions.innerHTML = `
    <span class="small text-muted d-none d-md-inline me-2">${user?.name || ''}</span>
    <button class="btn btn-outline-secondary btn-sm" id="navLogoutBtn">Sign Out</button>
  `;

  document.getElementById('navLogoutBtn')?.addEventListener('click', () => {
    clearSession();
    renderNavbar();
    window.location.hash = '#/login';
  });
}

function router() {
  const hash = window.location.hash || '#/';
  const loggedIn = isLoggedIn();

  const protectedRoutes = ['#/dashboard', '#/deadlines', '#/documents', '#/notifications', '#/profile'];
  const isProtected = protectedRoutes.some((r) => hash.startsWith(r));

  if (isProtected && !loggedIn) {
    window.location.hash = '#/login';
    return;
  }

  renderNavbar();

  if (hash === '#/' || hash === '') {
    renderLanding(appRoot);
  } else if (hash === '#/register') {
    renderRegister(appRoot, renderNavbar);
  } else if (hash === '#/login') {
    renderLogin(appRoot, renderNavbar);
  } else if (hash === '#/dashboard') {
    renderDashboard(appRoot, updateUnreadBadge);
  } else if (hash === '#/deadlines') {
    renderDeadlines(appRoot);
  } else if (hash === '#/deadlines/new') {
    renderDeadlineForm(appRoot);
  } else if (/^#\/deadlines\/(\d+)\/edit$/.test(hash)) {
    const id = hash.match(/^#\/deadlines\/(\d+)\/edit$/)[1];
    renderDeadlineForm(appRoot, id);
  } else if (hash === '#/documents') {
    renderDocuments(appRoot);
  } else if (hash === '#/notifications') {
    renderNotifications(appRoot, updateUnreadBadge);
  } else if (hash === '#/profile') {
    renderProfile(appRoot, renderNavbar);
  } else {
    renderLanding(appRoot);
  }
}

window.addEventListener('hashchange', router);
window.addEventListener('DOMContentLoaded', router);
