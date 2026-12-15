/* ============================================================
   Job Tracker — frontend logic
   ============================================================ */

/* ---------- Icons (Lucide-style, 24×24) ---------- */
const ICON_PATHS = {
  bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
  send: '<path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/>',
  messages: '<path d="M14 9a2 2 0 0 1-2 2H6l-4 4V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2z"/><path d="M18 9h2a2 2 0 0 1 2 2v11l-4-4h-6a2 2 0 0 1-2-2v-1"/>',
  trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  xCircle: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
  layers: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
  briefcase: '<path d="M12 12h.01"/><path d="M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><path d="M22 13a18.151 18.151 0 0 1-20 0"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
  trendingUp: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
  calendar: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  externalLink: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  pencil: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  checkCircle: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  alertCircle: '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
};

function icon(name, size = 16, className = '') {
  return `<svg class="icon${className ? ` ${className}` : ''}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ''}</svg>`;
}

const STATUSES = [
  { id: 'Saved', color: '#8b8e96', icon: 'bookmark' },
  { id: 'Applied', color: '#4d7cfe', icon: 'send' },
  { id: 'Interviewing', color: '#8b5cf6', icon: 'messages' },
  { id: 'Offer', color: '#2fbf71', icon: 'trophy' },
  { id: 'Rejected', color: '#f2555e', icon: 'xCircle' },
];
const STATUS_BY_ID = Object.fromEntries(STATUSES.map((s) => [s.id, s]));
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
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.round((today.getTime() - then.getTime()) / 86400000);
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

const TOAST_ICONS = {
  info: icon('info', 15),
  success: icon('checkCircle', 15),
  error: icon('alertCircle', 15),
};

function toast(message, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span class="toast-icon">${TOAST_ICONS[type] || TOAST_ICONS.info}</span><span class="toast-msg">${escapeHtml(message)}</span>`;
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
    { label: 'Total applications', value: total, color: 'var(--accent)', sub: `${countStatus('Saved')} saved`, icon: 'briefcase' },
    { label: 'Interviewing', value: interviewing, color: '#8b5cf6', sub: 'in progress', icon: 'messages' },
    { label: 'Offers', value: offers, color: '#2fbf71', sub: 'received', icon: 'trophy' },
    { label: 'Response rate', value: rate === null ? '—' : `${rate}%`, color: '#4d7cfe', sub: 'to interview / offer', icon: 'trendingUp' },
  ];

  statsEl.innerHTML = items.map((it, i) => `
    <div class="stat" style="--c:${it.color}; animation-delay:${i * 40}ms">
      <div class="stat-top">
        <span class="stat-icon">${icon(it.icon, 16)}</span>
      </div>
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

  const tabs = [{ id: 'All', label: 'All', count: applications.length, color: null, icon: 'layers' }]
    .concat(STATUSES.map((s) => ({ id: s.id, label: s.id, count: counts[s.id], color: s.color, icon: s.icon })));

  filtersEl.innerHTML = tabs.map((t) => `
    <button class="filter-pill ${filter === t.id ? 'active' : ''}" data-filter="${t.id}" style="${t.color ? `--c:${t.color}` : ''}">
      ${icon(t.icon, 13, 'filter-icon')}
      <span class="filter-label">${t.label}</span>
      <span class="count">${t.count}</span>
    </button>
  `).join('');
}

function renderList() {
  const list = visible();
  emptyEl.hidden = list.length > 0;
  listEl.innerHTML = list.map((a, i) => cardHTML(a, i)).join('');
}

const CHEVRON = icon('chevronDown', 12, 'chevron');
const EDIT_ICON = icon('pencil', 15);
const TRASH_ICON = icon('trash', 15);
const LINK_ICON = icon('externalLink', 14);

function normalizeLink(link) {
  if (!link) return '';
  return /^https?:\/\//i.test(link) ? link : `https://${link}`;
}

function cardHTML(a, i) {
  const color = STATUS_COLORS[a.status] || 'var(--gray)';
  const statusIcon = STATUS_BY_ID[a.status]?.icon || 'bookmark';
  const initial = (a.company.trim()[0] || '?').toUpperCase();
  const avatar = companyColor(a.company);
  const id = escapeHtml(a.id);
  const status = escapeHtml(a.status);
  return `
    <article class="card ${a.id === lastChangedId ? 'flash' : ''}" data-id="${id}" style="--c:${color}; animation-delay:${Math.min(i, 12) * 30}ms">
      <div class="avatar" style="--av:${avatar}">${initial}</div>
      <div class="card-body">
        <div class="card-row">
          <div class="card-main">
            <h3 class="card-company">${escapeHtml(a.company)}</h3>
            <span class="card-role">${escapeHtml(a.role)}</span>
          </div>
          <button class="status-pill" data-action="status" data-status="${status}" style="--c:${color}" aria-haspopup="menu" aria-expanded="false">
            ${icon(statusIcon, 13, 'status-icon')}${status}${CHEVRON}
          </button>
        </div>
        ${a.notes ? `<p class="card-notes">${escapeHtml(a.notes)}</p>` : ''}
        <div class="card-meta">
          <span class="meta-item meta-date">${icon('calendar', 12)}${formatDate(a.applied_date)}</span>
          <span class="meta-item meta-ago">${icon('clock', 12)}${daysAgo(a.applied_date)}</span>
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
  mSave.innerHTML = `${icon('check', 14)}<span>${app ? 'Save changes' : 'Save application'}</span>`;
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
      ${icon(s.icon, 13, 'status-icon')}${s.id}
    </button>
  `).join('');
}

/* ---------- Popover ---------- */
function openPopover(id, current, rect) {
  popover.dataset.id = id;
  popover.innerHTML = STATUSES.map((s) => `
    <button class="popover-item ${s.id === current ? 'selected' : ''}" data-status="${s.id}" style="--c:${s.color}">
      ${icon(s.icon, 14, 'status-icon')}${s.id}
      ${s.id === current ? icon('check', 14, 'check') : ''}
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



