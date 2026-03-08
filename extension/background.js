/**
 * SpreadsheetOS — Background Service Worker (Manifest V3)
 */

// Open the app tab when content script requests it
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'openApp') {
    chrome.tabs.create({ url: message.url, active: true });
    sendResponse({ success: true });
  }

  if (message.action === 'getImportData') {
    chrome.storage.local.get(['sos_import'], (result) => {
      sendResponse(result.sos_import || null);
    });
    return true; // async
  }

  if (message.action === 'clearImportData') {
    chrome.storage.local.remove(['sos_import'], () => {
      sendResponse({ success: true });
    });
    return true;
  }
});

// Handle extension install / update
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    // Open onboarding page on first install
    chrome.tabs.create({
      url: 'https://spreadsheet-os.vercel.app?welcome=true',
      active: true,
    });
  }
});

// Context menu for quick access
chrome.contextMenus?.create({
  id: 'sos-open',
  title: 'Open in SpreadsheetOS',
  contexts: ['page'],
  documentUrlPatterns: [
    'https://docs.google.com/spreadsheets/*',
    'https://excel.cloud.microsoft/*',
    'https://airtable.com/*',
  ],
});

chrome.contextMenus?.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'sos-open') {
    chrome.tabs.sendMessage(tab.id, { action: 'triggerLaunch' });
  }
});
