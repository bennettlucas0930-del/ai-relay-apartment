const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('electronRuntime', {
  isDesktop: true,
  platform: process.platform,
});
