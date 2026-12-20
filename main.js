const { app, BrowserWindow, Tray, Menu, ipcMain, screen, nativeImage, powerMonitor } = require('electron');
const path = require('path');
const fs = require('fs');
const { MusicBridge } = require('./music-bridge');
app.setPath('userData', path.join(app.getPath('appData'), 'desktop-pet-music'));
let musicEnabled = true;
const music = new MusicBridge({ nativeDir: path.join(app.isPackaged ? process.resourcesPath : __dirname, 'native'), onStatus: status => {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('music-status', status);
}});
let selectedDisplay = null;
let preferencesLoaded = false;
function savePreferences() {
  fs.writeFileSync(path.join(app.getPath('userData'), 'preferences.json'), JSON.stringify({ mode: currentMode, displayId: selectedDisplay, musicEnabled }));
}
function loginItemQuery() {
  return process.platform === 'darwin' ? {} : { path: process.execPath };
}
function displayState() {
  return { mode: currentMode, displayId: selectedDisplay, autoStart: app.getLoginItemSettings(loginItemQuery()).openAtLogin, displays: screen.getAllDisplays().map((d, i) => ({ id: d.id, label: d.label || ('显示器 ' + (i + 1)) })) };
}
function selectedWorkArea() {
  const display = screen.getAllDisplays().find(d => d.id === selectedDisplay) || screen.getPrimaryDisplay();
  selectedDisplay = display.id;
  return display.workArea;
}
function placeOnDisplay() {
  const area = selectedWorkArea();
  if (mainWindow) mainWindow.setBounds(area);
}




let mainWindow = null;
let tray = null;
const pollWindowsCursor = process.platform === 'win32';
let isPaused = false;
let currentMode = 'companion';
let currentLanguage = 'zh-CN';
const NATURAL_BREAK_IDLE_SECONDS = 180;
let idlePollTimer = null;
let wasIdleAway = false;
let peakIdleSeconds = 0;

function checkSystemIdle() {
  if (typeof powerMonitor.getSystemIdleTime !== 'function') return;
  const idleSeconds = powerMonitor.getSystemIdleTime();
  if (idleSeconds >= NATURAL_BREAK_IDLE_SECONDS) {
    wasIdleAway = true;
    peakIdleSeconds = Math.max(peakIdleSeconds, idleSeconds);
  } else if (wasIdleAway && idleSeconds < 60) {
    const awaySeconds = peakIdleSeconds;
    wasIdleAway = false;
    peakIdleSeconds = 0;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('user-returned-from-idle', { idleSeconds: awaySeconds });
    }
  }
}

const TRAY_I18N = {
  'zh-CN': {
    title: '🐾 有猫管着 · CatOnWatch',
    pause: '⏸ 暂停',
    resume: '▶ 恢复',
    companion: '🐾 陪伴模式',
    reminder: '🔔 提醒模式',
    settings: '⚙ 设置...',
    stats: '📊 打卡',
    laser: '🪶 逗猫棒',
    quit: '👋 再见~',
    tooltip: '有猫管着 · 陪你听歌、管你喝水的桌面小猫',
  },
  en: {
    title: '🐾 CatOnWatch',
    pause: '⏸ Pause',
    resume: '▶ Resume',
    companion: '🐾 Companion mode',
    reminder: '🔔 Reminder mode',
    settings: '⚙ Settings...',
    stats: '📊 Check-in',
    laser: '🪶 Feather wand',
    quit: '👋 Bye~',
    tooltip: 'CatOnWatch - Your music-grooving desktop cat',
  },
  ja: {
    title: '🐾 CatOnWatch · 猫が見守り中',
    pause: '⏸ 一時停止',
    resume: '▶ 再開',
    companion: '🐾 相棒モード',
    reminder: '🔔 通知モード',
    settings: '⚙ 設定...',
    stats: '📊 記録',
    laser: '🪶 猫じゃらし',
    quit: '👋 またね~',
    tooltip: 'CatOnWatch - 音楽と一緒にくつろぐデスクトップ猫',
  },
  es: {
    title: '🐾 CatOnWatch',
    pause: '⏸ Pausar',
    resume: '▶ Reanudar',
    companion: '🐾 Modo compañía',
    reminder: '🔔 Modo recordatorio',
    settings: '⚙ Ajustes...',
    stats: '📊 Registro',
    laser: '🪶 Varita para gato',
    quit: '👋 Adiós~',
    tooltip: 'CatOnWatch - Tu gato de escritorio con música',
  },
};

function trayText() {
  return TRAY_I18N[currentLanguage] || TRAY_I18N['zh-CN'];
}

