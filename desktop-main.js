/* يونس ALIOUA BTP — تطبيق الحاسوب (Windows). كيشغّل نفس index.html فنافذة خاصة.
   البيانات كتبقى فملف المستخدم (%APPDATA%\Yunus ALIOUA BTP) ولا كيمسحها المتصفح. */
const { app, BrowserWindow, protocol, net, session, shell, Menu } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

const APP_DIR = path.join(__dirname, 'app');
app.setAppUserModelId('ma.aliouabtp.yunus');

// أصل ثابت app://yunus => localStorage/IndexedDB كيبقاو فنفس المكان مهما تبدل مكان التثبيت أو النسخة
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }
]);

if (!app.requestSingleInstanceLock()) { app.quit(); }
let win = null;
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

function resolveAppFile(urlStr) {
  let p = decodeURIComponent(new URL(urlStr).pathname);
  if (p === '/' || p === '') p = '/index.html';
  const full = path.normalize(path.join(APP_DIR, p));
  return full.startsWith(APP_DIR + path.sep) || full === APP_DIR ? full : null;   // منع الخروج من مجلد التطبيق
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 420, minHeight: 600,
    title: 'يونس — ALIOUA BTP', backgroundColor: '#0F3D5C', autoHideMenuBar: true,
    icon: path.join(APP_DIR, 'icons', 'icon-512.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false }
  });
  win.setMenuBarVisibility(false);
  win.loadURL('app://yunus/index.html');
  // الروابط الخارجية كتتحل فالمتصفح، ماشي داخل التطبيق
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://yunus')) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); } });
  win.on('closed', () => { win = null; });
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  protocol.handle('app', (req) => {
    const full = resolveAppFile(req.url);
    if (!full) return new Response('Forbidden', { status: 403 });
    return net.fetch(pathToFileURL(full).toString());
  });
  // الميكروفون والكاميرا (المكالمة الصوتية، تصوير الوثائق) + الحافظة
  session.defaultSession.setPermissionRequestHandler((wc, permission, cb) => cb(['media', 'microphone', 'camera', 'clipboard-read', 'clipboard-sanitized-write', 'notifications', 'fullscreen'].includes(permission)));
  session.defaultSession.setPermissionCheckHandler((wc, permission) => ['media', 'microphone', 'camera', 'clipboard-read', 'clipboard-sanitized-write', 'notifications', 'fullscreen'].includes(permission));
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

module.exports = { resolveAppFile, APP_DIR };
