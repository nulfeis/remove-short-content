const text = (key) => chrome.i18n.getMessage(key);

function element(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function optionRow({ key, labelKey }, enabled) {
  const input = element('input', { type: 'checkbox', name: key, checked: enabled });
  input.setAttribute('role', 'switch');
  input.addEventListener('change', async () => {
    const value = input.checked;
    try {
      await chrome.storage.local.set({ [key]: value });
    } catch (error) {
      input.checked = !value; // Keep showing what is really stored.
      console.error('Could not save the setting', error);
    }
  });
  return element('label', { className: 'option' }, text(labelKey), input);
}

function platformSection({ nameKey, options }, settings) {
  if (options.length === 0) {
    const soon = element('span', { className: 'soon' }, text('comingSoon'));
    const heading = element('div', { className: 'heading' }, text(nameKey), soon);
    return element('section', { className: 'platform' }, heading);
  }
  return element(
    'details',
    { className: 'platform', open: true },
    element('summary', {}, text(nameKey)),
    ...options.map((option) => optionRow(option, settings[option.key])),
  );
}

document.documentElement.lang = chrome.i18n.getUILanguage();
RSC.loadSettings(chrome.storage.local).then((settings) => {
  document
    .querySelector('#platforms')
    .append(...RSC.platforms.map((platform) => platformSection(platform, settings)));
});
