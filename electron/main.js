const { app, BrowserWindow } = require('electron');
const path = require('path');
const { spawn } = require('child_process');

let mainWindow;
let nextServer;

function startNextServer() {
  const isDev = !app.isPackaged;
  
  if (isDev) {
    // في وضع التطوير، نفترض أن الخادم يعمل بالفعل
    return 'http://localhost:3000';
  } else {
    // في وضع الإنتاج، شغل خادم Next.js
    const serverPath = path.join(__dirname, '../.next/standalone/server.js');
    const env = { ...process.env, PORT: '3000', HOSTNAME: 'localhost' };
    
    nextServer = spawn('node', [serverPath], {
      env,
      cwd: path.join(__dirname, '..'),
      stdio: 'inherit'
    });
    
    return 'http://localhost:3000';
  }
}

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
    // icon: path.join(__dirname, '../public/icon.png'),
    title: 'نظام الإدارة والمحاسبة',
    autoHideMenuBar: true
  });

  const startUrl = startNextServer();
  
  // انتظر قليلاً قبل تحميل الصفحة للتأكد من أن الخادم جاهز
  setTimeout(() => {
    mainWindow.loadURL(startUrl);
  }, 2000);

  // في وضع التطوير، افتح أدوات المطور
  if (!app.isPackaged) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

if (typeof app !== 'undefined') {
  app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
      if (mainWindow === null) {
        createWindow();
      }
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });

  app.on('before-quit', () => {
    if (nextServer) {
      nextServer.kill();
    }
  });
}