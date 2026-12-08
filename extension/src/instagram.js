(() => {
  let settings = null; // Unknown until storage answers.

  // Home and Explore share their markup with other pages, so the CSS needs the address.
  function markPage() {
    // Narrow windows move to /explore/search/ when the search box is focused.
    const pages = { '/': 'home', '/explore/': 'explore', '/explore/search/': 'explore' };
    document.documentElement.dataset.rscPage = pages[location.pathname] ?? 'other';
  }

  function leaveReels() {
    const target = settings?.['instagram.reels'] && RSC.withoutReels(location.href);
    // Replacing the entry keeps the back button from returning to the feed.
    if (target) location.replace(target);
  }

  async function refresh() {
    settings = await RSC.loadSettings(chrome.storage.local);
    RSC.applySettings('instagram.', settings);
    leaveReels();
  }

  // Instagram changes pages without a network navigation.
  navigation.addEventListener('currententrychange', () => {
    markPage();
    leaveReels();
  });
  chrome.storage.onChanged.addListener((_changes, area) => {
    if (area === 'local') refresh();
  });
  markPage();
  refresh();
})();
