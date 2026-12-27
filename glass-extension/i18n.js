// Мова сторінок. Назва й опис розширення — окремо, у _locales: їх показує сам браузер.
// Щоб додати мову: новий словник тут, кнопка в newtab.html і тека в _locales.
const TEXT = {
  en: {
    newTab: 'New tab', search: 'Search or enter a site address', searchKey: 'Press / to jump to search', favorites: 'Favorite sites',
    todos: 'To-do', addTodo: 'Add a task', newTodo: 'New task', recent: 'Recently closed', recentEmpty: 'Closed tabs will appear here.',
    look: 'Appearance', glass: 'Glass', dark: 'Dark', light: 'Light', background: 'Background',
    dusk: 'Dusk', sea: 'Sea', forest: 'Forest', graphite: 'Graphite', photo: 'Choose your own photo',
    photoError: 'This photo could not be opened. Try a JPG or PNG.', blur: 'Glass blur', dim: 'Background dimming',
    showTodos: 'Show to-do list', showRecent: 'Show recently closed', language: 'Language', auto: 'Auto',
    address: 'Address', name: 'Name', urlError: 'This doesn’t look like a site address. Try something like example.com',
    remove: 'Delete', cancel: 'Cancel', save: 'Save', edit: 'Edit', add: 'Add', newSite: 'New site', editSite: 'Edit site',
    window: 'Window', tab: { one: 'tab', other: 'tabs' },
    tabs: 'Tabs', findTab: 'Find a tab', noTab: 'No matching tabs.', untitled: 'Untitled',
    unmute: 'Unmute', mute: 'Mute', close: 'Close', closeDupes: 'Close duplicates',
  },
  uk: {
    newTab: 'Нова вкладка', search: 'Пошук або адреса сайту', searchKey: 'Натисни /, щоб перейти до пошуку', favorites: 'Улюблені сайти',
    todos: 'Справи', addTodo: 'Додати справу', newTodo: 'Нова справа', recent: 'Нещодавно закриті', recentEmpty: 'Тут з’являться закриті вкладки.',
    look: 'Вигляд', glass: 'Скло', dark: 'Темне', light: 'Світле', background: 'Тло',
    dusk: 'Сутінки', sea: 'Море', forest: 'Ліс', graphite: 'Графіт', photo: 'Вибрати своє фото',
    photoError: 'Не вдалося відкрити це фото. Спробуй JPG або PNG.', blur: 'Розмиття скла', dim: 'Приглушення тла',
    showTodos: 'Показувати справи', showRecent: 'Показувати нещодавно закриті', language: 'Мова', auto: 'Авто',
    address: 'Адреса', name: 'Назва', urlError: 'Це не схоже на адресу сайту. Спробуй так: example.com',
    remove: 'Видалити', cancel: 'Скасувати', save: 'Зберегти', edit: 'Змінити', add: 'Додати', newSite: 'Новий сайт', editSite: 'Змінити сайт',
    window: 'Вікно', tab: { one: 'вкладка', few: 'вкладки', other: 'вкладок' },
    tabs: 'Вкладки', findTab: 'Знайти вкладку', noTab: 'Такої вкладки немає.', untitled: 'Без назви',
    unmute: 'Увімкнути звук', mute: 'Вимкнути звук', close: 'Закрити', closeDupes: 'Закрити дублікати',
  },
};

export let lang;

// «Авто»: перша з мов браузера, яку ми знаємо, інакше англійська.
function resolve(choice) {
  if (Object.hasOwn(TEXT, choice)) return choice;
  return navigator.languages.map(l => l.split('-')[0].toLowerCase()).find(l => Object.hasOwn(TEXT, l)) ?? 'en';
}

export const t = key => TEXT[lang][key];
export function count(n, key) {
  const forms = t(key);
  return `${n} ${forms[new Intl.PluralRules(lang).select(n)] ?? forms.other}`;
}

// Заповнює написи на сторінці. Повертає true, якщо мова змінилася.
export function setLang(choice) {
  const next = resolve(choice);
  if (next === lang) return false;
  lang = next;
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const attr of ['placeholder', 'title', 'aria-label']) {
    for (const el of document.querySelectorAll(`[data-t-${attr}]`)) el.setAttribute(attr, t(el.getAttribute(`data-t-${attr}`)));
  }
  return true;
}

setLang(localStorage.getItem('lang')); // останній вибір, доки читаються налаштування
