/**
 * Content script for ripr extension
 * Runs in the context of web pages to extract media
 */

/**
 * Extract all media URLs from the current page
 */
function extractMediaUrls(): string[] {
  const mediaUrls = new Set<string>();

  // Extract images
  document.querySelectorAll('img').forEach((img) => {
    if (img.src && !img.src.startsWith('data:')) {
      mediaUrls.add(img.src);
    }

    // Also check srcset
    if (img.srcset) {
      const srcsetUrls = img.srcset
        .split(',')
        .map(s => s.trim().split(/\s+/)[0])
        .filter(url => !url.startsWith('data:'));
      srcsetUrls.forEach(url => mediaUrls.add(url));
    }
  });

  // Extract videos
  document.querySelectorAll('video, video source').forEach((element) => {
    const src = element.getAttribute('src');
    if (src && !src.startsWith('data:')) {
      mediaUrls.add(src);
    }
  });

  // Extract audio
  document.querySelectorAll('audio, audio source').forEach((element) => {
    const src = element.getAttribute('src');
    if (src && !src.startsWith('data:')) {
      mediaUrls.add(src);
    }
  });

  // Extract links to media files
  document.querySelectorAll('a').forEach((link) => {
    const href = link.href;
    if (href && isMediaUrl(href)) {
      mediaUrls.add(href);
    }
  });

  return Array.from(mediaUrls);
}

/**
 * Check if URL is likely a media file
 */
function isMediaUrl(url: string): boolean {
  const mediaExtensions = [
    '.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp',
    '.mp4', '.webm', '.ogg', '.mov', '.avi', '.mkv',
    '.mp3', '.wav', '.m4a', '.flac', '.aac',
  ];

  const urlLower = url.toLowerCase();
  return mediaExtensions.some(ext => urlLower.includes(ext));
}

/**
 * Listen for messages from background script
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'extractMedia') {
    const mediaUrls = extractMediaUrls();
    sendResponse({ mediaUrls });
  }
  return true;
});

/**
 * Add visual indicator when hovering over downloadable media
 */
let currentHighlight: HTMLElement | null = null;

function addMediaHighlights() {
  const style = document.createElement('style');
  style.textContent = `
    .ripr-highlight {
      outline: 3px solid #58a6ff !important;
      cursor: pointer !important;
    }
  `;
  document.head.appendChild(style);

  // Add hover effect to images
  document.addEventListener('mouseover', (e) => {
    const target = e.target as HTMLElement;
    if (target.tagName === 'IMG' || target.tagName === 'VIDEO' || target.tagName === 'AUDIO') {
      if (currentHighlight) {
        currentHighlight.classList.remove('ripr-highlight');
      }
      target.classList.add('ripr-highlight');
      currentHighlight = target;
    }
  });

  document.addEventListener('mouseout', (e) => {
    const target = e.target as HTMLElement;
    if (target === currentHighlight) {
      target.classList.remove('ripr-highlight');
      currentHighlight = null;
    }
  });

  // Add click handler for quick download
  document.addEventListener('click', (e) => {
    if (e.altKey) { // Alt/Option + Click to download
      const target = e.target as HTMLElement;
      let url: string | null = null;

      if (target.tagName === 'IMG') {
        url = (target as HTMLImageElement).src;
      } else if (target.tagName === 'VIDEO') {
        url = (target as HTMLVideoElement).src;
      } else if (target.tagName === 'AUDIO') {
        url = (target as HTMLAudioElement).src;
      }

      if (url) {
        e.preventDefault();
        e.stopPropagation();
        chrome.runtime.sendMessage({ type: 'download', url });
      }
    }
  }, true);
}

// Initialize on page load
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', addMediaHighlights);
} else {
  addMediaHighlights();
}
