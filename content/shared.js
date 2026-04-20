/**
 * shared.js — utilities reused across site-specific content scripts.
 */

const AdShieldShared = (() => {
  const OVERLAY_ID    = 'ad-shield-overlay';
  const STATUS_ID     = 'ad-shield-status';
  const COUNT_ID      = 'ad-shield-count';

  /**
   * Creates a full-size overlay on top of `container` with a richer info panel.
   * Call updateStatus() / updateCount() to mutate the live overlay text.
   */
  function createOverlay(container, { adsBlocked = 0 } = {}) {
    removeOverlay();

    // Ensure container is positioned so our absolute child is relative to it.
    if (window.getComputedStyle(container).position === 'static') {
      container.style.position = 'relative';
    }

    const overlay = document.createElement('div');
    overlay.id = OVERLAY_ID;
    overlay.style.cssText = [
      'position:absolute',
      'inset:0',              // shorthand for top/right/bottom/left = 0
      'background:rgba(0,0,0,0.72)',
      'z-index:9999',
      'display:flex',
      'align-items:center',
      'justify-content:center',
      // pointer-events:none lets programmatic btn.click() reach elements behind us,
      // and also lets YouTube's own skip button remain interactive.
      'pointer-events:none',
      'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif',
    ].join(';');

    // ── Card ──────────────────────────────────────────────────────────────────
    const card = document.createElement('div');
    card.style.cssText = [
      'display:flex',
      'flex-direction:column',
      'align-items:center',
      'gap:10px',
      'padding:28px 36px',
      'background:rgba(255,255,255,0.05)',
      'border:1px solid rgba(255,255,255,0.10)',
      'border-radius:14px',
      'min-width:260px',
      'text-align:center',
    ].join(';');

    // Shield + title row
    const titleRow = document.createElement('div');
    titleRow.style.cssText = 'display:flex;align-items:center;gap:10px;';

    const shield = document.createElement('span');
    shield.textContent = '🛡';
    shield.style.cssText = 'font-size:28px;line-height:1;';

    const title = document.createElement('span');
    title.textContent = 'Ad Shield';
    title.style.cssText = 'color:#fff;font-size:20px;font-weight:700;letter-spacing:0.5px;';

    titleRow.appendChild(shield);
    titleRow.appendChild(title);

    // Divider
    const hr = document.createElement('div');
    hr.style.cssText = 'width:100%;height:1px;background:rgba(255,255,255,0.15);margin:2px 0;';

    // Mute indicator (static — always shown while ad plays)
    const muteRow = document.createElement('div');
    muteRow.style.cssText = 'color:#aaa;font-size:13px;display:flex;align-items:center;gap:6px;';
    muteRow.innerHTML = '<span style="font-size:16px">🔇</span><span>Audio muted</span>';

    // Skip status (dynamic)
    const statusRow = document.createElement('div');
    statusRow.id = STATUS_ID;
    statusRow.style.cssText = 'color:#aaa;font-size:13px;display:flex;align-items:center;gap:6px;';
    statusRow.innerHTML = '<span style="font-size:16px">⏳</span><span>Looking for skip button…</span>';

    // Ad counter (dynamic)
    const countRow = document.createElement('div');
    countRow.id = COUNT_ID;
    countRow.style.cssText = [
      'margin-top:6px',
      'padding:6px 14px',
      'background:rgba(37,99,235,0.25)',
      'border:1px solid rgba(37,99,235,0.4)',
      'border-radius:20px',
      'color:#93c5fd',
      'font-size:12px',
      'font-weight:600',
    ].join(';');
    countRow.textContent = _countLabel(adsBlocked);

    card.appendChild(titleRow);
    card.appendChild(hr);
    card.appendChild(muteRow);
    card.appendChild(statusRow);
    card.appendChild(countRow);
    overlay.appendChild(card);
    container.appendChild(overlay);
    return overlay;
  }

  /** Updates the skip-status row. Pass an emoji icon and a message. */
  function updateOverlayStatus(icon, message) {
    const el = document.getElementById(STATUS_ID);
    if (!el) return;
    el.innerHTML = `<span style="font-size:16px">${icon}</span><span>${message}</span>`;
  }

  /** Updates the ads-blocked counter badge. */
  function updateOverlayCount(n) {
    const el = document.getElementById(COUNT_ID);
    if (el) el.textContent = _countLabel(n);
  }

  function _countLabel(n) {
    return n === 1 ? '1 ad blocked this session' : `${n} ads blocked this session`;
  }

  /** Removes the overlay from the DOM if present. */
  function removeOverlay() {
    const existing = document.getElementById(OVERLAY_ID);
    if (existing) existing.remove();
  }

  function log(...args) {
    console.debug('[Ad Shield]', ...args);
  }

  return { createOverlay, updateOverlayStatus, updateOverlayCount, removeOverlay, log };
})();
