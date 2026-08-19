const { app, BrowserWindow } = require('electron');
const path = require('path');

let mainWindow;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        },
        title: "Ndovu POS System",
        backgroundColor: '#121212',
        icon: path.join(__dirname, 'icon.png')
    });

    const startUrl = process.env.ELECTRON_START_URL || `file://${path.join(__dirname, '../client/dist/index.html')}`;

    mainWindow.loadURL(startUrl);

    mainWindow.on('closed', function () {
        mainWindow = null;
    });
}

function startServer() {
    // Set writable database path for production
    const userDataPath = app.getPath('userData');
    const dbPath = path.join(userDataPath, 'ndovu.db');
    process.env.DB_PATH = dbPath;
    console.log("Database Path set to environment:", dbPath);

    // Dynamic require so it picks up the environment variable during its own initialization
    try {
        const server = require('../server/server.js');
        server.startServer(5000);
        console.log("Server started in-process on port 5000");
    } catch (err) {
        console.error("Failed to start server:", err);
    }
}

app.on('ready', () => {
    startServer();
    setTimeout(createWindow, 1000);
});

app.on('window-all-closed', function () {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('activate', function () {
    if (mainWindow === null) {
        createWindow();
    }
});
