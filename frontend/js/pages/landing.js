import { isLoggedIn } from '../auth.js';

export function renderLanding(root) {
  const loggedIn = isLoggedIn();

  root.innerHTML = `
    <section class="dv-card p-4 p-md-5 mb-4 animate-in">
      <div class="row align-items-center g-4">
        <div class="col-lg-7">
          <span class="badge badge-soft-primary rounded-pill px-3 py-2 mb-3">
            <i class="bi bi-shield-check me-1"></i>RBU-HK-30 · Personal Deadline &amp; Document Vault
          </span>
          <h1 class="display-6 fw-bold mb-3">
            Never miss a fee, form, or document renewal again.
          </h1>
          <p class="lead text-muted mb-4">
            DeadlineVault brings your time-sensitive deadlines, required paperwork readiness,
            smart reminders, and yearly renewals into one calm, organized household vault.
          </p>
          <div class="d-flex flex-wrap gap-2">
            ${
              loggedIn
                ? `<a href="#/dashboard" class="btn btn-primary btn-lg px-4">
                     <i class="bi bi-speedometer2 me-2"></i>Open Dashboard
                   </a>`
                : `<a href="#/register" class="btn btn-primary btn-lg px-4">
                     <i class="bi bi-person-plus me-2"></i>Get Started Free
                   </a>
                   <a href="#/login" class="btn btn-outline-secondary btn-lg px-4">
                     Sign In
                   </a>`
            }
          </div>
        </div>
        <div class="col-lg-5">
          <div class="dv-card bg-light p-4">
            <h6 class="text-uppercase text-muted small fw-bold mb-3">What DeadlineVault Solves</h6>
            <ul class="list-unstyled mb-0 d-grid gap-3">
              <li class="d-flex gap-3">
                <i class="bi bi-check2-circle text-success fs-5"></i>
                <div>
                  <strong>Document Readiness Checks</strong>
                  <div class="small text-muted">Spot Missing or Expired papers before a deadline hits.</div>
                </div>
              </li>
              <li class="d-flex gap-3">
                <i class="bi bi-bell text-primary fs-5"></i>
                <div>
                  <strong>Smart 7d / 3d / 1d Reminders</strong>
                  <div class="small text-muted">Deduplicated alerts for upcoming and overdue tasks.</div>
                </div>
              </li>
              <li class="d-flex gap-3">
                <i class="bi bi-arrow-repeat text-warning fs-5"></i>
                <div>
                  <strong>Yearly Renewals &amp; Reschedule Impact</strong>
                  <div class="small text-muted">See which documents or overlapping tasks a date change affects.</div>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>

    <section class="row g-3">
      <div class="col-md-4 animate-in stagger-1">
        <div class="dv-card dv-card-hover p-4 h-100">
          <div class="fs-4 text-primary mb-2"><i class="bi bi-calendar2-check"></i></div>
          <h5 class="fw-semibold">Prioritized Timeline</h5>
          <p class="text-muted small mb-0">
            See Overdue, Due Soon, and Upcoming tasks sorted by urgency and importance during busy months.
          </p>
        </div>
      </div>
      <div class="col-md-4 animate-in stagger-2">
        <div class="dv-card dv-card-hover p-4 h-100">
          <div class="fs-4 text-success mb-2"><i class="bi bi-folder2-open"></i></div>
          <h5 class="fw-semibold">Central Document Vault</h5>
          <p class="text-muted small mb-0">
            Track Ready, Missing, and Expired documents with automatic expiry detection and deadline links.
          </p>
        </div>
      </div>
      <div class="col-md-4 animate-in stagger-3">
        <div class="dv-card dv-card-hover p-4 h-100">
          <div class="fs-4 text-warning mb-2"><i class="bi bi-lightning-charge"></i></div>
          <h5 class="fw-semibold">Busy-Month Demo Mode</h5>
          <p class="text-muted small mb-0">
            Load realistic fictional overlapping deadlines and missing-document warnings in one click.
          </p>
        </div>
      </div>
    </section>
  `;
}
