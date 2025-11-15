/**
 * Background service worker for ripr extension
 */

// Initialize context menu
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'ripr-download',
    title: 'Download with ripr',
    contexts: ['image', 'video', 'audio', 'link'],
  });

  chrome.contextMenus.create({
    id: 'ripr-download-all',
    title: 'Download all media on page',
    contexts: ['page'],
  });
});

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'ripr-download') {
    const url = info.srcUrl || info.linkUrl;
    if (url) {
      downloadFile(url);
    }
  } else if (info.menuItemId === 'ripr-download-all' && tab?.id) {
    extractAllMedia(tab.id);
  }
});

// Handle messages from content script or popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'download') {
    downloadFile(message.url, message.filename);
    sendResponse({ success: true });
  } else if (message.type === 'downloadMultiple') {
    downloadMultiple(message.urls);
    sendResponse({ success: true });
  } else if (message.type === 'extractMedia') {
    if (sender.tab?.id) {
      extractAllMedia(sender.tab.id);
    }
    sendResponse({ success: true });
  }
  return true;
});

/**
 * Download a single file using Chrome's download API
 */
function downloadFile(url: string, filename?: string) {
  chrome.downloads.download({
    url,
    filename,
    saveAs: false,
  }, (downloadId) => {
    if (chrome.runtime.lastError) {
      console.error('Download failed:', chrome.runtime.lastError);
    } else {
      console.log('Download started:', downloadId);
    }
  });
}

/**
 * Download multiple files
 */
function downloadMultiple(urls: string[]) {
  urls.forEach(url => downloadFile(url));
}

/**
 * Extract all media from the active tab
 */
function extractAllMedia(tabId: number) {
  chrome.tabs.sendMessage(tabId, { type: 'extractMedia' }, (response) => {
    if (response && response.mediaUrls) {
      downloadMultiple(response.mediaUrls);
    }
  });
}

// Keep service worker alive
chrome.runtime.onStartup.addListener(() => {
  console.log('ripr extension started');
});
