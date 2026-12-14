const test = require('node:test');
const assert = require('node:assert/strict');
const {MusicState} = require('../music-bridge');
test('NetEase playback status overrides audio and pause takes effect immediately', () => {
  const state = new MusicState();
  state.accept({kind:'audio',status:'ready',rms:0.1,bass:0.05},1000);
  assert.equal(state.snapshot(true,1000).playing,true);
  state.accept({kind:'media',status:'Paused'},1050);
  assert.equal(state.snapshot(true,1050).playing,false);
  state.accept({kind:'media',status:'Playing'},1100);
  assert.equal(state.snapshot(true,1100).source,'smtc');
  assert.equal(state.snapshot(true,1100).playing,true);
  assert.equal(state.snapshot(false,1100).playing,false);
});
test('fallback tolerates brief gaps but stops on silence, missing process or stale input', () => {
  const state = new MusicState();
  state.accept({kind:'audio',status:'ready',rms:0.02,bass:0.01},1000);
  state.accept({kind:'audio',status:'ready',rms:0,bass:0},1600);
  assert.equal(state.snapshot(true,1600).playing,true);
  assert.equal(state.snapshot(true,2200).playing,false);
  state.accept({kind:'audio',status:'ready',rms:0.1,bass:0.05},2300);
  state.accept({kind:'audio',status:'waiting'},2350);
  assert.equal(state.snapshot(true,2350).playing,false);
  state.accept({kind:'media',status:'Playing'},2400);
  assert.equal(state.snapshot(true,5000).playing,false);
});
test('beat impulses respond to transients, suppress noise and have a refractory period', () => {
  const state = new MusicState();
  state.accept({kind:'audio',status:'ready',rms:0.00001,bass:0.00001},1000);
  assert.equal(state.beat,0);
  state.accept({kind:'audio',status:'ready',rms:0.2,bass:0.15},1100);
  assert.equal(state.beat,1);
  state.accept({kind:'audio',status:'ready',rms:0.2,bass:0.15},1150);
  assert.equal(state.beat,1);
  state.accept({kind:'audio',status:'ready',rms:0.3,bass:0.2},1500);
  assert.equal(state.beat,2);
  state.reset(); assert.equal(state.snapshot(true,1600).playing,false);
});
test('Apple Music SMTC session reports playing and player identity', () => {
  const state = new MusicState();
  state.accept({kind:'media',status:'Playing',player:'apple'},1000);
  const snap = state.snapshot(true,1050);
  assert.equal(snap.playing,true);
  assert.equal(snap.source,'smtc');
  assert.equal(snap.player,'apple');
  state.accept({kind:'media',status:'Paused',player:'apple'},1200);
  assert.equal(state.snapshot(true,1250).playing,false);
});
