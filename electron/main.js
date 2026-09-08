const { app, BrowserWindow, shell } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const isDev = !app.isPackaged;

let mainWindow;
let nextServer;

function startNextServer() {
  if (isDev) {
    // في وضع التطوير، نفترض أن الخادم يعمل بالفعل
    return 'http://localhost:3000';
  } else {
    // في وضع الإنتاج، شغل خادم Next.js standalone
    let serverPath;
    
    if (process.platform === 'win32') {
      serverPath = path.join(process.resourcesPath, 'app.asar', '.next', 'standalone', 'server.js');
    } else {
      serverPath = path.join(__dirname, '.next', 'standalone', 'server.js');
    }
    
    const env = { 
      ...process.env, 
      PORT: '3000', 
      HOSTNAME: 'localhost',
      NODE_ENV: 'production'
    };
    
    console.log('Starting Next.js server from:', serverPath);
    
    nextServer = spawn('node', [serverPath], {
      env,
      cwd: isDev ? process.cwd() : path.dirname(serverPath),
      stdio: 'inherit',
      shell: true
    });
    
    nextServer.on('error', (err) => {
      console.error('Failed to start Next.js server:', err);
    });
    
    nextServer.on('exit', (code) => {
      console.log('Next.js server exited with code:', code);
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
      webSecurity: false,
    },
    title: 'نظام الإدارة والمحاسبة',
    autoHideMenuBar: true,
    icon: path.join(__dirname, '../public/icon.png')
  });

  const startUrl = startNextServer();
  
  // فتح الروابط الخارجية في المتصفح
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
  
  // انتظر قليلاً قبل تحميل الصفحة للتأكد من أن الخادم جاهز
  setTimeout(() => {
    mainWindow.loadURL(startUrl).catch(err => {
      console.error('Failed to load URL:', err);
      if (isDev) {
        mainWindow.loadURL('http://localhost:3001');
      }
    });
  }, 3000);

  // في وضع التطوير، افتح أدوات المطور
  if (isDev) {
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
      console.log('Killing Next.js server...');
      nextServer.kill();
    }
  });
}