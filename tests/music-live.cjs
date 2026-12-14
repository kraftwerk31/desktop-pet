// Runs the actual bridge against the installed NetEase client without controlling playback.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {MusicBridge} = require('../music-bridge');
const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));
(async()=>{
  const bridge = new MusicBridge({nativeDir:path.resolve('native'),onStatus:()=>{}});
  try {
    bridge.configure(true); await wait(3500);
    const first = bridge.snapshot();
    assert.equal(bridge.workers.size,2,'both workers running');
    assert.ok(first.audioReady,'NetEase process audio connected');
    bridge.configure(false);await wait(200);
    assert.equal(bridge.workers.size,0,'disable cleans workers');
    assert.equal(bridge.snapshot().playing,false);
    bridge.configure(true);await wait(1500);
    assert.equal(bridge.workers.size,2,'restart has exactly two workers');
    assert.ok(bridge.snapshot().audioReady,'reconnect succeeds');
    const result={ok:true,first,reconnected:bridge.snapshot(),media:bridge.state.media.status};
    fs.mkdirSync('out/verification',{recursive:true});fs.writeFileSync('out/verification/music-live.json',JSON.stringify(result,null,2));console.log(result);
  } finally {bridge.stop();}
})().catch(error=>{console.error(error);process.exitCode=1;});