// Resolve packaged or local icon path safely (works both in Electron runtime and unit test mocks)
function resolveIconPath(fileName) {
  const candidates = [
    path.join(__dirname, 'src', 'assets', 'icons', fileName),
    path.join(__dirname, 'build', fileName),
  ];
  if (typeof fs.existsSync === 'function') {
    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  return null;
}

function createTrayIcon() {
  const candidates = process.platform === 'darwin'
    ? ['tray-mac.png', 'tray-icon.png']
    : process.platform === 'win32'
      ? ['tray.ico', 'tray-icon.png']
      : ['tray-icon.png'];
  for (const name of candidates) {
    const trayPath = resolveIconPath(name);
    if (!trayPath) continue;
    // Loading by path keeps the ICO sizes on Windows and the @2x PNG on macOS.
    const icon = nativeImage.createFromPath(trayPath);
    if (!icon.isEmpty()) return icon;
  }
  throw new Error('No valid tray icon in the application assets');
}

function trackWindowsCursor(win) {
  let wasInside = false;
  const timer = setInterval(() => {
    if (!win.isVisible()) return;
    const cursor = screen.getCursorScreenPoint();
    const bounds = win.getContentBounds();
    // Both APIs return DIP coordinates on Windows, even on a scaled secondary display.
    const x = cursor.x - bounds.x;
    const y = cursor.y - bounds.y;
    const inside = x >= 0 && y >= 0 && x < bounds.width && y < bounds.height;
    if (inside) {
      const zoom = win.webContents.getZoomFactor();
      win.webContents.send('pet-cursor', { x: x / zoom, y: y / zoom });
    } else if (wasInside) {
      win.webContents.send('pet-cursor', null);
    }
    wasInside = inside;
  }, 16);
  win.once('closed', () => clearInterval(timer));
}

function createPetWindow() {
  const area = selectedWorkArea();
  const windowIcon = resolveIconPath('app-icon.png') || resolveIconPath('icon.ico');
  mainWindow = new BrowserWindow({
    ...area,
    ...(windowIcon ? { icon: windowIcon } : {}),
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    focusable: false,
    skipTaskbar: true,
    resizable: false,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.setIgnoreMouseEvents(true, { forward: true });
  if (pollWindowsCursor) trackWindowsCursor(mainWindow);
  if (process.platform === 'darwin') {
    mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    if (typeof mainWindow.setAlwaysOnTop === 'function') mainWindow.setAlwaysOnTop(true, 'floating');
  } else {
    mainWindow.setVisibleOnAllWorkspaces(true);
  }
  mainWindow.on('closed', () => { mainWindow = null; });
  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));
}

function buildTrayMenu() {
  const t = trayText();
  return Menu.buildFromTemplate([
    { label: t.title, enabled: false },
    { type: 'separator' },
    {
      label: isPaused ? t.resume : t.pause,
      click: () => {
        isPaused = !isPaused;
        if (mainWindow) mainWindow.webContents.send('toggle-pause', isPaused);
        updateTray();
      },
    },
    { type: 'separator' },
    {
      label: t.companion,
      type: 'radio',
      checked: currentMode === 'companion',
      click: () => { setMode('companion'); },
    },
    {
      label: t.reminder,
      type: 'radio',
      checked: currentMode === 'reminder',
      click: () => { setMode('reminder'); },
    },
    { type: 'separator' },
    {
      label: t.settings,
      click: () => { openSettings(); },
    },
    {
      label: t.stats,
      click: () => {
        if (mainWindow) mainWindow.webContents.send('show-stats');
      },
    },
    {
      label: t.laser,
      click: () => {
        if (mainWindow) mainWindow.webContents.send('start-laser-toy');
      },
    },
    { type: 'separator' },
    {
      label: t.quit,
      click: () => { app.quit(); },
    },
  ]);
}

function updateTray() {
  if (tray) {
    tray.setToolTip(trayText().tooltip);
    tray.setContextMenu(buildTrayMenu());
  }
}

function setMode(mode) {
  if (!['companion', 'reminder'].includes(mode)) return;
  currentMode = mode;
  if (mainWindow) mainWindow.webContents.send('switch-mode', mode);
  savePreferences();
  updateTray();
}

function openSettings() {
  if (mainWindow) {
    mainWindow.webContents.send('open-settings');
  }
}

// --- IPC ---
const { pathToFileURL } = require('url');
const PERSONALITY_IDS = ['clingy', 'tsundere', 'energetic', 'dramatic'];
const PERSONALITY_STATE_MAP = {
  idle: 'idle',
  walk: 'walk',
  sit: 'sit',
  sit2: 'sit2',
  sleep: 'sleep',
  happy: 'happy',
  annoyed: 'annoyed',
  surprised: 'surprised',
  drag: 'drag',
  dance: 'dance',
  dancing: 'dance',
  remind: 'reminding',
  reminding: 'reminding',
  'remind-water': 'remindingWater',
  'remind-break': 'remindingBreak',
};

function scanPersonalitySprites() {
  const result = { clingy: {}, tsundere: {}, energetic: {}, dramatic: {} };
  const roots = [
    path.join(__dirname, 'src', 'assets', 'pet', 'personalities'),
    path.join(app.getPath('userData'), 'personalities'),
  ];
  if (process.env.PORTABLE_EXECUTABLE_DIR) {
    roots.push(path.join(process.env.PORTABLE_EXECUTABLE_DIR, 'personalities'));
  }
  const exts = ['.gif', '.webp', '.png'];
  for (const root of roots) {
    for (const pid of PERSONALITY_IDS) {
      const dir = path.join(root, pid);
      let entries;
      try { entries = fs.readdirSync(dir); } catch { continue; }
      for (const file of entries) {
        const lower = file.toLowerCase();
        const ext = exts.find(e => lower.endsWith(e));
        if (!ext) continue;
        const base = lower.slice(0, -ext.length);
        const state = PERSONALITY_STATE_MAP[base];
        if (!state) continue;
        result[pid][state] = pathToFileURL(path.join(dir, file)).href;
      }
    }
  }
  return result;
}

ipcMain.handle('get-personality-sprites', () => scanPersonalitySprites());
ipcMain.handle('music-status', () => music.snapshot());
ipcMain.handle('music-configure', (_event, enabled) => {
  if (typeof enabled !== 'boolean') return music.snapshot();
  musicEnabled = enabled; savePreferences(); return music.configure(enabled);
});
ipcMain.handle('initialize-settings', (_event, legacy) => {
  if (!preferencesLoaded) {
    if (legacy && ['companion', 'reminder'].includes(legacy.mode)) currentMode = legacy.mode;
    preferencesLoaded = true;
  }
  placeOnDisplay();
  savePreferences();
  updateTray();
  return displayState();
});
ipcMain.handle('set-mode', (_event, mode) => { setMode(mode); return currentMode; });
ipcMain.handle('select-display', (_event, id) => {
  if (screen.getAllDisplays().some(d => d.id === id)) selectedDisplay = id;
  placeOnDisplay(); savePreferences(); return displayState();
});
ipcMain.handle('auto-start', (_event, enabled) => {
  if (typeof enabled === 'boolean') app.setLoginItemSettings({ openAtLogin: enabled, ...loginItemQuery() });
  return app.getLoginItemSettings(loginItemQuery()).openAtLogin;
});




ipcMain.on('set-ignore-mouse-events', (event, ignore) => {
  if (event.sender === mainWindow?.webContents && typeof ignore === 'boolean') {
    mainWindow.setIgnoreMouseEvents(ignore, { forward: true });
  }
});

ipcMain.on('set-focusable', (event, focusable) => {
  if (event.sender === mainWindow?.webContents && typeof focusable === 'boolean') {
    mainWindow.setFocusable(focusable);
    if (focusable) mainWindow.focus();
  }
});

ipcMain.on('set-auto-start', (_event, enabled) => {
  app.setLoginItemSettings({
    openAtLogin: !!enabled,
    ...loginItemQuery(),
  });
});

ipcMain.handle('get-auto-start', () => {
  return app.getLoginItemSettings(loginItemQuery()).openAtLogin;
});

ipcMain.on('set-language', (_event, language) => {
  if (TRAY_I18N[language]) {
    currentLanguage = language;
    updateTray();
  }
});

ipcMain.on('quit-app', () => {
  app.quit();
});

// --- App Lifecycle ---

app.whenReady().then(() => {
  if (process.platform === 'darwin' && app.dock && typeof app.dock.hide === 'function') {
    app.dock.hide();
  }
  try {
    const rawPrefs = fs.readFileSync(path.join(app.getPath('userData'), 'preferences.json'), 'utf8').replace(/^\uFEFF/, '');
    const saved = JSON.parse(rawPrefs);
    if (['companion', 'reminder'].includes(saved.mode)) { currentMode = saved.mode; preferencesLoaded = true; }
    selectedDisplay = saved.displayId;
    musicEnabled = saved.musicEnabled !== false;
  } catch { /* First launch or invalid preferences: safe defaults. */ }
  try {
    tray = new Tray(createTrayIcon());
    updateTray();
    tray.on('double-click', () => {
      isPaused = !isPaused;
      if (mainWindow) mainWindow.webContents.send('toggle-pause', isPaused);
      updateTray();
    });
  } catch (error) {
    console.error('Could not create the system tray icon:', error);
  }

  createPetWindow();
  music.configure(musicEnabled);
  for (const event of ['display-added', 'display-removed', 'display-metrics-changed']) {
    screen.on(event, () => {
      placeOnDisplay(); savePreferences();
      if (mainWindow) mainWindow.webContents.send('displays-changed', displayState());
    });
  }
  powerMonitor.on('suspend', () => { wasIdleAway = false; peakIdleSeconds = 0; music.stop(); mainWindow?.webContents.send('system-suspend'); });
  powerMonitor.on('resume', () => { wasIdleAway = false; peakIdleSeconds = 0; music.configure(musicEnabled); mainWindow?.webContents.send('system-resume'); });
  if (typeof powerMonitor.getSystemIdleTime === 'function') {
    idlePollTimer = setInterval(checkSystemIdle, 30000);
  }
});

app.on('window-all-closed', () => {
  // Don't quit - keep running in tray
});

app.on('before-quit', () => {
  if (idlePollTimer) { clearInterval(idlePollTimer); idlePollTimer = null; }
  music.stop();
});

// Prevent multiple instances
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      mainWindow.show();
    }
  });
}
