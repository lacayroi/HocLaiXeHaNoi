const { app, BrowserWindow, ipcMain, protocol, net, Menu } = require('electron'); const path = require('path'); const { pathToFileURL } = require('url');
const root = path.join(__dirname, '..', 'dist');
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
app.commandLine.appendSwitch('ignore-gpu-blocklist'); app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required'); app.commandLine.appendSwitch('force_high_performance_gpu');
if (!app.requestSingleInstanceLock()) app.quit(); else app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
app.whenReady().then(() => {
  if (!app.hasSingleInstanceLock()) return;
  protocol.handle('app', (req) => { const f = path.normalize(path.join(root, decodeURIComponent(new URL(req.url).pathname))); if (f !== root && !f.startsWith(root + path.sep)) return new Response('', { status: 403 }); return net.fetch(pathToFileURL(f).toString()); });
  Menu.setApplicationMenu(null); const w = new BrowserWindow({ width: 1440, height: 860, minWidth: 960, minHeight: 600, backgroundColor: '#12181b', title: 'Học Lái Xe Hà Nội', autoHideMenuBar: true, icon: path.join(root, 'icon.png'), webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: true } });
  w.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); w.webContents.on('will-navigate', (e) => { if (!e.url.startsWith('app://game/')) e.preventDefault(); /* vẫn cho tự nạp lại khi card đồ hoạ khởi động lại */ }); w.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F11') w.setFullScreen(!w.isFullScreen()); if (i.type === 'keyDown' && i.key === 'F12' && !app.isPackaged) w.webContents.toggleDevTools(); }); { let n = 0; w.webContents.on('render-process-gone', (e, d) => { if (d.reason !== 'clean-exit' && n++ < 3) w.reload(); }); } ipcMain.on('quit', () => app.quit()); w.maximize(); w.loadURL('app://game/index.html');
});
app.on('window-all-closed', () => app.quit());
