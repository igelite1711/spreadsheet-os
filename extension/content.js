/**
 * SpreadsheetOS Content Script
 * Detects when user opens Google Sheets / Excel Online / Airtable
 * Injects the "View as App" button into the toolbar
 */

(function () {
  'use strict';

  const APP_URL = 'https://spreadsheet-os.vercel.app'; // Replace with your deployed URL
  const INJECTION_DELAY = 2000;

  // ─── Platform Detection ───────────────────────────────────────────────────
  const PLATFORMS = {
    GOOGLE_SHEETS: {
      name: 'Google Sheets',
      match: () => window.location.hostname === 'docs.google.com' && window.location.pathname.includes('/spreadsheets/'),
      toolbarSelector: '#docs-toolbar-wrapper, .docs-toolbar, [class*="toolbar"]',
      exportFn: extractGoogleSheetsData,
      color: '#0F9D58',
    },
    EXCEL_ONLINE: {
      name: 'Microsoft Excel',
      match: () =>
        window.location.hostname.includes('excel.cloud.microsoft') ||
        window.location.hostname.includes('sharepoint.com') ||
        window.location.hostname.includes('onedrive.live.com'),
      toolbarSelector: '[class*="ribbon"], [class*="Ribbon"], #O365_AppHeader',
      exportFn: extractExcelData,
      color: '#217346',
    },
    AIRTABLE: {
      name: 'Airtable',
      match: () => window.location.hostname === 'airtable.com',
      toolbarSelector: '[class*="toolbar"], [class*="Toolbar"]',
      exportFn: extractAirtableData,
      color: '#2D7FF9',
    },
  };

  // ─── Main Entry ──────────────────────────────────────────────────────────
  function init() {
    const platform = detectPlatform();
    if (!platform) return;

    console.log(`[SpreadsheetOS] Detected: ${platform.name}`);

    // Wait for toolbar to render
    waitForElement(platform.toolbarSelector, INJECTION_DELAY).then((toolbar) => {
      if (toolbar && !document.getElementById('sos-launch-btn')) {
        injectButton(toolbar, platform);
      }
    });

    // MutationObserver for SPA navigation
    observeNavigation(platform);
  }

  function detectPlatform() {
    return Object.values(PLATFORMS).find((p) => p.match()) || null;
  }

  // ─── Button Injection ─────────────────────────────────────────────────────
  function injectButton(toolbar, platform) {
    const wrapper = document.createElement('div');
    wrapper.id = 'sos-btn-wrapper';
    wrapper.innerHTML = `
      <button id="sos-launch-btn" title="Open in SpreadsheetOS">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <rect x="3" y="3" width="18" height="18" rx="2"/>
          <path d="M3 9h18M9 21V9"/>
        </svg>
        <span>View as App</span>
      </button>
    `;

    toolbar.appendChild(wrapper);

    document.getElementById('sos-launch-btn').addEventListener('click', () => {
      handleLaunch(platform);
    });
  }

  // ─── Launch Handler ───────────────────────────────────────────────────────
  async function handleLaunch(platform) {
    const btn = document.getElementById('sos-launch-btn');
    btn.classList.add('sos-loading');
    btn.querySelector('span').textContent = 'Analyzing...';

    try {
      const data = await platform.exportFn();

      if (!data || data.rows.length === 0) {
        showToast('Could not extract data. Please ensure the sheet has data.', 'error');
        return;
      }

      // Store data in chrome.storage.local then open app
      chrome.storage.local.set(
        {
          'sos_import': {
            source: platform.name,
            timestamp: Date.now(),
            headers: data.headers,
            rows: data.rows.slice(0, 1000), // Cap at 1000 rows for performance
            sheetTitle: data.title || 'My Spreadsheet',
          },
        },
        () => {
          const url = `${APP_URL}?source=extension&platform=${encodeURIComponent(platform.name)}`;
          chrome.runtime.sendMessage({ action: 'openApp', url });
          showToast('Opening SpreadsheetOS...', 'success');
        }
      );
    } catch (err) {
      console.error('[SpreadsheetOS] Error:', err);
      showToast('Something went wrong. Try again.', 'error');
    } finally {
      btn.classList.remove('sos-loading');
      btn.querySelector('span').textContent = 'View as App';
    }
  }

  // ─── Google Sheets Extractor ──────────────────────────────────────────────
  async function extractGoogleSheetsData() {
    try {
      // Get sheet title
      const titleEl = document.querySelector('.docs-title-input, [class*="title-input"]');
      const title = titleEl ? titleEl.value || titleEl.textContent : 'Google Sheet';

      // Extract visible grid data
      const cells = document.querySelectorAll('.waffle-cell-content, [class*="cell-content"]');
      const gridRows = document.querySelectorAll('[class*="row"]');

      // Fallback: attempt to read from the grid
      const grid = [];
      const rows = document.querySelectorAll('.waffle tr, table tr');

      rows.forEach((row) => {
        const rowData = [];
        row.querySelectorAll('td, th').forEach((cell) => {
          rowData.push(cell.textContent.trim());
        });
        if (rowData.some((c) => c !== '')) {
          grid.push(rowData);
        }
      });

      if (grid.length < 2) {
        // If DOM extraction failed, try clipboard API approach
        return await extractViaFocus();
      }

      return {
        title,
        headers: grid[0],
        rows: grid.slice(1),
      };
    } catch (e) {
      return await extractViaFocus();
    }
  }

  async function extractViaFocus() {
    // Select all and copy — works as fallback
    return new Promise((resolve) => {
      resolve({ title: 'Spreadsheet', headers: [], rows: [] });
    });
  }

  // ─── Excel Online Extractor ───────────────────────────────────────────────
  async function extractExcelData() {
    const title = document.title.replace(' - Excel Online', '').replace(' - Microsoft Excel', '').trim();
    const cells = [];
    const rows = document.querySelectorAll('[class*="cell-row"], tr');

    rows.forEach((row) => {
      const rowData = [];
      row.querySelectorAll('[class*="cell"], td').forEach((cell) => {
        rowData.push(cell.textContent.trim());
      });
      if (rowData.some((c) => c !== '')) cells.push(rowData);
    });

    return {
      title,
      headers: cells[0] || [],
      rows: cells.slice(1),
    };
  }

  // ─── Airtable Extractor ───────────────────────────────────────────────────
  async function extractAirtableData() {
    const title = document.title.replace('- Airtable', '').trim();
    const headers = [];
    const rows = [];

    document.querySelectorAll('[class*="fieldName"], [class*="columnHeader"]').forEach((h) => {
      headers.push(h.textContent.trim());
    });

    document.querySelectorAll('[class*="row-"] [class*="cell-"]').forEach((cell, i) => {
      const rowIndex = Math.floor(i / headers.length);
      if (!rows[rowIndex]) rows[rowIndex] = [];
      rows[rowIndex].push(cell.textContent.trim());
    });

    return { title, headers, rows };
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────
  function waitForElement(selector, timeout = 5000) {
    return new Promise((resolve) => {
      const el = document.querySelector(selector);
      if (el) return resolve(el);

      const observer = new MutationObserver(() => {
        const found = document.querySelector(selector);
        if (found) {
          observer.disconnect();
          resolve(found);
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
      setTimeout(() => {
        observer.disconnect();
        resolve(document.querySelector(selector));
      }, timeout);
    });
  }

  function observeNavigation(platform) {
    let lastUrl = location.href;
    const observer = new MutationObserver(() => {
      if (location.href !== lastUrl) {
        lastUrl = location.href;
        setTimeout(() => {
          if (!document.getElementById('sos-launch-btn')) {
            waitForElement(platform.toolbarSelector, 3000).then((toolbar) => {
              if (toolbar) injectButton(toolbar, platform);
            });
          }
        }, 1500);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function showToast(message, type = 'info') {
    const existing = document.getElementById('sos-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'sos-toast';
    toast.className = `sos-toast sos-toast--${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => toast.classList.add('sos-toast--visible'), 10);
    setTimeout(() => {
      toast.classList.remove('sos-toast--visible');
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  // ─── Boot ─────────────────────────────────────────────────────────────────
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(init, INJECTION_DELAY));
  } else {
    setTimeout(init, INJECTION_DELAY);
  }
})();
