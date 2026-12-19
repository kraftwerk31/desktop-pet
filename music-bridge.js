const { spawn, execFile } = require('node:child_process');
const path = require('node:path');

// Checks running macOS music apps without ever launching closed apps.
const MAC_MEDIA_SCRIPT = [
  'set appleState to ""',
  'set spotifyState to ""',
  'try',
  '  if application "Music" is running then',
  '    tell application "Music" to set appleState to (player state as string)',
  '  end if',
  'end try',
  'if appleState is "playing" then return "apple:Playing"',
  'try',
  '  if application "Spotify" is running then',
  '    tell application "Spotify" to set spotifyState to (player state as string)',
  '  end if',
  'end try',
  'if spotifyState is "playing" then return "spotify:Playing"',
  'if appleState is "paused" then return "apple:Paused"',
  'if spotifyState is "paused" then return "spotify:Paused"',
  'if appleState is "stopped" then return "apple:Stopped"',
  'if spotifyState is "stopped" then return "spotify:Stopped"',
  'return "none:Absent"',
].join('\n');

function parseMacMediaOutput(raw) {
  const text = String(raw || '').trim();
  const [playerRaw, statusRaw] = text.split(':');
  const player = ['apple', 'spotify', 'netease'].includes(playerRaw) ? playerRaw : '';
  const validStatuses = ['Playing', 'Paused', 'Stopped', 'Absent'];
  const status = validStatuses.includes(statusRaw) ? statusRaw : 'Absent';
  return { kind: 'media', status, player };
}

// No audio leaves the native worker: only aggregate levels are consumed here.
class MusicState {
  constructor() { this.reset(); }
  reset() {
    this.audio = {}; this.media = {}; this.lastSound = -Infinity; this.lastBeat = -Infinity;
    this.average = 0.002; this.fluxAverage = 0.001; this.prevBass = 0; this.prevMid = 0; this.prevRms = 0;
    this.beat = 0; this.beatIntervals = []; this.beatPeriodMs = 600;
  }
  accept(message, now = Date.now()) {
    if (message.kind === 'media') this.media = { status: message.status, player: message.player || '', time: now };
    if (message.kind === 'audio') {
      const rms = Number.isFinite(message.rms) ? Math.max(0, Math.min(1, message.rms)) : 0;
      const bass = Number.isFinite(message.bass) ? Math.max(0, Math.min(1, message.bass)) : 0;
      const mid = Number.isFinite(message.mid) ? Math.max(0, Math.min(1, message.mid)) : 0;
      this.audio = { status: message.status, rms, bass, mid, time: now, code: message.code };
      if (message.status === 'ready' && rms > 0.0008) this.lastSound = now;
      const onset = bass * 0.7 + rms * 0.3;
      const flux = Math.max(0, bass - this.prevBass) * 0.65 + Math.max(0, mid - this.prevMid) * 0.25 + Math.max(0, rms - this.prevRms) * 0.10;
      this.prevBass = bass; this.prevMid = mid; this.prevRms = rms;
      const refractory = Math.max(250, Math.min(340, this.beatPeriodMs * 0.52));
      const isFluxHit = flux > 0.004 && flux > this.fluxAverage * 1.85;
      const isLevelHit = onset > this.average * 1.48;
      if (rms > 0.002 && (isFluxHit || isLevelHit) && now - this.lastBeat > refractory) {
        const dt = now - this.lastBeat;
        if (dt >= 300 && dt <= 1400) {
          this.beatIntervals.push(dt);
          if (this.beatIntervals.length > 8) this.beatIntervals.shift();
          const sorted = [...this.beatIntervals].sort((a, b) => a - b);
          const median = sorted[Math.floor(sorted.length / 2)];
          this.beatPeriodMs = Math.round(this.beatPeriodMs * 0.65 + median * 0.35);
        }
        this.lastBeat = now; this.beat++;
      }
      this.average = this.average * 0.92 + onset * 0.08;
      this.fluxAverage = this.fluxAverage * 0.90 + flux * 0.10;
    }
  }
  snapshot(enabled, now = Date.now()) {
    const audioReady = this.audio.status === 'ready' && now - this.audio.time < 1800;
    const mediaReady = now - this.media.time < 2200 && ['Playing', 'Paused', 'Stopped', 'Closed', 'Opened', 'Changing'].includes(this.media.status);
    const playing = enabled && (mediaReady ? this.media.status === 'Playing' : audioReady && now - this.lastSound < 1100);
    // When playing via playback-status link without raw PCM (e.g. macOS or Windows SMTC-only),
    // provide a gentle steady energy level so the cat grooves naturally and equalizer bars animate.
    const energy = playing ? (audioReady ? Math.min(1, Math.sqrt(this.audio.rms) * 3) : 0.65) : 0;
    const bass = playing ? (audioReady ? Math.min(1, Math.sqrt(this.audio.bass || 0) * 3.2) : 0.52) : 0;
    const mid = playing ? (audioReady ? Math.min(1, Math.sqrt(this.audio.mid || 0) * 3.2) : 0.48) : 0;
    return { enabled, playing, source: mediaReady ? 'smtc' : 'audio', player: mediaReady ? (this.media.player || '') : '', audioReady,
      status: !enabled ? 'disabled' : playing ? 'playing' : mediaReady ? 'paused' : audioReady ? 'listening' : this.audio.status === 'error' ? 'error' : 'waiting',
      energy, bass, mid,
      beat: this.beat, beatPeriodMs: this.beatPeriodMs, pulse: playing && now - this.lastBeat < 160 ? 1 : 0 };
  }
}

