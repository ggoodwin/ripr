/**
 * Popup script for ripr extension
 */

const extractBtn = document.getElementById('extractBtn') as HTMLButtonElement;
const downloadPageBtn = document.getElementById('downloadPageBtn') as HTMLButtonElement;
const statusDiv = document.getElementById('status') as HTMLDivElement;

/**
 * Show status message
 */
function showStatus(message: string, isError = false) {
  statusDiv.textContent = message;
  statusDiv.className = `status ${isError ? 'error' : 'success'}`;
  statusDiv.style.display = 'block';

  setTimeout(() => {
    statusDiv.style.display = 'none';
  }, 3000);
}

/**
 * Extract all media from the current tab
 */
extractBtn.addEventListener('click', async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab.id) {
      showStatus('Unable to access current tab', true);
      return;
    }

    chrome.tabs.sendMessage(tab.id, { type: 'extractMedia' }, (response) => {
      if (chrome.runtime.lastError) {
        showStatus('Failed to extract media', true);
        return;
      }

      if (response && response.mediaUrls) {
        const count = response.mediaUrls.length;

        if (count === 0) {
          showStatus('No media found on this page', true);
          return;
        }

        // Send to background to download
        chrome.runtime.sendMessage({
          type: 'downloadMultiple',
          urls: response.mediaUrls,
        });

        showStatus(`Found and downloading ${count} media item${count !== 1 ? 's' : ''}`);
      }
    });
  } catch (error) {
    showStatus('An error occurred', true);
    console.error(error);
  }
});

/**
 * Download the current page HTML
 */
downloadPageBtn.addEventListener('click', async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab.url) {
      showStatus('Unable to access current page URL', true);
      return;
    }

    chrome.runtime.sendMessage({
      type: 'download',
      url: tab.url,
      filename: `${tab.title || 'page'}.html`,
    });

    showStatus('Downloading current page');
  } catch (error) {
    showStatus('An error occurred', true);
    console.error(error);
  }
});
