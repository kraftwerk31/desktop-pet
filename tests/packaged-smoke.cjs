// Exercise shipped ASAR + external helpers using the matching Electron runtime.
const {app,BrowserWindow} = require('electron');
const path = require('node:path');const fs = require('node:fs');const assert = require('node:assert/strict');
const output=path.resolve('out/verification');fs.mkdirSync(output,{recursive:true});
Object.defineProperty(app,'isPackaged',{value:true});
Object.defineProperty(process,'resourcesPath',{value:path.resolve('dist/win-unpacked/resources')});
app.on('browser-window-created',(_event,win)=>win.hide());
require(path.join(process.resourcesPath,'app.asar/main.js'));
app.setPath('userData',path.join(output,'packaged-profile'));
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
app.whenReady().then(async()=>{
  try {
    const win=BrowserWindow.getAllWindows()[0];const errors=[];
    win.webContents.on('console-message',details=>{if(details.level==='error')errors.push(details.message);});
    let ready=false;
    for(let i=0;i<80;i++){await wait(100);ready=await win.webContents.executeJavaScript('!!window.petMusic');if(ready)break;}
    assert.ok(ready,'packaged renderer initializes');await wait(2500);
    const status=await win.webContents.executeJavaScript('window.petAPI.getMusicStatus()');
    assert.equal(status.enabled,true);assert.ok(status.audioReady,'packaged native helper connects to NetEase');
    await win.webContents.executeJavaScript('window.petAPI.configureMusic(false)');
    const disabled=await win.webContents.executeJavaScript('window.petAPI.getMusicStatus()');
    assert.equal(disabled.enabled,false);assert.equal(disabled.playing,false);
    assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(output,'packaged-smoke.json'),JSON.stringify({ok:true,status,disabled},null,2));
    console.log('Packaged renderer, IPC and native helpers passed.');app.quit();
  } catch(error){console.error(error);app.exit(1);}
});
setTimeout(()=>{console.error('Packaged smoke timeout');app.exit(1);},18000).unref();
