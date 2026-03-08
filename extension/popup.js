/**
 * SpreadsheetOS — Popup Script
 */

const APP_URL = 'https://spreadsheet-os.vercel.app';

const SPREADSHEET_PATTERNS = [
  'docs.google.com/spreadsheets',
  'excel.cloud.microsoft',
  'sharepoint.com',
  'onedrive.live.com',
  'airtable.com',
];

document.addEventListener('DOMContentLoaded', async () => {
  await checkActiveTab();
  setupButtons();
});

async function checkActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;

  const isSpreadsheet = SPREADSHEET_PATTERNS.some((p) => tab.url?.includes(p));
  const statusDot = document.getElementById('statusDot');
  const statusText = document.getElementById('statusText');

  if (isSpreadsheet) {
    statusDot.classList.remove('inactive');
    const platform = getPlatformName(tab.url);
    statusText.innerHTML = `Active on <strong>${platform}</strong> — click "View as App" in the toolbar`;
    document.getElementById('openAppBtn').textContent = 'Launch on this sheet';
  }

  // Check if there's cached import data
  const data = await chrome.storage.local.get(['sos_import']);
  if (data.sos_import) {
    const age = Date.now() - data.sos_import.timestamp;
    if (age < 3600000) { // < 1 hour
      statusText.innerHTML = `Cached: <strong>${data.sos_import.sheetTitle}</strong> ready to view`;
    }
  }
}

function getPlatformName(url) {
  if (url?.includes('docs.google.com')) return 'Google Sheets';
  if (url?.includes('excel.cloud.microsoft')) return 'Excel Online';
  if (url?.includes('airtable.com')) return 'Airtable';
  if (url?.includes('sharepoint.com')) return 'SharePoint Excel';
  return 'Spreadsheet';
}

function setupButtons() {
  document.getElementById('openAppBtn').addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const isSpreadsheet = tab && SPREADSHEET_PATTERNS.some((p) => tab.url?.includes(p));

    if (isSpreadsheet) {
      // Trigger content script extraction
      chrome.tabs.sendMessage(tab.id, { action: 'triggerLaunch' });
      window.close();
    } else {
      chrome.tabs.create({ url: APP_URL, active: true });
      window.close();
    }
  });

  document.getElementById('uploadCsvBtn').addEventListener('click', () => {
    chrome.tabs.create({ url: `${APP_URL}?upload=true`, active: true });
    window.close();
  });
}
