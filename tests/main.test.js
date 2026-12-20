const test=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');const {EventEmitter}=require('node:events');
async function main({ invalidIco = false } = {}){
 const app=new EventEmitter();Object.assign(app,{setPath(){},whenReady:()=>Promise.resolve(),getPath:()=>'/test',getLoginItemSettings:()=>({openAtLogin:false}),setLoginItemSettings(){},requestSingleInstanceLock:()=>true,quit(){}});
 const ipcMain=new EventEmitter();ipcMain.handlers={};ipcMain.handle=(key,fn)=>ipcMain.handlers[key]=fn;
 const screen=new EventEmitter();let displays=[{id:1,label:'Primary',workArea:{x:0,y:0,width:1200,height:760}},{id:2,label:'Secondary',scaleFactor:1.25,workArea:{x:-900,y:200,width:900,height:600}}];screen.getAllDisplays=()=>displays;screen.getPrimaryDisplay=()=>displays[0];
 let cursor;
 screen.getCursorScreenPoint = () => cursor;
 let window, menu, trayIcon, pollCursor;
 const sent = [];
 class Window extends EventEmitter {
   constructor(options) {
     super();
     this.options = options;
     this.bounds = options;
     this.webContents = { send: (...args) => sent.push(args), getZoomFactor: () => 1 };
     window = this;
   }
   isVisible() { return true; }
   isDestroyed() { return false; }
   loadFile() {}
   setIgnoreMouseEvents(ignore) { this.ignoresMouse = ignore; }
   setVisibleOnAllWorkspaces() {}
   setBounds(bounds) { this.bounds = bounds; }
   getContentBounds() { return this.bounds; }
   show() {}
 }
 class Tray extends EventEmitter {
   constructor(icon) { super(); trayIcon = icon; }
   setToolTip() {}
   setContextMenu(value) { menu = value; }
 }
 const electron={app,ipcMain,screen,BrowserWindow:Window,Tray,Menu:{buildFromTemplate:x=>x},nativeImage:{
   createFromPath: source => ({ source, isEmpty: () => invalidIco && source.endsWith('tray.ico') }),
 },powerMonitor:new EventEmitter()};
 vm.runInNewContext(fs.readFileSync('main.js','utf8'),{
   Buffer, process: { ...process, platform: 'win32' }, __dirname: process.cwd(),
   setInterval: callback => { pollCursor = callback; return 1; },
   clearInterval: () => { pollCursor = null; },
   require: name => name==='./music-bridge'?{MusicBridge:class{configure(){}snapshot(){return {enabled:true};}stop(){}}}:name==='electron'?electron:name==='fs'?{existsSync:fs.existsSync,readFileSync(){throw Error('no preferences');},writeFileSync(){}}:require(name),
 });
 await Promise.resolve();
 return {
   ipc: ipcMain.handlers, ipcEvents: ipcMain, sent, getWindow: () => window, getMenu: () => menu, trayIcon, screen,
   poll(point) { cursor = point; pollCursor(); },
   removeSecondary() { displays=displays.slice(0,1); screen.emit('display-removed'); },
 };
}
test('legacy mode initializes the tray and IPC mode changes agree',async()=>{const h=await main();assert.equal(h.ipc['initialize-settings'](null,{mode:'reminder'}).mode,'reminder');assert.ok(h.getMenu().find(item=>item.checked&&item.label.includes('提醒')));assert.equal(h.ipc['set-mode'](null,'companion'),'companion');assert.ok(h.sent.some(([channel,value])=>channel==='switch-mode'&&value==='companion'));});
test('selected screen uses work area and unplug returns to primary',async()=>{const h=await main();h.ipc['select-display'](null,2);assert.equal(h.getWindow().bounds.x,-900);h.removeSecondary();assert.equal(h.getWindow().bounds.x,0);assert.equal(h.getWindow().bounds.height,760);assert.ok(h.sent.some(([channel])=>channel==='displays-changed'));});
test('invalid mode does not replace current mode',async()=>{const h=await main();assert.equal(h.ipc['set-mode'](null,'invalid'),'companion');});
test('Windows tray prefers the ICO and falls back to a decoded PNG', async () => {
  assert.match((await main()).trayIcon.source, /tray\.ico$/);
  assert.match((await main({ invalidIco: true })).trayIcon.source, /tray-icon\.png$/);
});
test('Windows cursor hit testing uses the selected display DIP origin and clears when leaving', async () => {
  const h = await main();
  const win = h.getWindow();
  assert.equal(win.ignoresMouse, true);
  h.ipc['select-display'](null, 2);
  h.poll({ x: -700, y: 350 });
  const [channel, point] = h.sent.at(-1);
  assert.equal(channel, 'pet-cursor');
  assert.equal(point.x, 200);
  assert.equal(point.y, 150);
  h.ipcEvents.emit('set-ignore-mouse-events', { sender: win.webContents }, false);
  assert.equal(win.ignoresMouse, false);
  h.poll({ x: 250, y: 350 });
  assert.deepEqual(h.sent.at(-1), ['pet-cursor', null]);
});
