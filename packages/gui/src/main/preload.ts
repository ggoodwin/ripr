import { contextBridge, ipcRenderer } from 'electron';

/**
 * Expose safe IPC methods to renderer process
 */
contextBridge.exposeInMainWorld('ripr', {
  // Download methods
  download: {
    add: (options: any) => ipcRenderer.invoke('download:add', options),
    cancel: (id: string) => ipcRenderer.invoke('download:cancel', id),
    getAll: () => ipcRenderer.invoke('download:getAll'),
    getStats: () => ipcRenderer.invoke('download:getStats'),
    clearCompleted: () => ipcRenderer.invoke('download:clearCompleted'),
  },

  // Media extraction methods
  media: {
    extract: (options: any) => ipcRenderer.invoke('media:extract', options),
  },

  // Event listeners
  on: (channel: string, callback: (...args: any[]) => void) => {
    const validChannels = [
      'download:added',
      'download:started',
      'download:progress',
      'download:completed',
      'download:failed',
      'download:cancelled',
    ];

    if (validChannels.includes(channel)) {
      const subscription = (_event: any, ...args: any[]) => callback(...args);
      ipcRenderer.on(channel, subscription);

      return () => {
        ipcRenderer.removeListener(channel, subscription);
      };
    }
  },
});
