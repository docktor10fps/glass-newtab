// Застосовує останній вигляд ще до першого малювання, щоб сторінка не блимала.
try {
  const s = JSON.parse(localStorage.getItem('look'));
  if (s) {
    document.documentElement.dataset.mode = s.mode;
    document.documentElement.dataset.scene = s.scene;
    document.documentElement.style.setProperty('--blur', s.blur + 'px');
    document.documentElement.style.setProperty('--dim', s.dim / 100);
  }
  // У Vivaldi список вкладок відкривається спливним вікном, йому потрібен власний розмір.
  if (chrome.extension.getViews({ type: 'popup' }).includes(window)) document.documentElement.dataset.popup = '';
} catch { /* некритично: вигляд застосує основний скрипт */ }
