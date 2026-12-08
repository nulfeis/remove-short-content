importScripts('platforms.js');

const RULESET = ['youtube-shorts'];
let pending = Promise.resolve();

// Runs one at a time so that quick toggles cannot finish out of order.
function syncRedirect() {
  pending = pending
    .then(async () => {
      const settings = await RSC.loadSettings(chrome.storage.local);
      await chrome.declarativeNetRequest.updateEnabledRulesets(
        settings['youtube.shorts']
          ? { enableRulesetIds: RULESET }
          : { disableRulesetIds: RULESET },
      );
    })
    .catch((error) => console.error('Could not update the Shorts redirect', error));
}

// Enabled rulesets are reset when the extension is updated.
chrome.runtime.onInstalled.addListener(syncRedirect);
chrome.runtime.onStartup.addListener(syncRedirect);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes['youtube.shorts']) syncRedirect();
});
