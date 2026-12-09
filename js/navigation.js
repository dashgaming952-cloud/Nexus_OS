/**
 * NEXUS OS — Hash-based SPA Navigation & UI Utilities
 */

const ROUTE_TITLES = {
  landing: 'Overview',
  dashboard: 'Dashboard',
  'module-1': 'Module 01: OS Fundamentals & Processes',
  'module-2': 'Module 02: CPU Scheduling',
  'module-3': 'Module 03: Synchronization & Deadlocks',
  'module-4': 'Module 04: Memory & Virtual Memory',
  'module-5': 'Module 05: File Systems & Disk Scheduling',
  lab: 'Practical Laboratory',
  playground: 'Algorithm Playground',
  'ai-tutor': 'NEXUS AI Tutor',
  progress: 'Progress Tracker',
  settings: 'Settings'
};

let routeHandler = null;

export function parseHash() {
  const raw = window.location.hash.replace(/^#/, '') || 'landing';
  const [routePart, queryPart] = raw.split('?');
  const route = ROUTE_TITLES[routePart] ? routePart : 'landing';
  const params = {};
  if (queryPart) {
    new URLSearchParams(queryPart).forEach((val, key) => {
      params[key] = val;
    });
  }
  return { route, params };
}

export function navigateTo(route, params = {}) {
  const qs = new URLSearchParams(params).toString();
  const targetHash = qs ? `#${route}?${qs}` : `#${route}`;
  if (window.location.hash === targetHash) {
    renderCurrentRoute();
  } else {
    window.location.hash = targetHash;
  }
  closeMobileSidebar();
}

export function registerRouteHandler(fn) {
  routeHandler = fn;
}

export function renderCurrentRoute() {
  const { route, params } = parseHash();
  updateNavActiveState(route);
  updateBreadcrumb(route);
  if (routeHandler) {
    routeHandler(route, params);
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function updateNavActiveState(route) {
  document.querySelectorAll('.nav-item-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.route === route);
  });
}

function updateBreadcrumb(route) {
  const el = document.getElementById('breadcrumb-current');
  if (el) {
    el.textContent = ROUTE_TITLES[route] || 'NEXUS OS';
  }
}

export function openMobileSidebar() {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  if (sidebar) sidebar.classList.add('open');
  if (backdrop) backdrop.classList.remove('hidden');
}

export function closeMobileSidebar() {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  if (sidebar) sidebar.classList.remove('open');
  if (backdrop) backdrop.classList.add('hidden');
}

export function showToast(message) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 2600);
}

export function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
