(() => {
  const PREFIX = 'youtube.';
  let settings = null; // Unknown until storage answers.

  function redirectIfShort() {
    const target = settings?.['youtube.shorts'] && RSC.shortsToWatch(location.href);
    if (target) location.replace(target);
  }

  // youtube.homeFeed -> <html data-rsc-home-feed="on|off">, which youtube.css reads.
  function apply() {
    for (const [key, enabled] of Object.entries(settings)) {
      if (!key.startsWith(PREFIX)) continue;
      const name = key.slice(PREFIX.length);
      const dataKey = `rsc${name[0].toUpperCase()}${name.slice(1)}`;
      document.documentElement.dataset[dataKey] = enabled ? 'on' : 'off';
    }
    redirectIfShort();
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
      const target = link && settings?.['youtube.shorts'] && RSC.shortsToWatch(link.href);
      if (!target) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      location.assign(target);
    },
    true,
  );

  // Covers internal navigations that did not start with a click on a link.
  document.addEventListener('yt-navigate-finish', redirectIfShort);

  chrome.storage.onChanged.addListener((_changes, area) => {
    if (area === 'local') refresh();
  });
  refresh();
})();
