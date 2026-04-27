# 🚫 Reels Blocker for Instagram

A Chrome extension that hides all Reels content on Instagram while keeping the rest of the platform fully usable.

## What it blocks

- **Reels nav link** — removes the Reels shortcut from the sidebar
- **Reel posts in feed** — hides Reel cards as you scroll your home feed
- **instagram.com/reels/** — replaces the Reels page with a focus screen
- **Reels shelf in Explore** — hides the Reels section in the Explore grid

## Installation (Chrome)

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer mode** (toggle in the top-right corner)
3. Click **Load unpacked**
4. Select the `reels-blocker` folder
5. The extension icon will appear in your toolbar — you're done!

## Usage

- Click the extension icon to open the popup
- Toggle **Block Reels** on/off at any time
- Track how many times you've blocked Reels today and your streak

## How it works

The extension injects a content script into every Instagram page. It uses a `MutationObserver` to watch for dynamically loaded content (Instagram is a single-page app) and hides Reels elements as soon as they appear. Navigation is also intercepted via `history.pushState` so the blocker stays active as you browse around Instagram.

No data is ever sent anywhere — everything runs locally in your browser.
