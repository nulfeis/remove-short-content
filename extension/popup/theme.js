// Runs before the popup is painted. localStorage is synchronous, unlike
// chrome.storage, so a dark popup never flashes light.
document.documentElement.dataset.theme = localStorage.getItem('theme') === 'dark' ? 'dark' : 'light';