class MusicBridge {
  constructor({ nativeDir, onStatus }) {
    this.nativeDir = nativeDir; this.onStatus = onStatus; this.state = new MusicState();
    this.enabled = true; this.workers = new Set(); this.retries = new Set(); this.running = false;
    this.macPollTimer = null; this.macPolling = false;
  }
  snapshot() { return this.state.snapshot(this.enabled); }
  configure(enabled) { this.enabled = !!enabled; if (this.enabled) this.start(); else this.stop(); return this.snapshot(); }
  start() {
    if (this.running || !this.enabled) return;
    this.running = true; this.generation = (this.generation || 0) + 1;
    if (process.platform === 'darwin') {
      this.startMac();
      return;
    }
    if (process.platform !== 'win32') { this.state.accept({kind:'audio',status:'error'}); this.onStatus(this.snapshot()); return; }
    this.launch('audio'); this.launch('media');
    this.timer = setInterval(() => this.onStatus(this.snapshot()), 25);
  }
  startMac() {
    const generation = this.generation;
    const poll = () => {
      if (!this.running || generation !== this.generation || this.macPolling) return;
      this.macPolling = true;
      execFile('osascript', ['-e', MAC_MEDIA_SCRIPT], { timeout: 1500 }, (err, stdout) => {
        this.macPolling = false;
        if (!this.running || generation !== this.generation) return;
        if (err) {
          this.state.accept({ kind: 'media', status: 'Absent', player: '' });
        } else {
          this.state.accept(parseMacMediaOutput(stdout));
        }
        this.onStatus(this.snapshot());
      });
    };
    poll();
    this.macPollTimer = setInterval(poll, 900);
    this.timer = setInterval(() => this.onStatus(this.snapshot()), 120);
  }
  launch(kind) {
    if (!this.running) return;
    const generation = this.generation;
    const command = kind === 'audio' ? path.join(this.nativeDir, 'AudioBridge.exe') : path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
    const args = kind === 'audio' ? [] : ['-NoLogo','-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',path.join(this.nativeDir,'media-session.ps1'),'-ParentProcessId',String(process.pid)];
    const worker = spawn(command, args, { windowsHide: true, stdio: ['pipe','pipe','ignore'] });
    this.workers.add(worker);
    if (kind === 'audio') this.audioWorker = worker;
    let buffer = '', finished = false;
    worker.stdout.setEncoding('utf8');
    worker.stdout.on('data', chunk => {
      if (!this.running || generation !== this.generation) return;
      buffer += chunk;
      if (buffer.length > 65536) { buffer = ''; return; }
      let end;
      while ((end = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0,end); buffer = buffer.slice(end+1);
        try {
          const message = JSON.parse(line.replace(/^\uFEFF/,''));
          if (message.kind === kind) {
            this.state.accept(message);
            if (kind === 'media' && message.status === 'Playing' && message.player && message.player !== this._lastPreferred) {
              this._lastPreferred = message.player;
              if (this.audioWorker && !this.audioWorker.killed) { try { this.audioWorker.stdin.write('prefer ' + message.player + '\n'); } catch {} }
            }
          }
        } catch { /* Ignore malformed worker output. */ }
      }
    });
    worker.stdin.on('error', () => {});
    const done = () => {
      if (finished) return; finished = true; this.workers.delete(worker);
      if (!this.running || generation !== this.generation) return;
      this.state.accept({kind,status: kind === 'audio' ? 'error' : 'Unavailable'});
      if (this.running) { const retry = setTimeout(() => { this.retries.delete(retry); this.launch(kind); }, 5000); this.retries.add(retry); }
    };
    worker.on('error',done); worker.on('exit',done);
  }
  stop() {
    this.running = false; this.generation = (this.generation || 0) + 1;
    clearInterval(this.timer); this.timer = null;
    clearInterval(this.macPollTimer); this.macPollTimer = null; this.macPolling = false;
    for (const retry of this.retries) clearTimeout(retry); this.retries.clear();
    for (const worker of this.workers) { worker.stdin.end(); worker.kill(); } this.workers.clear();
    this.audioWorker = null; this._lastPreferred = null;
    this.state.reset(); this.onStatus(this.snapshot());
  }
}
module.exports = { MusicBridge, MusicState, parseMacMediaOutput };
