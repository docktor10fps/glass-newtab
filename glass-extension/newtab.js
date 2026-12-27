import { DEFAULTS, loadSettings, applyLook, applyWallpaper, hasFavicons, siteIcon, h, icon, host } from './common.js';
import { t as tr, lang, setLang, count } from './i18n.js';

const $ = id => document.getElementById(id);
const store = chrome.storage.local;
let settings, clock, tiles = [], todos = [], icons = {};

/* ---------- Годинник ---------- */
function tick() {
  clearTimeout(clock);
  const now = new Date();
  $('clock').textContent = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  $('date').textContent = now.toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long' });
  clock = setTimeout(tick, 60000 - (Date.now() % 60000) + 20);
}

/* ---------- Пошук ---------- */
// Повертає адресу, якщо текст схожий на сайт, інакше null.
function toUrl(text) {
  text = text.trim();
  if (!text || /\s/.test(text)) return null;
  const hasScheme = /^https?:\/\//i.test(text);
  const isLocal = /^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?(\/|$)/i.test(text);
  const isDomain = /^([\p{L}\p{N}-]+\.)+\p{L}{2,}(:\d+)?([/?#]|$)/iu.test(text);
  if (!hasScheme && !isLocal && !isDomain) return null;
  try { return new URL(hasScheme ? text : (isLocal ? 'http://' : 'https://') + text).href; } catch { return null; }
}

$('search').addEventListener('submit', e => {
  e.preventDefault();
  const text = $('query').value.trim();
  if (!text) return;
  const url = toUrl(text);
  if (url) location.href = url;
  else chrome.search.query({ text, disposition: 'CURRENT_TAB' });
});
document.addEventListener('keydown', e => {
  if (e.key === '/' && !e.target.closest('input, dialog') && !$('tile-dialog').open) {
    e.preventDefault();
    $('query').focus();
  }
});

/* ---------- Плитки ---------- */
let editing = null, dragged = null;

async function loadTiles() {
  const saved = await store.get('tiles');
  if (saved.tiles) { tiles = saved.tiles; return; }
  let top;
  if (hasFavicons) top = await chrome.topSites.get();
  else {
    try { top = await chrome.topSites.get({ includeFavicon: true }); } catch { top = await chrome.topSites.get(); }
    for (const t of top) if (t.favicon) icons[host(t.url)] = t.favicon;
  }
  tiles = top.filter(t => /^https?:/.test(t.url)).slice(0, 7).map(t => ({ url: t.url, name: host(t.url) }));
  await store.set({ tiles });
}
const saveTiles = () => store.set({ tiles });

// Firefox: запам'ятовуємо іконки сайтів із плиток, коли ці сайти відкриті в інших вкладках.
async function loadIcons() {
  if (hasFavicons) return;
  const wanted = new Set(tiles.map(t => host(t.url)));
  const all = { ...(await store.get('icons')).icons, ...icons };
  for (const t of await chrome.tabs.query({})) if (t.favIconUrl?.startsWith('data:')) all[host(t.url)] = t.favIconUrl;
  icons = Object.fromEntries(Object.entries(all).filter(([site]) => wanted.has(site)));
  await store.set({ icons });
}

function renderTiles() {
  $('tiles').replaceChildren(...tiles.map((t, i) => {
    const face = h('span', { className: 'face glass' }, siteIcon(t.url, 64, icons[host(t.url)]));
    const link = h('a', { href: t.url, title: t.name, draggable: false }, face, h('span', { className: 'ellipsis', textContent: t.name }));
    const edit = h('button', { className: 'edit', textContent: '…', title: tr('edit'), onclick: () => openTile(i) });
    edit.setAttribute('aria-label', `${tr('edit')}: ${t.name}`);
    const el = h('div', { className: 'tile', draggable: true }, link, edit);
    el.ondragstart = () => { dragged = i; el.classList.add('drag'); };
    el.ondragend = () => { dragged = null; el.classList.remove('drag'); };
    el.ondragover = e => { if (dragged !== null) e.preventDefault(); };
    el.ondrop = e => {
      if (dragged === null) return;
      e.preventDefault();
      tiles.splice(i, 0, ...tiles.splice(dragged, 1));
      dragged = null;
      saveTiles(); renderTiles();
    };
    return el;
  }), h('div', { className: 'tile' },
    h('button', { className: 'tile-add', onclick: () => openTile(null) },
      h('span', { className: 'face glass' }, icon('plus')), h('span', { textContent: tr('add') }))));
}

function openTile(i) {
  editing = i;
  $('tile-title').textContent = tr(i === null ? 'newSite' : 'editSite');
  $('tile-url').value = i === null ? '' : tiles[i].url;
  $('tile-name').value = i === null ? '' : tiles[i].name;
  $('tile-delete').hidden = i === null;
  $('tile-error').hidden = true;
  $('tile-dialog').showModal();
}
$('tile-form').addEventListener('submit', e => {
  e.preventDefault();
  const url = toUrl($('tile-url').value);
  if (!url) { $('tile-error').hidden = false; $('tile-url').focus(); return; }
  const tile = { url, name: $('tile-name').value.trim() || host(url) };
  if (editing === null) tiles.push(tile); else tiles[editing] = tile;
  saveTiles(); renderTiles();
  $('tile-dialog').close();
});
$('tile-delete').onclick = () => { tiles.splice(editing, 1); saveTiles(); renderTiles(); $('tile-dialog').close(); };
$('tile-cancel').onclick = () => $('tile-dialog').close();

/* ---------- Справи ---------- */
function renderTodos() {
  const items = todos.map((t, i) => {
    const box = h('input', { type: 'checkbox', checked: t.done, onchange: () => { t.done = box.checked; saveTodos(); } });
    const del = h('button', { className: 'icon-btn', onclick: () => { todos.splice(i, 1); saveTodos(); } }, icon('close'));
    del.setAttribute('aria-label', `${tr('remove')}: ${t.text}`);
    return h('li', { className: t.done ? 'done' : '' }, h('label', {}, box, h('span', { textContent: t.text })), del);
  });
  $('todos').replaceChildren(...items);
}
function saveTodos() { store.set({ todos }); renderTodos(); }
$('todo-form').addEventListener('submit', e => {
  e.preventDefault();
  const text = $('todo-input').value.trim();
  if (!text) return;
  todos.push({ text, done: false });
  $('todo-input').value = '';
  saveTodos();
  $('todos').lastElementChild.scrollIntoView({ block: 'nearest' });
});
$('todo-add').append(icon('plus'));

/* ---------- Нещодавно закриті ---------- */
async function renderRecent() {
  const sessions = await chrome.sessions.getRecentlyClosed({ maxResults: 15 });
  const items = sessions
    .filter(s => s.window || /^https?:/.test(s.tab.url))
    .slice(0, 8)
    .map(s => {
      const tab = s.tab ?? s.window.tabs[0];
      const id = s.tab?.sessionId ?? s.window.sessionId;
      const label = s.tab ? (tab.title || host(tab.url)) : `${tr('window')}: ${count(s.window.tabs.length, 'tab')}`;
      return h('li', {}, h('button', { title: label, onclick: () => chrome.sessions.restore(id) },
        siteIcon(tab?.url ?? '', 32, tab?.favIconUrl), h('span', { className: 'ellipsis', textContent: label })));
    });
  $('recent').replaceChildren(...(items.length ? items : [h('li', { className: 'empty', textContent: tr('recentEmpty') })]));
}
chrome.sessions.onChanged.addListener(renderRecent);

/* ---------- Вигляд ---------- */
function applySettings() {
  applyLook(settings);
  if (setLang(settings.lang)) { tick(); renderTiles(); renderTodos(); renderRecent(); }
  $('todos-card').hidden = !settings.showTodos;
  $('recent-card').hidden = !settings.showRecent;
  for (const k of ['mode', 'scene', 'lang']) for (const r of document.querySelectorAll(`[name=${k}]`)) r.checked = r.value === settings[k];
  for (const k of ['blur', 'dim']) $(k).value = settings[k];
  for (const k of ['showTodos', 'showRecent']) $(k).checked = settings[k];
}
function change(patch, save = true) {
  Object.assign(settings, patch);
  applySettings();
  if (save) store.set({ settings });
}
// Скільки приглушити фото, щоб текст читався: світле в темному режимі, темне — у світлому.
function photoDim(mode, light) {
  return Math.max(DEFAULTS.dim, Math.round(mode === 'light' ? (1 - light) * 75 : light * 60));
}
for (const r of document.querySelectorAll('[name=mode]')) r.onchange = () => {
  const patch = { mode: r.value };
  if (settings.scene === 'photo') patch.dim = photoDim(r.value, settings.photoLight ?? 0.5);
  change(patch);
};
for (const r of document.querySelectorAll('[name=scene]')) r.onchange = () => {
  // Приглушення, підібране під фото, звичайному тлу не потрібне.
  const reset = settings.scene === 'photo' ? { dim: DEFAULTS.dim } : {};
  change({ scene: r.value, ...reset });
  applyWallpaper(r.value);
};
for (const r of document.querySelectorAll('[name=lang]')) r.onchange = () => change({ lang: r.value });
for (const k of ['blur', 'dim']) {
  $(k).oninput = () => change({ [k]: +$(k).value }, false);
  $(k).onchange = () => change({ [k]: +$(k).value });
}
for (const k of ['showTodos', 'showRecent']) $(k).onchange = () => change({ [k]: $(k).checked });

$('pick-photo').onclick = () => $('photo').click();
$('photo').onchange = async () => {
  const file = $('photo').files[0];
  $('photo').value = '';
  if (!file) return;
  $('photo-error').hidden = true;
  try {
    // Зменшуємо фото, щоб нова вкладка відкривалася швидко.
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 2560 / Math.max(bmp.width, bmp.height));
    const canvas = h('canvas', { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
    canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
    await store.set({ wallpaper: canvas.toDataURL('image/jpeg', 0.86) });
    // Середня яскравість фото — від неї залежить приглушення.
    const dot = h('canvas', { width: 1, height: 1 }).getContext('2d');
    dot.imageSmoothingQuality = 'high';
    dot.drawImage(canvas, 0, 0, 1, 1);
    const [r, g, b] = dot.getImageData(0, 0, 1, 1).data;
    const light = (0.3 * r + 0.59 * g + 0.11 * b) / 255;
    change({ scene: 'photo', photoLight: light, dim: photoDim(settings.mode, light) });
    await applyWallpaper('photo');
  } catch {
    $('photo-error').hidden = false;
  }
};

/* ---------- Старт ---------- */
tick();
settings = await loadSettings();
applySettings();
applyWallpaper(settings.scene);
todos = (await store.get('todos')).todos ?? [];
renderTodos();
await loadTiles();
await loadIcons();
renderTiles();
renderRecent();

// Синхронізація між кількома відкритими новими вкладками.
chrome.storage.onChanged.addListener(c => {
  if (c.todos) { todos = c.todos.newValue ?? []; renderTodos(); }
  if (c.tiles) { tiles = c.tiles.newValue ?? []; renderTiles(); }
  if (c.settings) { settings = { ...settings, ...c.settings.newValue }; applySettings(); }
  if (c.settings || c.wallpaper) applyWallpaper(settings.scene);
});
