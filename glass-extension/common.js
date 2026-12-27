// Спільне для нової вкладки й бічної панелі: налаштування, тло, дрібні помічники.
export const DEFAULTS = { lang: 'auto', mode: 'dark', scene: 'dusk', blur: 22, dim: 20, showTodos: true, showRecent: true };

export async function loadSettings() {
  const { settings } = await chrome.storage.local.get('settings');
  return { ...DEFAULTS, ...settings };
}

export function applyLook(s) {
  const root = document.documentElement;
  root.dataset.mode = s.mode;
  root.dataset.scene = s.scene;
  root.style.setProperty('--blur', s.blur + 'px');
  root.style.setProperty('--dim', s.dim / 100);
  localStorage.setItem('lang', s.lang);
  localStorage.setItem('look', JSON.stringify({ mode: s.mode, scene: s.scene, blur: s.blur, dim: s.dim }));
}

export async function applyWallpaper(scene) {
  const el = document.querySelector('.scene');
  if (scene !== 'photo') { el.style.backgroundImage = ''; return; }
  const { wallpaper } = await chrome.storage.local.get('wallpaper');
  el.style.backgroundImage = wallpaper ? `url("${wallpaper}")` : '';
}

// Chromium сам віддає іконки сайтів. Firefox — ні, там беремо збережену або малюємо літеру.
export const hasFavicons = chrome.runtime.getManifest().permissions.includes('favicon');

export function siteIcon(url, size = 32, saved = '') {
  const letter = () => h('span', { className: 'letter', ariaHidden: 'true', textContent: (host(url)[0] ?? '•').toUpperCase() });
  let src = '';
  if (hasFavicons && url) {
    const u = new URL(chrome.runtime.getURL('/_favicon/'));
    u.searchParams.set('pageUrl', url);
    u.searchParams.set('size', size);
    src = u.href;
  } else if (saved?.startsWith('data:')) src = saved; // лише вбудовані: нічого не вантажимо з мережі
  if (!src) return letter();
  const img = h('img', { src, alt: '' });
  img.onerror = () => img.replaceWith(letter());
  return img;
}

export function h(tag, props = {}, ...children) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children.filter(c => c != null));
  return el;
}

export function icon(name) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', {
    close: 'M6 6l12 12M18 6L6 18',
    plus: 'M12 5v14M5 12h14',
    sound: 'M4 10v4h4l5 4V6L8 10H4M17 9a4 4 0 0 1 0 6',
    muted: 'M4 10v4h4l5 4V6L8 10H4M17 10l4 4M21 10l-4 4',
  }[name]);
  svg.append(path);
  return svg;
}

export function host(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
}
