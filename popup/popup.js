// Popup script for Reels Blocker

const toggleSwitch = document.getElementById('toggleSwitch');
const statusText   = document.getElementById('statusText');
const blockedCount = document.getElementById('blockedCount');
const dayStreak    = document.getElementById('dayStreak');
const resetBtn     = document.getElementById('resetBtn');
const blockItems   = document.querySelectorAll('.block-item');

// ── Load state ─────────────────────────────────────────────────────────────

chrome.storage.sync.get(['enabled', 'blockedToday', 'streak', 'lastDate'], (data) => {
  const enabled = data.enabled !== false;
  setToggleState(enabled);

  // Update stats
  const today = new Date().toDateString();
  let streak = data.streak || 0;
  let count  = data.blockedToday || 0;

  // New day: reset daily count, maybe update streak
  if (data.lastDate && data.lastDate !== today) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    if (data.lastDate === yesterday.toDateString() && enabled) {
      streak += 1;
    } else if (data.lastDate !== today) {
      streak = enabled ? 1 : 0;
    }
    count = 0;
    chrome.storage.sync.set({ blockedToday: 0, streak, lastDate: today });
  } else if (!data.lastDate) {
    chrome.storage.sync.set({ lastDate: today });
  }

  blockedCount.textContent = count;
  dayStreak.textContent    = streak;
});

// ── Toggle ─────────────────────────────────────────────────────────────────

toggleSwitch.addEventListener('change', () => {
  const enabled = toggleSwitch.checked;
  setToggleState(enabled);
  chrome.storage.sync.set({ enabled });

  // Tell any open Instagram tab
  chrome.tabs.query({ url: 'https://www.instagram.com/*' }, (tabs) => {
    tabs.forEach(tab => {
      chrome.tabs.sendMessage(tab.id, { type: 'TOGGLE', enabled }).catch(() => {});
    });
  });

  // Increment blocked counter when turning on
  if (enabled) {
    chrome.storage.sync.get(['blockedToday'], (d) => {
      const newCount = (d.blockedToday || 0) + 1;
      chrome.storage.sync.set({ blockedToday: newCount });
      blockedCount.textContent = newCount;
    });
  }
});

function setToggleState(enabled) {
  toggleSwitch.checked = enabled;
  if (enabled) {
    statusText.textContent = '● ACTIVE';
    statusText.className   = 'status-text on';
    blockItems.forEach(el => el.classList.remove('disabled'));
  } else {
    statusText.textContent = '○ PAUSED';
    statusText.className   = 'status-text off';
    blockItems.forEach(el => el.classList.add('disabled'));
  }
}

// ── Reset ──────────────────────────────────────────────────────────────────

resetBtn.addEventListener('click', () => {
  chrome.storage.sync.set({ blockedToday: 0, streak: 0, lastDate: new Date().toDateString() });
  blockedCount.textContent = '0';
  dayStreak.textContent    = '0';

  resetBtn.textContent = 'Done!';
  setTimeout(() => { resetBtn.textContent = 'Reset stats'; }, 1500);
});
