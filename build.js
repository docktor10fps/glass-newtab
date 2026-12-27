// Збирає розширення для кожного браузера: node build.js
// Результат: dist/<браузер>/ (розпаковане) і dist/glass-<браузер>-<версія>.zip
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const SRC = path.join(__dirname, 'glass-extension'), DIST = path.join(__dirname, 'dist');
const base = JSON.parse(fs.readFileSync(path.join(SRC, 'manifest.json'), 'utf8'));
const without = (list, ...drop) => list.filter(x => !drop.includes(x));

const manifests = {
  chrome: () => base,
  edge: () => base,
  vivaldi() {
    // Vivaldi має власні панелі, тому список вкладок показуємо спливним вікном.
    const { side_panel, background, ...m } = base;
    return { ...m, permissions: without(m.permissions, 'sidePanel'), action: { ...m.action, default_popup: 'panel.html' } };
  },
  firefox() {
    const { side_panel, minimum_chrome_version, ...m } = base;
    return {
      ...m,
      permissions: without(m.permissions, 'sidePanel', 'favicon'),
      background: { scripts: ['background.js'] },
      sidebar_action: { default_title: '__MSG_tabs__', default_panel: 'panel.html', default_icon: m.icons, open_at_install: false },
      browser_specific_settings: { gecko: { id: 'glass-newtab@glass.local', strict_min_version: '140.0', data_collection_permissions: { required: ['none'] } } },
    };
  },
};

function files(dir, rel = '') {
  return fs.readdirSync(path.join(dir, rel), { withFileTypes: true })
    .flatMap(f => f.isDirectory() ? files(dir, rel + f.name + '/') : [rel + f.name]);
}

function zip(entries) {
  const parts = [], central = [];
  let offset = 0;
  for (const [name, data] of entries) {
    const n = Buffer.from(name), body = zlib.deflateRawSync(data, { level: 9 });
    const head = Buffer.alloc(26); // спільна частина обох заголовків
    head.writeUInt16LE(20, 0); head.writeUInt16LE(0x800, 2); head.writeUInt16LE(8, 4);
    head.writeUInt16LE(0x21, 8); // стала дата, щоб однаковий код давав однаковий архів
    head.writeUInt32LE(zlib.crc32(data), 10); head.writeUInt32LE(body.length, 14); head.writeUInt32LE(data.length, 18);
    head.writeUInt16LE(n.length, 22);
    parts.push(Buffer.from('PK\x03\x04'), head, n, body);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(offset, 10);
    central.push(Buffer.from('PK\x01\x02'), Buffer.from([20, 0]), head, tail, n);
    offset += 30 + n.length + body.length;
  }
  const dir = Buffer.concat(central), end = Buffer.alloc(18);
  end.writeUInt16LE(entries.length, 4); end.writeUInt16LE(entries.length, 6);
  end.writeUInt32LE(dir.length, 8); end.writeUInt32LE(offset, 12);
  return Buffer.concat([...parts, dir, Buffer.from('PK\x05\x06'), end]);
}

fs.rmSync(DIST, { recursive: true, force: true });
for (const [browser, manifest] of Object.entries(manifests)) {
  const m = manifest();
  const entries = files(SRC)
    .filter(f => f !== 'manifest.json' && !(f === 'background.js' && !m.background))
    .map(f => [f, fs.readFileSync(path.join(SRC, f))]);
  entries.unshift(['manifest.json', Buffer.from(JSON.stringify(m, null, 2) + '\n')]);
  for (const [name, data] of entries) {
    const to = path.join(DIST, browser, name);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, data);
  }
  fs.writeFileSync(path.join(DIST, `glass-${browser}-${m.version}.zip`), zip(entries));
  console.log(`${browser}: ${entries.length} файлів`);
}
