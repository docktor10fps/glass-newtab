# Glass New Tab

A glass-style new tab page and vertical tab list for Chrome, Edge, Vivaldi and Firefox.

![Dark glass](docs/dark.png)
![Light glass](docs/light.png)

<img src="docs/tabs.png" alt="Vertical tab list" width="260">

## Which version do I need?

Download the file for your browser. All versions are on the [Releases](https://github.com/docktor10fps/glass-newtab/releases) page.

| Browser | Download | Tab list opens as | Tested |
|---|---|---|---|
| Chrome | [glass-chrome-1.3.0.zip](https://github.com/docktor10fps/glass-newtab/releases/download/v1.3.0/glass-chrome-1.3.0.zip) | side panel | yes, in Chrome 159 |
| Edge | [glass-edge-1.3.0.zip](https://github.com/docktor10fps/glass-newtab/releases/download/v1.3.0/glass-edge-1.3.0.zip) | side panel | yes, in Edge 159 |
| Vivaldi | [glass-vivaldi-1.3.0.zip](https://github.com/docktor10fps/glass-newtab/releases/download/v1.3.0/glass-vivaldi-1.3.0.zip) | popup | only in Chrome, not in Vivaldi itself yet |
| Firefox 140+ | [glass-firefox-1.3.0.zip](https://github.com/docktor10fps/glass-newtab/releases/download/v1.3.0/glass-firefox-1.3.0.zip) | sidebar | shared code only, not in Firefox itself yet |

The interface is available in English and Ukrainian. It follows your browser language, and you can change it under **Appearance → Language**.

## Features

- Clock, search through your browser's default search engine, site tiles, a to-do list and recently closed tabs.
- Tab list with search, muting and duplicate closing (`Alt+G`).
- Dark or light glass, four backgrounds or your own photo, adjustable blur and dimming.
- English and Ukrainian interface.

## Installation

### Chrome, Edge and Vivaldi

1. Download the zip for your browser and unzip it into a permanent folder. The browser loads the extension from there, so don't move or delete the folder later.
2. Open the extensions page: `chrome://extensions`, `edge://extensions` or `vivaldi://extensions`.
3. Turn on **Developer mode**.
4. Click **Load unpacked** and select the unzipped folder that contains `manifest.json`.

In Vivaldi, also allow extensions to control the new tab page in the tab settings.

### Firefox

1. Download the Firefox zip.
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on** and select the zip.

Firefox removes temporary add-ons when it restarts. A permanent install requires a package signed on [addons.mozilla.org](https://addons.mozilla.org/developers/).

## Chrome frame themes

`glass-theme` (dark) and `glass-theme-light` (light) recolor the Chrome window frame. Get them from this repository (**Code → Download ZIP**) and load them the same way as the extension. Only one theme can be active at a time.

## Build from source

Requires [Node.js](https://nodejs.org) 22.2 or newer. There are no third-party packages.

```
node build.js
```

The `dist` folder will contain a ready-to-load folder and a zip for each browser.

- `glass-extension`: shared source code.
- `build.js`: builds the version for each browser.

## Privacy

To-dos, tiles, photos and settings are stored only in your browser. The extension has no server and collects no data. Search queries go to your default search engine.

| Permission | Why it is needed |
|---|---|
| `tabs`, `sessions` | list open and recently closed tabs |
| `topSites` | initial set of tiles |
| `favicon` | site icons (Chrome, Edge, Vivaldi) |
| `search` | search with the default search engine |
| `storage`, `unlimitedStorage` | settings and the background photo |
| `sidePanel` | side panel (Chrome, Edge) |
