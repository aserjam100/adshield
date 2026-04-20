/**
 * Ad Shield — https://github.com/aserjam100/adshield
 * Built by @aserjam100. Free to use, free to share.
 *
 * youtube.js — YouTube-specific ad detection and overlay logic.
 *
 * Detection strategy:
 *   YouTube adds the class "ad-showing" to the .html5-video-player element
 *   while an ad is playing. We watch that element's "class" attribute with a
 *   MutationObserver so we react immediately when the class appears/disappears.
 *
 * SPA navigation:
 *   YouTube is a Single-Page App; navigating between videos does NOT cause a
 *   full page reload. We listen for YouTube's own "yt-navigate-finish" event
 *   to re-attach our observer after each navigation.
 */

(async () => {
  const enabled = await AdShieldStorage.isSiteEnabled(window.location.hostname);
  if (!enabled) {
    AdShieldShared.log('YouTube not in allowlist — standing down.');
    return;
  }

  AdShieldShared.log('Active on YouTube.');

  // YouTube skip button selectors — vary by ad format / A/B test.
  // NOTE: .ytp-ad-skip-button-modern is a <div>, not a <button>.
  // tryClick() handles this by probing inner children and the parent element.
  const SKIP_SELECTORS = [
    '.ytp-ad-skip-button-modern',
    '.ytp-ad-skip-button',
    '.ytp-skip-ad-button',
    '.ytp-ad-skip-button-slot',
    // Broad fallback: any skip-related element that isn't a countdown timer
    '[class*="skip"][class*="button"]:not([class*="countdown"])',
  ];

  let playerObserver  = null;
  let skipPollTimer   = null;
  let previousMuted   = false;
  let previousVolume  = 1;
  let adsBlocked      = 0;   // session counter

  // ─── Mute / unmute ───────────────────────────────────────────────────────

  function muteVideo(video) {
    previousMuted  = video.muted;
    previousVolume = video.volume;
    video.muted    = true;
    video.volume   = 0;   // belt-and-suspenders: YouTube can restore .muted via its own logic
  }

  function unmuteVideo(video) {
    video.muted  = previousMuted;
    video.volume = previousMuted ? 0 : previousVolume;
  }

  // ─── Core ad handling ────────────────────────────────────────────────────

  function onAdStart(player) {
    AdShieldShared.log('Ad started.');
    adsBlocked++;

    const video = player.querySelector('video');
    if (video) muteVideo(video);

    AdShieldShared.createOverlay(player, { adsBlocked });
    startSkipPolling(player);
  }

  function onAdEnd(player) {
    AdShieldShared.log('Ad ended.');
    stopSkipPolling();

    const video = player.querySelector('video');
    if (video) unmuteVideo(video);

    AdShieldShared.removeOverlay();
  }

  // ─── Skip-button polling ─────────────────────────────────────────────────

  /**
   * Primary skip strategy: jump the video's currentTime to the end of the ad.
   *
   * dispatchEvent() produces events where isTrusted=false. YouTube's click
   * handlers reject those, so programmatic button-clicks silently do nothing.
   * Manipulating video.currentTime bypasses that check entirely — YouTube has
   * no trust gate on the HTMLMediaElement API.
   *
   * Returns true if we could advance the time (duration was finite & known).
   */
  function trySkipViaVideoTime(video) {
    if (!video) return false;
    const dur = video.duration;
    if (!isFinite(dur) || dur <= 0) return false;
    AdShieldShared.log(`Seeking to end of ad (duration=${dur.toFixed(1)}s)`);
    video.currentTime = dur;
    return true;
  }

  function startSkipPolling(player) {
    stopSkipPolling();

    // Tracks whether the skip button has appeared yet (for status text only).
    let skipButtonSeen = false;

    skipPollTimer = setInterval(() => {
      // Re-assert mute every tick — YouTube's player can restore volume internally.
      const video = player.querySelector('video');
      if (video && (!video.muted || video.volume > 0)) {
        video.muted  = true;
        video.volume = 0;
      }

      // Is a skip button present in the DOM right now?
      const skipEl = SKIP_SELECTORS.reduce(
        (found, sel) => found || document.querySelector(sel),
        null
      );

      if (skipEl) {
        const rect = skipEl.getBoundingClientRect();
        const isVisible = rect.width > 0 || rect.height > 0;

        if (isVisible && !skipButtonSeen) {
          skipButtonSeen = true;
          AdShieldShared.log('Skip button appeared — seeking to end of ad.');
          AdShieldShared.updateOverlayStatus('⏭', 'Skipping ad…');
        }

        if (isVisible) {
          // Jump video to end of ad segment. If duration isn't known yet, keep
          // retrying — it typically becomes available within a tick or two.
          trySkipViaVideoTime(video);
        }
      }
    }, 250);
  }

  function stopSkipPolling() {
    if (skipPollTimer !== null) {
      clearInterval(skipPollTimer);
      skipPollTimer = null;
    }
  }

  // ─── MutationObserver on the player element ───────────────────────────────

  function attachPlayerObserver(player) {
    if (playerObserver) {
      playerObserver.disconnect();
      playerObserver = null;
    }

    let wasShowingAd = player.classList.contains('ad-showing');
    if (wasShowingAd) onAdStart(player);

    playerObserver = new MutationObserver(() => {
      const isShowingAd = player.classList.contains('ad-showing');

      if (isShowingAd && !wasShowingAd) {
        onAdStart(player);
      } else if (!isShowingAd && wasShowingAd) {
        onAdEnd(player);
      }

      wasShowingAd = isShowingAd;
    });

    // Only observe class attribute changes on this one element — minimal overhead.
    playerObserver.observe(player, { attributes: true, attributeFilter: ['class'] });
    AdShieldShared.log('Observer attached to player.');
  }

  // ─── Wait for the player element ─────────────────────────────────────────

  function waitForPlayer() {
    return new Promise((resolve) => {
      const existing = document.querySelector('.html5-video-player');
      if (existing) return resolve(existing);

      const bodyObserver = new MutationObserver(() => {
        const el = document.querySelector('.html5-video-player');
        if (el) {
          bodyObserver.disconnect();
          resolve(el);
        }
      });
      bodyObserver.observe(document.body, { childList: true, subtree: true });
    });
  }

  // ─── SPA navigation handling ──────────────────────────────────────────────

  async function init() {
    stopSkipPolling();
    AdShieldShared.removeOverlay();
    if (playerObserver) {
      playerObserver.disconnect();
      playerObserver = null;
    }

    const player = await waitForPlayer();
    attachPlayerObserver(player);
  }

  // "yt-navigate-finish" fires after YouTube's router completes each navigation.
  document.addEventListener('yt-navigate-finish', () => {
    AdShieldShared.log('yt-navigate-finish — re-initialising.');
    init();
  });

  // Run immediately for direct URL visits / extension reloads.
  init();
})();
