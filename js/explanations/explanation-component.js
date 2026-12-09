/**
 * NEXUS OS — Reusable Expandable Explanation Component
 * Renders structured, problem-specific teaching content with a minimal
 * "Explanation ▾ / ▴" toggle, collapsed by default.
 */

import { escapeHTML } from '../navigation.js';

function renderList(items, ordered = false) {
  if (!Array.isArray(items) || items.length === 0) return '';
  const tag = ordered ? 'ol' : 'ul';
  return `<${tag}>${items.map(item => `<li>${item}</li>`).join('')}</${tag}>`;
}

function renderTable(table) {
  if (!table || !table.headers || !table.rows) return '';
  return `
    <div class="table-wrap" style="margin:8px 0;">
      <table class="data-table">
        <thead><tr>${table.headers.map(h => `<th>${escapeHTML(h)}</th>`).join('')}</tr></thead>
        <tbody>
          ${table.rows
            .map(row => `<tr>${row.map(cell => `<td class="mono">${escapeHTML(cell)}</td>`).join('')}</tr>`)
            .join('')}
        </tbody>
      </table>
    </div>
  `;
}

export function renderExplanationHTML(practicalId, data) {
  if (!data) return '';

  const sections = [];

  if (data.what) {
    sections.push(`
      <div class="exp-section">
        <h4>1. What Is This Problem?</h4>
        <p>${data.what}</p>
      </div>
    `);
  }

  if (data.objective) {
    sections.push(`
      <div class="exp-section">
        <h4>2. Objective</h4>
        <p>${data.objective}</p>
      </div>
    `);
  }

  if (data.terminology && data.terminology.length) {
    sections.push(`
      <div class="exp-section">
        <h4>3. Important Terminology</h4>
        ${renderList(data.terminology)}
      </div>
    `);
  }

  if (data.workingPrinciple && data.workingPrinciple.length) {
    sections.push(`
      <div class="exp-section">
        <h4>4. Working Principle</h4>
        ${renderList(data.workingPrinciple, true)}
      </div>
    `);
  }

  if (data.formulas && data.formulas.length) {
    sections.push(`
      <div class="exp-section">
        <h4>5. Formula &amp; Calculations</h4>
        ${data.formulas.map(f => `<div class="exp-formula">${f}</div>`).join('')}
      </div>
    `);
  }

  if (data.example) {
    sections.push(`
      <div class="exp-section">
        <h4>6. Step-by-Step Example</h4>
        <p>${data.example.intro}</p>
        ${data.example.table ? renderTable(data.example.table) : ''}
        ${data.example.steps ? renderList(data.example.steps, true) : ''}
        ${data.example.conclusion ? `<p><strong>Result:</strong> ${data.example.conclusion}</p>` : ''}
      </div>
    `);
  }

  if (data.outputGuide && data.outputGuide.length) {
    sections.push(`
      <div class="exp-section">
        <h4>7. Understanding the Output</h4>
        ${renderList(data.outputGuide)}
      </div>
    `);
  }

  if (data.commonMistakes && data.commonMistakes.length) {
    sections.push(`
      <div class="exp-section">
        <h4>8. Common Mistakes</h4>
        ${renderList(data.commonMistakes)}
      </div>
    `);
  }

  if (data.takeaways && data.takeaways.length) {
    sections.push(`
      <div class="exp-section">
        <h4>9. Key Takeaways</h4>
        ${renderList(data.takeaways)}
      </div>
    `);
  }

  if (data.complexity) {
    sections.push(`
      <div class="exp-section">
        <h4>10. Time &amp; Space Complexity</h4>
        <div class="exp-complexity">
          <div class="exp-complexity-pill">Time: ${escapeHTML(data.complexity.time)}</div>
          <div class="exp-complexity-pill">Space: ${escapeHTML(data.complexity.space)}</div>
        </div>
        ${data.complexity.note ? `<p style="margin-top:6px;">${data.complexity.note}</p>` : ''}
      </div>
    `);
  }

  return `
    <div class="explanation-box" id="exp-box-${escapeHTML(practicalId)}">
      <button type="button"
              class="explanation-toggle"
              aria-expanded="false"
              aria-controls="exp-body-${escapeHTML(practicalId)}">
        <span class="explanation-toggle-label">
          <span class="exp-toggle-text">Explanation ▾</span>
          <span class="explanation-toggle-hint">— ${escapeHTML(data.title)}</span>
        </span>
      </button>
      <div class="explanation-body" id="exp-body-${escapeHTML(practicalId)}">
        <div class="explanation-inner">
          <div class="explanation-content">
            ${sections.join('')}
          </div>
        </div>
      </div>
    </div>
  `;
}

export function bindExplanationToggles(root = document) {
  root.querySelectorAll('.explanation-box').forEach(box => {
    const btn = box.querySelector('.explanation-toggle');
    const label = box.querySelector('.exp-toggle-text');
    if (!btn || btn.dataset.bound === '1') return;
    btn.dataset.bound = '1';
    btn.addEventListener('click', () => {
      const isOpen = box.classList.toggle('open');
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      if (label) {
        label.textContent = isOpen ? 'Explanation ▴' : 'Explanation ▾';
      }
    });
  });
}
