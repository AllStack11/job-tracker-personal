/* ============================================================
   Job Tracker — frontend logic
   ============================================================ */

const STATUSES = [
  { id: 'Saved', color: '#8b8e96' },
  { id: 'Applied', color: '#4d7cfe' },
  { id: 'Interviewing', color: '#8b5cf6' },
  { id: 'Offer', color: '#2fbf71' },
  { id: 'Rejected', color: '#f2555e' },
];
const STATUS_COLORS = Object.fromEntries(STATUSES.map((s) => [s.id, s.color]));
const AVATAR_COLORS = ['#5e6ad2', '#4d7cfe', '#8b5cf6', '#2fbf71', '#e8a33d', '#f2555e', '#2fb5c9', '#d262c6', '#7a6ff0', '#3dbf8f'];

let applications = [];
let filter = 'All';
let query = '';
let editingId = null;
let selectedStatus = 'Applied';
let lastChangedId = null;

const $ = (sel) => document.querySelector(sel);
const statsEl = $('#stats');
const filtersEl = $('#filters');
const listEl = $('#list');
const emptyEl = $('#empty');
const searchEl = $('#search');
const newBtn = $('#new-btn');
const emptyCta = $('#empty-cta');
const modal = $('#modal');
const modalForm = $('#modal-form');
const modalTitle = $('#modal-title');
const mCompany = $('#m-company');
const mRole = $('#m-role');
const mLink = $('#m-link');
const mStatus = $('#m-status');
const mDate = $('#m-date');
const mNotes = $('#m-notes');
const mSave = $('#m-save');
const modalClose = $('#modal-close');
const modalCancel = $('#modal-cancel');
const popover = $('#popover');
const toasts = $('#toasts');
const appShell = $('.app');
const loginScreen = $('#login');
const loginForm = $('#login-form');
const loginPassword = $('#login-password');
const loginError = $('#login-error');
const logoutBtn = $('#logout-btn');

