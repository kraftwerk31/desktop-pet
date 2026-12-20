const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('petAPI', {
  getMusicStatus: () => ipcRenderer.invoke('music-status'),
  getPersonalitySprites: () => ipcRenderer.invoke('get-personality-sprites'),
  configureMusic: enabled => ipcRenderer.invoke('music-configure', enabled),
  onMusicStatus: callback => {
    const listener = (_event, data) => callback(data);
    ipcRenderer.on('music-status', listener);
    return () => ipcRenderer.removeListener('music-status', listener);
  },
  initializeSettings: (legacy) => ipcRenderer.invoke('initialize-settings', legacy),
  setMode: (mode) => ipcRenderer.invoke('set-mode', mode),
  selectDisplay: (id) => ipcRenderer.invoke('select-display', id),
  autoStart: (enabled) => ipcRenderer.invoke('auto-start', enabled),
  onDisplaysChanged: (callback) => ipcRenderer.on('displays-changed', (_event, data) => callback(data)),
  onSuspend: (callback) => ipcRenderer.on('system-suspend', () => callback()),
  onResume: (callback) => ipcRenderer.on('system-resume', () => callback()),
  onUserReturnedFromIdle: (callback) => ipcRenderer.on('user-returned-from-idle', (_event, data) => callback(data)),
  onStartLaserToy: (callback) => ipcRenderer.on('start-laser-toy', () => callback()),
  ...(process.platform === 'win32' && {
    onCursorPosition: (callback) => ipcRenderer.on('pet-cursor', (_event, point) => callback(point)),
  }),
  // Renderer → Main
  setIgnoreMouseEvents: (ignore) => ipcRenderer.send('set-ignore-mouse-events', ignore),
  setFocusable: (focusable) => ipcRenderer.send('set-focusable', focusable),

  // Main → Renderer
  onTogglePause: (callback) => {
    ipcRenderer.on('toggle-pause', (event, paused) => callback(paused));
  },
  onSwitchMode: (callback) => {
    ipcRenderer.on('switch-mode', (event, mode) => callback(mode));
  },
  onDismissReminder: (callback) => {
    ipcRenderer.on('dismiss-reminder', () => callback());
  },
  onUpdateSettings: (callback) => {
    ipcRenderer.on('update-settings', (event, settings) => callback(settings));
  },

  // Main → Renderer: open settings panel
  onOpenSettings: (callback) => {
    ipcRenderer.on('open-settings', () => callback());
  },

  // Main → Renderer: show stats bubble
  onShowStats: (callback) => {
    ipcRenderer.on('show-stats', () => callback());
  },

  // Quit app
  quitApp: () => ipcRenderer.send('quit-app'),

  // Auto-start
  setAutoStart: (enabled) => ipcRenderer.send('set-auto-start', enabled),
  getAutoStart: () => ipcRenderer.invoke('get-auto-start'),

  // Language
  setLanguage: (language) => ipcRenderer.send('set-language', language),
});
