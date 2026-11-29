const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('node:path');

// Allow autoplay of local BGM and offline character voice without click lockouts inside standalone desktop window
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

function createMainWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 760,
    minWidth: 960,
    minHeight: 620,
    title: 'AI 中转站公寓：破壁物语',
    backgroundColor: '#020617',
    autoHideMenuBar: true,
    icon: path.join(__dirname, '../build/icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  Menu.setApplicationMenu(null);

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    win.loadURL(devUrl);
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  if (process.argv.includes('--smoke-test')) {
    win.webContents.once('did-finish-load', async () => {
      try {
        await new Promise((r) => setTimeout(r, 800));
        const info = await win.webContents.executeJavaScript(`(() => {
          const title = document.title;
          const imgs = [...document.querySelectorAll('img')];
          const unloadedImgs = imgs.filter(i => !i.complete || i.naturalWidth === 0).map(i => i.src);
          return { title, imgCount: imgs.length, unloadedImgs };
        })()`);
        console.log('ELECTRON_SMOKE:', JSON.stringify(info));
        app.exit(info.unloadedImgs.length === 0 ? 0 : 1);
      } catch (err) {
        console.error('ELECTRON_SMOKE_ERR:', err);
        app.exit(1);
      }
    });
  }
}

app.setAppUserModelId('com.dongbing.ai-relay-apartment');

app.whenReady().then(() => {
  createMainWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
