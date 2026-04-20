# 🛡 Ad Shield

> Vibe-coded by [@aserjam100](https://github.com/aserjam100) — because music while working shouldn't cost a subscription.

---

## Why this exists

I like having YouTube music on in the background while I work. I don't want to buy YouTube Premium, I don't want to run a VPN, and I definitely don't want ad interruptions every few minutes breaking my flow. So I built this — a tiny Chrome extension that quietly mutes ads, covers them with a dark overlay, and skips them automatically the moment the skip button appears. No servers, no tracking, no cost. Just vibes.

**Download it, use it for free, share it freely.**

---

## What it does

- **Mutes** the video the instant an ad starts (restores your volume when it ends)
- **Covers** the player with a semi-transparent overlay so you don't have to watch the ad
- **Auto-skips** skippable ads by seeking the video to its end as soon as YouTube allows it
- Shows a live status card: mute confirmation, skip status, and a session counter of ads blocked
- Works across YouTube SPA navigation (no page reload needed between videos)
- Lets you toggle protection per-site from the popup, or manage a full allowlist in the options page

---

## How to load in Chrome

Chrome extensions built from source are loaded via "Load unpacked":

1. **Download or clone this repo**
   ```
   git clone https://github.com/aserjam100/adshield.git
   ```

2. **Open Chrome** and go to `chrome://extensions`

3. **Enable Developer mode** — toggle in the top-right corner

4. Click **Load unpacked** and select the `adshield` folder

5. The 🛡 Ad Shield icon will appear in your toolbar — **pin it** for quick access

> No build step. No npm install. No bundler. Just open the folder and go.

---

## How to use

### Popup (click the toolbar icon)
- Shows whether Ad Shield is active on the current site
- Toggle it on or off with one click

### Options page
- Click **Manage all sites →** in the popup, or go to  
  `chrome://extensions` → Ad Shield → Details → Extension options
- Add any hostname (e.g. `twitch.tv`), remove sites you no longer want covered

### YouTube is enabled by default — nothing to configure.

---

## How it works

YouTube adds the CSS class `ad-showing` to its video player element while an ad is playing. Ad Shield watches for that class change with a `MutationObserver` (zero polling overhead). When the class appears:

1. The video is muted and volume is set to 0
2. A semi-transparent overlay is drawn over the player
3. A `setInterval` polls every 250 ms — when a skip button appears in the DOM, Ad Shield jumps `video.currentTime` to `video.duration`, skipping the ad at the media layer (this bypasses YouTube's `isTrusted` event check that blocks synthetic click events)

When `ad-showing` is removed, the overlay comes down and your original volume is restored.

---

## Known limitations

- YouTube can change its internal class names (`.ad-showing`, skip button selectors) at any time — if that happens the extension will need a selector update
- Non-skippable bumper ads (≤ 6 s) have no skip button; Ad Shield will still mute and hide them but can't cut them short
- Only YouTube is supported out of the box; other sites can be added by dropping in a new `content/<site>.js`

---

## Credits

Built by **[@aserjam100](https://github.com/aserjam100)**  
Vibe-coded with Claude Code

---

## License

Do whatever you want with it. Free forever.
