const root = document.documentElement;
const $ = (selector) => document.querySelector(selector);
let messages = {};

// chrome.i18n always follows the browser, so the popup reads the same files
// itself to let people choose another language.
async function loadLanguage(language) {
  const url = chrome.runtime.getURL(`_locales/${language}/messages.json`);
  messages = await (await fetch(url)).json();
  root.lang = language;
}

const text = (key, value) => messages[key].message.replace('$1', value);

function element(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

// An element whose text follows the chosen language.
function translated(tag, key) {
  const node = element(tag);
  node.dataset.text = key;
  return node;
}

function updateTexts() {
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = text(node.dataset.text);
  for (const node of document.querySelectorAll('[data-label]')) node.ariaLabel = text(node.dataset.label);
  updateSummary();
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
  const description = element('span', {}, translated('span', labelKey), translated('small', noteKey));
  return element('label', { className: 'option' }, description, input);
}

function platformSection({ nameKey, options }, settings) {
  if (options.length === 0) {
    const soon = translated('small', 'comingSoon');
    return element('section', { className: 'upcoming' }, translated('span', nameKey), soon);
  }
  return element(
    'details',
    { open: true },
    translated('summary', nameKey),
    ...options.map((option) => optionRow(option, settings[option.key])),
  );
}

$('#dark').checked = root.dataset.theme === 'dark';
$('#dark').addEventListener('change', ({ target }) => {
  root.dataset.theme = target.checked ? 'dark' : 'light';
  localStorage.setItem('theme', root.dataset.theme);
});

const browserLanguage = chrome.i18n.getUILanguage().startsWith('es') ? 'es' : 'en';
const language = localStorage.getItem('language') ?? browserLanguage;
$('#english').checked = language === 'en';
$('#english').addEventListener('change', async ({ target }) => {
  const chosen = target.checked ? 'en' : 'es';
  localStorage.setItem('language', chosen);
  await loadLanguage(chosen);
  updateTexts();
});

Promise.all([RSC.loadSettings(chrome.storage.local), loadLanguage(language)]).then(([settings]) => {
  $('#platforms').append(...RSC.platforms.map((platform) => platformSection(platform, settings)));
  updateTexts();
});
