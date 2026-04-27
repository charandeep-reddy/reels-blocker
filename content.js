// Reels Blocker - Content Script
// Hides all Reels-related content on Instagram

let isEnabled = true;
let observer = null;

// CSS class to tag blocked elements
const BLOCKED_CLASS = '__reels-blocker-hidden__';

// Selectors that target Reels content across Instagram
const REELS_SELECTORS = [
  // Nav sidebar link to Reels
  'a[href="/reels/"]',
  // Reels page itself
  'main[role="main"] div[style*="height"] a[href*="/reels/"]',
  // Reel posts in feed (SVG icon check will be done in JS)
  'article div[role="menuitem"]',
];

// Known aria-labels and text content for Reels nav items
const REELS_ARIA = ['Reels', 'reels'];

// ─── Utility ────────────────────────────────────────────────────────────────

function hideElement(el) {
  if (!el || el.dataset.reelsBlocked) return;
  el.dataset.reelsBlocked = '1';
  el.style.setProperty('display', 'none', 'important');
}

function showElement(el) {
  if (!el) return;
  delete el.dataset.reelsBlocked;
  el.style.removeProperty('display');
}

function isReelsNavLink(el) {
  if (el.tagName !== 'A') return false;
  const href = el.getAttribute('href') || '';
  return href === '/reels/' || href.startsWith('/reels/');
}

function isReelsPost(article) {
  // Reels in feed have an SVG with specific aria or a "Reel" badge
  const svgs = article.querySelectorAll('svg');
  for (const svg of svgs) {
    const ariaLabel = svg.getAttribute('aria-label') || '';
    if (REELS_ARIA.some(r => ariaLabel.toLowerCase().includes(r.toLowerCase()))) {
      return true;
    }
  }
  // Check for /reels/ link inside the article
  const links = article.querySelectorAll('a[href*="/reels/"]');
  if (links.length > 0) return true;
  return false;
}

// ─── Core blocking logic ─────────────────────────────────────────────────────

function blockReels() {
  if (!isEnabled) return;

  // 1. Block the Reels page entirely when on /reels/
  if (window.location.pathname.startsWith('/reels')) {
    injectReelsPageBlock();
    return;
  }

  // 2. Hide Reels navigation links in sidebar / bottom bar
  document.querySelectorAll('a').forEach(a => {
    if (isReelsNavLink(a)) {
      // Hide the whole nav list item parent for clean layout
      const listItem = a.closest('li') || a.closest('[role="listitem"]') || a.parentElement;
      hideElement(listItem || a);
    }
  });

  // 3. Hide Reels posts in the home feed
  document.querySelectorAll('article').forEach(article => {
    if (isReelsPost(article)) {
      hideElement(article);
    }
  });

  // 4. Hide Reels shelf in Explore grid (div with "Reels" heading)
  document.querySelectorAll('span, div').forEach(el => {
    if (el.childNodes.length === 1 &&
        el.textContent.trim() === 'Reels' &&
        el.closest('a[href="/reels/"]')) {
      const section = el.closest('section') || el.closest('[role="presentation"]') || el.parentElement;
      hideElement(section);
    }
  });
}

function unblockAll() {
  document.querySelectorAll('[data-reels-blocked]').forEach(el => {
    showElement(el);
  });
  removeReelsPageBlock();
}

// ─── Reels page overlay ──────────────────────────────────────────────────────

function injectReelsPageBlock() {
  if (document.getElementById('__reels-blocker-overlay__')) return;

  const overlay = document.createElement('div');
  overlay.id = '__reels-blocker-overlay__';
  overlay.innerHTML = `
    <div class="rb-card">
      <div class="rb-icon">🎬</div>
      <h1>Reels are blocked</h1>
      <p>You've enabled Reels Blocker. Stay focused — the rest of Instagram is still available.</p>
      <a href="https://www.instagram.com/" class="rb-btn">← Back to Feed</a>
    </div>
  `;
  document.documentElement.appendChild(overlay);
}

function removeReelsPageBlock() {
  const el = document.getElementById('__reels-blocker-overlay__');
  if (el) el.remove();
}

// ─── MutationObserver for SPA navigation ─────────────────────────────────────

function startObserver() {
  if (observer) return;
  observer = new MutationObserver(() => {
    blockReels();
  });
  observer.observe(document.body || document.documentElement, {
    childList: true,
    subtree: true,
  });
}

function stopObserver() {
  if (observer) {
    observer.disconnect();
    observer = null;
  }
}

// Intercept SPA pushState/replaceState to catch Reels page navigation
const originalPushState = history.pushState.bind(history);
const originalReplaceState = history.replaceState.bind(history);

history.pushState = function (...args) {
  originalPushState(...args);
  setTimeout(() => { if (isEnabled) blockReels(); }, 100);
};

history.replaceState = function (...args) {
  originalReplaceState(...args);
  setTimeout(() => { if (isEnabled) blockReels(); }, 100);
};

window.addEventListener('popstate', () => {
  if (isEnabled) setTimeout(blockReels, 100);
});

// ─── Init ─────────────────────────────────────────────────────────────────────

chrome.storage.sync.get(['enabled'], (result) => {
  isEnabled = result.enabled !== false; // default ON

  if (isEnabled) {
    blockReels();
    startObserver();
  }
});

// Listen for toggle messages from popup
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === 'TOGGLE') {
    isEnabled = msg.enabled;
    if (isEnabled) {
      blockReels();
      startObserver();
    } else {
      stopObserver();
      unblockAll();
    }
  }
  if (msg.type === 'GET_STATUS') {
    return true;
  }
});
