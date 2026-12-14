// Audible synthetic tone verifies process isolation, pulse response and silence.
const fs = require('node:fs');
const path = require('node:path');
const {spawn, execFileSync} = require('node:child_process');
const assert = require('node:assert/strict');
const output = path.resolve('out/verification/native');fs.mkdirSync(output,{recursive:true});
const wave = Buffer.alloc(44+44100*2*3);
wave.write('RIFF');wave.writeUInt32LE(wave.length-8,4);wave.write('WAVEfmt ',8);wave.writeUInt32LE(16,16);wave.writeUInt16LE(1,20);wave.writeUInt16LE(1,22);wave.writeUInt32LE(44100,24);wave.writeUInt32LE(88200,28);wave.writeUInt16LE(2,32);wave.writeUInt16LE(16,34);wave.write('data',36);wave.writeUInt32LE(wave.length-44,40);
for(let i=0;i<44100*3;i++){const t=i/44100,local=t%0.7;const gain=local<0.25?Math.sin(Math.PI*local/0.25):0;wave.writeInt16LE(Math.round(Math.sin(2*Math.PI*100*t)*1400*gain),44+i*2);}
fs.writeFileSync(path.join(output,'pulse.wav'),wave);
fs.writeFileSync(path.join(output,'Tone.cs'),'using System;using System.Threading;using System.Media;class Tone{static void Main(string[] a){Thread.Sleep(1500);if(a[0]!="silent")new SoundPlayer(a[0]).PlaySync();Thread.Sleep(1500);}}');
execFileSync(path.join(process.env.SystemRoot,'Microsoft.NET/Framework64/v4.0.30319/csc.exe'),['/nologo','/out:Tone.exe','Tone.cs'],{cwd:output,windowsHide:true});
const children=[];
function run(file,args){const p=spawn(file,args,{windowsHide:true,stdio:['pipe','pipe','pipe']});children.push(p);return p;}
const tone=run(path.join(output,'Tone.exe'),[path.join(output,'pulse.wav')]);
const silent=run(path.join(output,'Tone.exe'),['silent']);
function capture(pid){const p=run(path.resolve('native/AudioBridge.exe'),['--test-pid',String(pid)]);const rows=[];let buffer='';p.stdout.on('data',data=>{buffer+=data;let i;while((i=buffer.indexOf('\n'))>=0){try{rows.push(JSON.parse(buffer.slice(0,i)));}catch{}buffer=buffer.slice(i+1);}});return rows;}
const active=capture(tone.pid), quiet=capture(silent.pid);
setTimeout(()=>{
  try {
    const levels=active.filter(row=>row.status==='ready').map(row=>row.rms);
    const isolation=quiet.filter(row=>row.status==='ready').map(row=>row.rms);
    assert.ok(levels.length>30,'continuous audio packets');assert.ok(Math.max(...levels)>0.003,'captures target tone');
    assert.ok(levels.filter(v=>v<0.0001).length>10,'detects silence between pulses');
    assert.ok(isolation.length>10 && Math.max(...isolation)<0.0001,'sibling process audio excluded');
    const result={ok:true,packets:levels.length,peak:Math.max(...levels),silentProcessPeak:Math.max(...isolation)};
    fs.writeFileSync(path.join(output,'result.json'),JSON.stringify(result,null,2));console.log(result);
  } catch(error){console.error(error);process.exitCode=1;}
  finally {for(const p of children){p.stdin.end();p.kill();}}
},5200);
