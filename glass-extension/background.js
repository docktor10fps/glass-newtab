// Клік по іконці (або Alt+G) відкриває список вкладок.
if (chrome.sidePanel) {
  // Chrome, Edge
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(console.error);
} else if (chrome.sidebarAction) {
  // Firefox
  chrome.action.onClicked.addListener(() => chrome.sidebarAction.toggle());
}
// У Vivaldi список відкривається спливним вікном, це задано в маніфесті.
