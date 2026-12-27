import { loadSettings, applyLook, applyWallpaper, siteIcon, h, icon, host } from './common.js';
import { t as tr, setLang } from './i18n.js';

const $ = id => document.getElementById(id);
const { id: windowId } = await chrome.windows.getCurrent();
let shown = [], duplicates = [];

function row(tab, isLastPinned) {
  const title = tab.title || host(tab.url) || tr('untitled');
  const go = h('button', { className: 'go', title, onclick: () => chrome.tabs.update(tab.id, { active: true }) },
    siteIcon(tab.url || '', 32, tab.favIconUrl), h('span', { className: 'ellipsis', textContent: title }));
  if (tab.active) go.setAttribute('aria-current', 'true');

  const muted = tab.mutedInfo?.muted;
  let sound = null;
  if (tab.audible || muted) {
    sound = h('button', { className: 'icon-btn', title: tr(muted ? 'unmute' : 'mute'),
      onclick: () => chrome.tabs.update(tab.id, { muted: !muted }) }, icon(muted ? 'muted' : 'sound'));
    sound.setAttribute('aria-label', sound.title);
  }
  const close = h('button', { className: 'icon-btn close', title: tr('close'), onclick: () => chrome.tabs.remove(tab.id) }, icon('close'));
  close.setAttribute('aria-label', `${tr('close')}: ${title}`);

  const li = h('li', {}, go, sound, close);
  li.classList.toggle('active', tab.active);
  li.classList.toggle('sleep', !!tab.discarded);
  li.classList.toggle('pinned-last', isLastPinned);
  li.onauxclick = e => { if (e.button === 1) { e.preventDefault(); chrome.tabs.remove(tab.id); } };
  return li;
}

// Дублікат — звичайна вкладка з тією самою адресою. Активну й закріплені не чіпаємо.
function findDuplicates(tabs) {
  const groups = Map.groupBy(tabs.filter(t => /^https?:/.test(t.url)), t => t.url);
  return [...groups.values()].flatMap(g => {
    const keep = g.find(t => t.active) ?? g.find(t => t.pinned) ?? g[0];
    return g.filter(t => t !== keep && !t.pinned).map(t => t.id);
  });
}

async function render() {
  const tabs = await chrome.tabs.query({ windowId });
  const q = $('filter').value.trim().toLowerCase();
  shown = q ? tabs.filter(t => `${t.title} ${t.url}`.toLowerCase().includes(q)) : tabs;
  const lastPinned = shown.findLastIndex(t => t.pinned);
  const scroll = $('tabs').scrollTop;
  $('tabs').replaceChildren(...(shown.length
    ? shown.map((t, i) => row(t, i === lastPinned && i < shown.length - 1))
    : [h('li', { className: 'empty', textContent: tr('noTab') })]));
  $('tabs').scrollTop = scroll;
  duplicates = findDuplicates(tabs);
  $('dupes').hidden = !duplicates.length;
  $('dupes').textContent = `${tr('closeDupes')} (${duplicates.length})`;
}

let queued = false;
function schedule() {
  if (queued) return;
  queued = true;
  setTimeout(() => { queued = false; render(); }, 60);
}
for (const ev of ['onCreated', 'onRemoved', 'onUpdated', 'onActivated', 'onMoved', 'onAttached', 'onDetached']) {
  chrome.tabs[ev].addListener(schedule);
}

$('filter').oninput = render;
$('filter').onkeydown = e => {
  if (e.key === 'Enter' && shown[0]) { chrome.tabs.update(shown[0].id, { active: true }); $('filter').value = ''; render(); }
  if (e.key === 'Escape' && $('filter').value) { e.preventDefault(); $('filter').value = ''; render(); }
};
$('new').append(icon('plus'));
$('new').onclick = () => chrome.tabs.create({ windowId });
$('dupes').onclick = () => chrome.tabs.remove(duplicates);

async function look() {
  const s = await loadSettings();
  applyLook(s);
  if (setLang(s.lang)) render();
  await applyWallpaper(s.scene);
}
chrome.storage.onChanged.addListener(c => { if (c.settings || c.wallpaper) look(); });
look();
render();
