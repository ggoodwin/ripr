import { app, BrowserWindow, ipcMain } from 'electron';
import * as path from 'path';
import { DownloadQueue, MediaParser } from '@ripr/core';

let mainWindow: BrowserWindow | null = null;
const downloadQueue = new DownloadQueue(3);

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  // In development, load from Vite dev server
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    // In production, load the built HTML file
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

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

// IPC Handlers

/**
 * Add a download to the queue
 */
ipcMain.handle('download:add', async (event, options) => {
  try {
    const id = await downloadQueue.add(options);
    return { success: true, id };
  } catch (error) {
    return { success: false, error: (error as Error).message };
  }
});

/**
 * Cancel a download
 */
ipcMain.handle('download:cancel', async (event, id: string) => {
  try {
    downloadQueue.cancel(id);
    return { success: true };
  } catch (error) {
    return { success: false, error: (error as Error).message };
  }
});

/**
 * Get all downloads
 */
ipcMain.handle('download:getAll', async () => {
  return downloadQueue.getAllDownloads();
});

/**
 * Get queue statistics
 */
ipcMain.handle('download:getStats', async () => {
  return downloadQueue.getStats();
});

/**
 * Clear completed downloads
 */
ipcMain.handle('download:clearCompleted', async () => {
  downloadQueue.clearCompleted();
  return { success: true };
});

/**
 * Extract media from URL
 */
ipcMain.handle('media:extract', async (event, options) => {
  try {
    const parser = new MediaParser();
    const mediaItems = await parser.parse(options);
    return { success: true, mediaItems };
  } catch (error) {
    return { success: false, error: (error as Error).message };
  }
});

// Forward download events to renderer
downloadQueue.on('added', (item) => {
  mainWindow?.webContents.send('download:added', item);
});

downloadQueue.on('started', (item) => {
  mainWindow?.webContents.send('download:started', item);
});

downloadQueue.on('progress', (item) => {
  mainWindow?.webContents.send('download:progress', item);
});

downloadQueue.on('completed', (item) => {
  mainWindow?.webContents.send('download:completed', item);
});

downloadQueue.on('failed', (item) => {
  mainWindow?.webContents.send('download:failed', item);
});

downloadQueue.on('cancelled', (item) => {
  mainWindow?.webContents.send('download:cancelled', item);
});
