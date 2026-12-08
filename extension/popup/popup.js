const text = (key, ...values) => chrome.i18n.getMessage(key, values.map(String));
const $ = (selector) => document.querySelector(selector);

function element(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function updateSummary() {
  const total = document.querySelectorAll('#platforms input').length;
  const hidden = document.querySelectorAll('#platforms input:checked').length;
  const [lead, rest] =
    hidden === total
      ? [text('allHiddenLead'), text('allHiddenRest')]
      : [String(hidden), text('summary', total)];
  $('#summary').replaceChildren(element('strong', {}, lead), ` ${rest}`);
}

function optionRow({ key, labelKey, noteKey }, enabled) {
  const input = element('input', { type: 'checkbox', name: key, checked: enabled });
  input.setAttribute('role', 'switch');
  input.addEventListener('change', async () => {
    const value = input.checked;
    updateSummary();
    try {
      await chrome.storage.local.set({ [key]: value });
    } catch (error) {
      input.checked = !value; // Keep showing what is really stored.
      updateSummary();
      console.error('Could not save the setting', error);
    }
  });
  const note = element('small', {}, text(noteKey));
  return element('label', { className: 'option' }, element('span', {}, text(labelKey), note), input);
}

function platformSection({ nameKey, options }, settings) {
  if (options.length === 0) {
    const soon = element('small', {}, text('comingSoon'));
    return element('section', { className: 'upcoming' }, text(nameKey), soon);
  }
  return element(
    'details',
    { open: true },
    element('summary', {}, text(nameKey)),
    ...options.map((option) => optionRow(option, settings[option.key])),
  );
}

const root = document.documentElement;
root.lang = chrome.i18n.getUILanguage();
$('#settings-button').ariaLabel = text('settings');
$('#dark-label').textContent = text('darkMode');
$('#dark').checked = root.dataset.theme === 'dark';
$('#dark').addEventListener('change', ({ target }) => {
  root.dataset.theme = target.checked ? 'dark' : 'light';
  localStorage.setItem('theme', root.dataset.theme);
});

RSC.loadSettings(chrome.storage.local).then((settings) => {
  $('#platforms').append(...RSC.platforms.map((platform) => platformSection(platform, settings)));
  updateSummary();
});