/* ---------- Helpers ---------- */
async function api(path, opts = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  let data = null;
  try { data = await res.json(); } catch { /* no body */ }
  if (res.status === 401 && path !== '/api/login') {
    showLogin();
  }
  return { ok: res.ok, status: res.status, data };
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function formatDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function daysAgo(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const then = new Date(y, m - 1, d);
  const diff = Math.round((Date.now() - then.getTime()) / 86400000);
  if (diff === 0) return 'today';
  if (diff === 1) return '1d ago';
  if (diff < 0) return 'upcoming';
  return `${diff}d ago`;
}

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function companyColor(name) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

function toast(message, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span class="toast-dot"></span>${escapeHtml(message)}`;
  toasts.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 300);
  }, 2600);
}

/* ---------- Auth ---------- */
function showLogin() {
  appShell.hidden = true;
  loginScreen.hidden = false;
  loginPassword.focus();
}

function showApp() {
  appShell.hidden = false;
  loginScreen.hidden = true;
}

async function checkSession() {
  const res = await api('/api/session');
  return res.ok && res.data?.authenticated === true;
}

async function boot() {
  const authed = await checkSession();
  if (authed) {
    showApp();
    listEl.innerHTML = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
    await loadApplications();
  } else {
    showLogin();
  }
}

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const password = loginPassword.value;
  if (!password) return;
  loginError.hidden = true;
  const res = await api('/api/login', { method: 'POST', body: JSON.stringify({ password }) });
  if (res.ok) {
    loginPassword.value = '';
    showApp();
    listEl.innerHTML = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
    await loadApplications();
  } else {
    loginError.textContent = res.data?.error || 'Login failed';
    loginError.hidden = false;
  }
});

logoutBtn.addEventListener('click', async () => {
  await api('/api/logout', { method: 'POST' });
  applications = [];
  showLogin();
});

/* ---------- Data ---------- */
async function loadApplications() {
  const res = await api('/api/applications');
  if (!res.ok) { toast(res.data?.error || 'Failed to load applications', 'error'); renderAll(); return; }
  applications = res.data.applications || [];
  renderAll();
}

function visible() {
  let list = applications.slice();
  if (filter !== 'All') list = list.filter((a) => a.status === filter);
  const q = query.trim().toLowerCase();
  if (q) list = list.filter((a) => `${a.company} ${a.role}`.toLowerCase().includes(q));
  list.sort((a, b) => {
    if (a.applied_date !== b.applied_date) return b.applied_date.localeCompare(a.applied_date);
    return (b.created_at || '').localeCompare(a.created_at || '');
  });
  return list;
}

/* ---------- Render ---------- */
function renderAll() {
  renderStats();
  renderFilters();
  renderList();
}

function countStatus(status) {
  return applications.filter((a) => a.status === status).length;
}
function renderStats() {
  const total = applications.length;
  const interviewing = countStatus('Interviewing');
  const offers = countStatus('Offer');
  const responded = countStatus('Applied') + interviewing + offers + countStatus('Rejected');
  const advanced = interviewing + offers;
  const rate = responded > 0 ? Math.round((advanced / responded) * 100) : null;

  const items = [
    { label: 'Total applications', value: total, color: 'var(--accent)', sub: `${countStatus('Saved')} saved` },
    { label: 'Interviewing', value: interviewing, color: '#8b5cf6', sub: 'in progress' },
    { label: 'Offers', value: offers, color: '#2fbf71', sub: 'received' },
    { label: 'Response rate', value: rate === null ? '—' : `${rate}%`, color: '#4d7cfe', sub: 'to interview / offer' },
  ];

  statsEl.innerHTML = items.map((it, i) => `
    <div class="stat" style="--c:${it.color}; animation-delay:${i * 40}ms">
      <div class="stat-value">${it.value}</div>
      <div class="stat-label">${it.label}</div>
      <div class="stat-sub">${it.sub}</div>
    </div>
  `).join('');

  items.forEach((it, i) => {
    if (typeof it.value === 'number') {
      animateCounter(statsEl.querySelectorAll('.stat-value')[i], it.value, i);
    }
  });
}

function animateCounter(el, to, i) {
  const dur = 500 + i * 90;
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = Math.round(to * eased);
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function renderFilters() {
  const counts = {};
  STATUSES.forEach((s) => { counts[s.id] = 0; });
  applications.forEach((a) => { if (counts[a.status] !== undefined) counts[a.status]++; });

  const tabs = [{ id: 'All', label: 'All', count: applications.length, color: null }]
    .concat(STATUSES.map((s) => ({ id: s.id, label: s.id, count: counts[s.id], color: s.color })));

  filtersEl.innerHTML = tabs.map((t) => `
    <button class="filter-pill ${filter === t.id ? 'active' : ''}" data-filter="${t.id}" style="${t.color ? `--c:${t.color}` : ''}">
      ${t.label} <span class="count">${t.count}</span>
    </button>
  `).join('');
}

function renderList() {
  const list = visible();
  emptyEl.hidden = list.length > 0;
  listEl.innerHTML = list.map((a, i) => cardHTML(a, i)).join('');
}

const CHEVRON = '<svg class="chevron" viewBox="0 0 16 16" width="11" height="11" fill="none" aria-hidden="true"><path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const EDIT_ICON = '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true"><path d="M11.4 2.6l2 2L5.5 12.5 2.6 13.4l.9-2.9 7.9-7.9z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>';
const TRASH_ICON = '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true"><path d="M2.75 4.25h10.5M6.5 4.25V2.75h3v1.5M4 4.25l.6 8.25h6.8L12 4.25" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const LINK_ICON = '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true"><path d="M6.6 9.4l2.8-2.8M7.6 5.1L6 3.5a2 2 0 1 0-2.8 2.8l1.6 1.6M8.4 10.9l1.6 1.6a2 2 0 1 0 2.8-2.8l-1.6-1.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function normalizeLink(link) {
  if (!link) return '';
  return /^https?:\/\//i.test(link) ? link : `https://${link}`;
}

function cardHTML(a, i) {
  const color = STATUS_COLORS[a.status] || 'var(--gray)';
  const initial = (a.company.trim()[0] || '?').toUpperCase();
  const avatar = companyColor(a.company);
  return `
    <article class="card ${a.id === lastChangedId ? 'flash' : ''}" data-id="${a.id}" style="animation-delay:${Math.min(i, 12) * 30}ms">
      <div class="avatar" style="--av:${avatar}">${initial}</div>
      <div class="card-body">
        <div class="card-row">
          <div class="card-main">
            <h3 class="card-company">${escapeHtml(a.company)}</h3>
            <span class="card-role">${escapeHtml(a.role)}</span>
          </div>
          <button class="status-pill" data-action="status" data-status="${a.status}" style="--c:${color}" aria-haspopup="menu" aria-expanded="false">
            <span class="dot"></span>${a.status}${CHEVRON}
          </button>
        </div>
        ${a.notes ? `<p class="card-notes">${escapeHtml(a.notes)}</p>` : ''}
        <div class="card-meta">
          <span class="meta-date">${formatDate(a.applied_date)}</span>
          <span class="meta-dot">·</span>
          <span class="meta-ago">${daysAgo(a.applied_date)}</span>
          ${a.link ? `<a class="card-link" href="${escapeHtml(normalizeLink(a.link))}" target="_blank" rel="noopener noreferrer" title="Open application link" aria-label="Open application link">${LINK_ICON}</a>` : ''}
          <span class="card-actions">
            <button class="icon-btn" data-action="edit" title="Edit" aria-label="Edit">${EDIT_ICON}</button>
            <button class="icon-btn danger" data-action="delete" title="Delete" aria-label="Delete">${TRASH_ICON}</button>
          </span>
        </div>
      </div>
    </article>
  `;
}
/* ---------- Modal ---------- */
function openModal(app) {
  editingId = app ? app.id : null;
  modalTitle.textContent = app ? 'Edit application' : 'New application';
  mSave.textContent = app ? 'Save changes' : 'Save application';
  mCompany.value = app?.company || '';
  mRole.value = app?.role || '';
  mLink.value = app?.link || '';
  mDate.value = app?.applied_date || todayISO();
  mNotes.value = app?.notes || '';
  setStatusSelection(app?.status || 'Applied');
  modal.hidden = false;
  requestAnimationFrame(() => modal.classList.add('open'));
  setTimeout(() => mCompany.focus(), 90);
}

function closeModal() {
  modal.classList.remove('open');
  setTimeout(() => { modal.hidden = true; }, 200);
  editingId = null;
}

function setStatusSelection(status) {
  selectedStatus = status;
  mStatus.innerHTML = STATUSES.map((s) => `
    <button type="button" class="status-option ${s.id === status ? 'selected' : ''}" data-status="${s.id}" style="--c:${s.color}">
      <span class="dot"></span>${s.id}
    </button>
  `).join('');
}

/* ---------- Popover ---------- */
function openPopover(id, current, rect) {
  popover.dataset.id = id;
  popover.innerHTML = STATUSES.map((s) => `
    <button class="popover-item ${s.id === current ? 'selected' : ''}" data-status="${s.id}" style="--c:${s.color}">
      <span class="dot"></span>${s.id}
      ${s.id === current ? '<svg class="check" viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true"><path d="M3.5 8.5l3 3 6-6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}
    </button>
  `).join('');
  popover.hidden = false;
  requestAnimationFrame(() => {
    const w = popover.offsetWidth;
    const h = popover.offsetHeight;
    let left = rect.right - w;
    let top = rect.bottom + 6;
    if (left < 8) left = 8;
    if (top + h > window.innerHeight - 8) top = rect.top - h - 6;
    popover.style.left = `${left}px`;
    popover.style.top = `${top}px`;
  });
}

function closePopover() {
  popover.hidden = true;
}

/* ---------- Actions ---------- */
async function updateStatus(id, status) {
  const res = await api(`/api/applications/${id}`, { method: 'PUT', body: JSON.stringify({ status }) });
  if (!res.ok) { toast(res.data?.error || 'Failed to update status', 'error'); return; }
  const app = applications.find((a) => a.id === id);
  if (app) app.status = status;
  lastChangedId = id;
  renderAll();
  toast(`Moved to ${status}`, 'success');
  setTimeout(() => { lastChangedId = null; }, 800);
}

async function deleteApplication(id) {
  const card = listEl.querySelector(`[data-id="${id}"]`);
  if (card) {
    card.classList.add('leaving');
    await new Promise((r) => setTimeout(r, 250));
  }
  const res = await api(`/api/applications/${id}`, { method: 'DELETE' });
  if (!res.ok) {
    if (card) card.classList.remove('leaving');
    toast(res.data?.error || 'Failed to delete', 'error');
    return;
  }
  applications = applications.filter((a) => a.id !== id);
  renderAll();
  toast('Application deleted', 'success');
}
/* ---------- Events ---------- */
listEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const card = btn.closest('.card');
  const id = card?.dataset.id;
  const action = btn.dataset.action;

  if (action === 'status') {
    openPopover(id, btn.dataset.status, btn.getBoundingClientRect());
  } else if (action === 'edit') {
    const app = applications.find((a) => a.id === id);
    if (app) openModal(app);
  } else if (action === 'delete') {
    deleteApplication(id);
  }
});

