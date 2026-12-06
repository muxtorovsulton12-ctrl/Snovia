const { app, BrowserWindow, Tray, Menu, screen, ipcMain, nativeImage, globalShortcut } = require('electron');
const path = require('path');
const A = p => path.join(__dirname, 'assets', p);
const mac = process.platform === 'darwin', win = process.platform === 'win32';
const S = { modes: ['snow'], tint: 'snow', density: 50, wind: 30, scatter: true, hide: true, game: true, login: false };
let tray, pop, ov = [];

const send = (w, ch, d) => { if (w && !w.isDestroyed()) w.webContents.send(ch, d); };
const all = (ch, d) => { ov.forEach(w => send(w, ch, d)); send(pop, ch, d); };

function makeOverlays() {
  ov.forEach(w => !w.isDestroyed() && w.destroy());
  ov = screen.getAllDisplays().map(d => {
    const w = new BrowserWindow({
      ...d.bounds, transparent: true, frame: false, hasShadow: false, focusable: false,
      skipTaskbar: true, resizable: false, movable: false, fullscreenable: false,
      alwaysOnTop: true, show: false, webPreferences: { preload: path.join(__dirname, 'preload.js') }
    });
    w.__b = d.bounds;
    w.setIgnoreMouseEvents(true, { forward: true });
    w.setAlwaysOnTop(true, 'screen-saver');
    w.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    w.setContentProtection(S.hide);
    w.loadFile('overlay.html');
    w.once('ready-to-show', () => w.showInactive());
    return w;
  });
}

function makePopup() {
  pop = new BrowserWindow({
    width: 330, height: 610, show: false, frame: false, resizable: false, skipTaskbar: true,
    alwaysOnTop: true, hasShadow: true,
    ...(win ? { backgroundMaterial: 'acrylic' } : { transparent: true }),
    ...(mac ? { vibrancy: 'popover', visualEffectState: 'active' } : {}),
    webPreferences: { preload: path.join(__dirname, 'preload.js') }
  });
  pop.loadFile('menu.html');
  pop.setContentProtection(S.hide);
  pop.on('blur', () => pop.hide());
}

function togglePopup() {
  if (pop.isVisible()) return pop.hide();
  const b = tray.getBounds(), h = pop.getBounds().height;
  const d = screen.getDisplayNearestPoint({ x: b.x, y: b.y }).workArea;
  let x, y;
  if (b.width === 0) { x = d.x + d.width - 340; y = d.y + 8; }
  else {
    x = Math.min(Math.max(Math.round(b.x + b.width / 2 - 165), d.x + 8), d.x + d.width - 338);
    y = b.y > d.y + d.height / 2 ? b.y - h - 8 : b.y + b.height + 6;
  }
  pop.setPosition(x, y); pop.show(); pop.focus();
}

app.whenReady().then(() => {
  if (mac) app.dock.hide();
  const icon = mac ? nativeImage.createFromPath(A('snowTemplate.png'))
                   : nativeImage.createFromPath(A('icon.png')).resize({ width: 24, height: 24 });
  tray = new Tray(icon);
  tray.setToolTip('Snovia');
  tray.on('click', togglePopup);
  tray.on('right-click', () => tray.popUpContextMenu(Menu.buildFromTemplate([
    { label: 'Snovia', enabled: false }, { type: 'separator' }, { label: 'Chiqish', click: () => app.quit() }])));
  makeOverlays(); makePopup();
  screen.on('display-added', makeOverlays); screen.on('display-removed', makeOverlays);
  globalShortcut.register('CommandOrControl+Alt+S', () => all('throw'));
  setInterval(() => {
    if (!S.scatter) return;
    const p = screen.getCursorScreenPoint();
    ov.forEach(w => send(w, 'cursor', { x: p.x - w.__b.x, y: p.y - w.__b.y }));
  }, 33);
  setInterval(() => {
    const kb = app.getAppMetrics().reduce((s, m) => s + m.memory.workingSetSize, 0);
    send(pop, 'stats', Math.round(kb / 1024));
  }, 2000);
});

ipcMain.handle('get', () => S);
ipcMain.on('quit', () => app.quit());
ipcMain.on('set', (_, p) => {
  if (p.throw) return all('throw');
  if (p.mode) {
    const i = S.modes.indexOf(p.mode);
    if (i > -1) { if (S.modes.length > 1) S.modes.splice(i, 1); } else S.modes.push(p.mode);
    S.tint = S.modes[S.modes.length - 1];
  } else Object.assign(S, p);
  ov.forEach(w => !w.isDestroyed() && w.setContentProtection(S.hide));
  if (pop) pop.setContentProtection(S.hide);
  if (p.login !== undefined) app.setLoginItemSettings({ openAtLogin: S.login });
  all('state', S);
});
app.on('window-all-closed', e => e.preventDefault());
app.on('will-quit', () => globalShortcut.unregisterAll());
