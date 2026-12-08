(() => {
  const PREFIX = 'youtube.';
  const OPEN_TIMEOUT_MS = 8000;
  let settings = null; // Unknown until storage answers.
  let routerReady = false;
  let openTimer;

  // youtube-page.js handles this event. If YouTube does not react, the home
  // page is a safe place to land: never the Shorts feed.
  function goHomeIfStuck(ms) {
    clearTimeout(openTimer);
    openTimer = setTimeout(() => location.replace('/'), ms);
  }

  function openVideo(videoId) {
    goHomeIfStuck(OPEN_TIMEOUT_MS);
    document.dispatchEvent(new CustomEvent('rsc-open-video', { detail: videoId }));
  }

  function leaveShort() {
    const videoId = routerReady && settings?.['youtube.shorts'] && RSC.shortsId(location.href);
    if (videoId) openVideo(videoId);
  }

  // youtube.homeFeed -> <html data-rsc-home-feed="on|off">, which youtube.css reads.
  function apply() {
    for (const [key, enabled] of Object.entries(settings)) {
      if (!key.startsWith(PREFIX)) continue;
      const name = key.slice(PREFIX.length);
      const dataKey = `rsc${name[0].toUpperCase()}${name.slice(1)}`;
      document.documentElement.dataset[dataKey] = enabled ? 'on' : 'off';
    }
    leaveShort();
  }

  async function refresh() {
    settings = await RSC.loadSettings(chrome.storage.local);
    apply();
  }

  // The search filter has no attribute that identifies it, only its text.
  function markShortsChips() {
    for (const chip of document.querySelectorAll('yt-chip-cloud-chip-renderer')) {
      chip.toggleAttribute('data-rsc-shorts-chip', chip.textContent.trim() === 'Shorts');
    }
  }

  let scheduled = false;
  new MutationObserver(() => {
    if (scheduled) return;
    scheduled = true;
    setTimeout(() => {
      scheduled = false;
      markShortsChips();
    }, 100);
  }).observe(document, { childList: true, characterData: true, subtree: true });

  // YouTube changes pages without a network navigation, so the redirect rule
  // never sees these clicks. Modified clicks open a new tab, which it does see.
  document.addEventListener(
    'click',
    (event) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element && event.target.closest('a[href]');
      const videoId = link && settings?.['youtube.shorts'] && RSC.shortsId(link.href);
      if (!videoId) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      openVideo(videoId);
    },
    true,
  );

  // Going back to a Short would open its video again, so skip that entry.
  window.addEventListener(
    'popstate',
    (event) => {
      if (!settings?.['youtube.shorts'] || !RSC.shortsId(location.href)) return;
      event.stopImmediatePropagation();
      goHomeIfStuck(1000); // There may be nothing further back.
      history.back();
    },
    true,
  );

  // Fires after the first load and after every internal navigation.
  document.addEventListener('yt-navigate-finish', () => {
    routerReady = true;
    clearTimeout(openTimer);
    leaveShort();
  });

  chrome.storage.onChanged.addListener((_changes, area) => {
    if (area === 'local') refresh();
  });
  refresh();
})();
