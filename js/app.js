/**
 * NEXUS OS — Main Application Entrypoint
 */

import { loadState, applyTheme } from './storage.js';
import { getOverallProgress } from './progress.js';
import {
  navigateTo,
  registerRouteHandler,
  renderCurrentRoute,
  openMobileSidebar,
  closeMobileSidebar
} from './navigation.js';
import {
  renderLandingView,
  renderDashboardView,
  renderLabView,
  renderPlaygroundView,
  renderProgressView,
  renderSettingsView
} from './views.js';
import { renderModule1, destroyModule1 } from './modules/module1.js';
import { renderModule2, destroyModule2 } from './modules/module2.js';
import { renderModule3, destroyModule3 } from './modules/module3.js';
import { renderModule4, destroyModule4 } from './modules/module4.js';
import { renderModule5, destroyModule5 } from './modules/module5.js';
import { renderAITutorView, destroyAITutorView, initFloatingAIDrawer } from './ai/nexus-ai-ui.js';
import { resetPracticalContext } from './ai/nexus-ai-context.js';

function destroyAllSimulations() {
  destroyModule1();
  destroyModule2();
  destroyModule3();
  destroyModule4();
  destroyModule5();
  destroyAITutorView();
}

function updateTopbarProgress() {
  const badge = document.getElementById('topbar-progress-badge');
  if (!badge) return;
  const p = getOverallProgress();
  badge.textContent = `${p.completed}/${p.total} Completed (${p.percent}%)`;
}

function initApp() {
  const state = loadState();
  applyTheme(state.settings.theme);

  const mainContent = document.getElementById('main-content');

  registerRouteHandler((route, params) => {
    destroyAllSimulations();
    resetPracticalContext(route, route.startsWith('module-') ? route.toUpperCase() : route);
    if (route === 'landing') renderLandingView(mainContent);
    else if (route === 'dashboard') renderDashboardView(mainContent);
    else if (route === 'module-1') renderModule1(mainContent, params);
    else if (route === 'module-2') renderModule2(mainContent, params);
    else if (route === 'module-3') renderModule3(mainContent, params);
    else if (route === 'module-4') renderModule4(mainContent, params);
    else if (route === 'module-5') renderModule5(mainContent, params);
    else if (route === 'lab') renderLabView(mainContent);
    else if (route === 'playground') renderPlaygroundView(mainContent);
    else if (route === 'ai-tutor') renderAITutorView(mainContent);
    else if (route === 'progress') renderProgressView(mainContent);
    else if (route === 'settings') renderSettingsView(mainContent);
    updateTopbarProgress();
  });

  // Bind sidebar navigation
  document.querySelectorAll('.nav-item-btn[data-route]').forEach(btn => {
    btn.addEventListener('click', () => navigateTo(btn.dataset.route));
  });

  const brand = document.getElementById('sidebar-brand');
  if (brand) brand.addEventListener('click', () => navigateTo('landing'));

  const mobileBtn = document.getElementById('mobile-menu-btn');
  if (mobileBtn) mobileBtn.addEventListener('click', openMobileSidebar);

  const backdrop = document.getElementById('sidebar-backdrop');
  if (backdrop) backdrop.addEventListener('click', closeMobileSidebar);

  window.addEventListener('hashchange', renderCurrentRoute);
  window.addEventListener('nexus:progress-updated', updateTopbarProgress);

  initFloatingAIDrawer();
  renderCurrentRoute();
}

document.addEventListener('DOMContentLoaded', initApp);
