const { app, BrowserWindow } = require('electron');
const path = require('path');

// تحديد وضع التطوير
const isDev = process.env.NODE_ENV === 'development' || (app && !app.isPackaged);

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: true,
    },
    icon: path.join(__dirname, '../public/icon.png'),
    title: 'نظام الإدارة والمحاسبة'
  });

  // في وضع التطوير، اتصل بخادم Next.js
  // في وضع الإنتاج، حمل ملفات Next.js المبنية
  const startUrl = isDev 
    ? 'http://localhost:3000' 
    : `file://${path.join(__dirname, '../out/index.html')}`;

  mainWindow.loadURL(startUrl);

  // في وضع التطوير، افتح أدوات المطور
  if (isDev) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('ready', createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});