popover.addEventListener('click', (e) => {
  const item = e.target.closest('.popover-item');
  if (!item) return;
  const id = popover.dataset.id;
  const status = item.dataset.status;
  closePopover();
  if (id) updateStatus(id, status);
});

document.addEventListener('click', (e) => {
  if (!popover.hidden && !e.target.closest('#popover') && !e.target.closest('.status-pill')) {
    closePopover();
  }
});

filtersEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-filter]');
  if (!btn) return;
  filter = btn.dataset.filter;
  renderFilters();
  renderList();
});

searchEl.addEventListener('input', () => {
  query = searchEl.value;
  renderList();
});

newBtn.addEventListener('click', () => openModal());
emptyCta.addEventListener('click', () => openModal());
modalClose.addEventListener('click', closeModal);
modalCancel.addEventListener('click', closeModal);

modal.addEventListener('mousedown', (e) => {
  if (e.target === modal) closeModal();
});

mStatus.addEventListener('click', (e) => {
  const btn = e.target.closest('.status-option');
  if (btn) setStatusSelection(btn.dataset.status);
});

modalForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    company: mCompany.value.trim(),
    role: mRole.value.trim(),
    link: mLink.value.trim(),
    status: selectedStatus,
    applied_date: mDate.value,
    notes: mNotes.value.trim(),
  };
  if (!payload.company || !payload.role || !payload.applied_date) {
    toast('Company, role and date are required', 'error');
    return;
  }
  mSave.disabled = true;
  const isEdit = !!editingId;
  const res = await api(isEdit ? `/api/applications/${editingId}` : '/api/applications', {
    method: isEdit ? 'PUT' : 'POST',
    body: JSON.stringify(payload),
  });
  mSave.disabled = false;
  if (!res.ok) { toast(res.data?.error || 'Something went wrong', 'error'); return; }
  closeModal();
  await loadApplications();
  toast(isEdit ? 'Application updated' : 'Application added', 'success');
});

document.addEventListener('keydown', (e) => {
  const tag = document.activeElement?.tagName;
  const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  if (e.key === '/' && !typing && !appShell.hidden) { e.preventDefault(); searchEl.focus(); }
  else if ((e.key === 'n' || e.key === 'N') && !typing && !appShell.hidden && modal.hidden) { e.preventDefault(); openModal(); }
  else if (e.key === 'Escape') { closePopover(); if (!modal.hidden) closeModal(); }
});

/* ---------- Init ---------- */
function init() {
  boot();
}

init();



