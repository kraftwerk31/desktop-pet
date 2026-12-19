/* Music motion has its own wrapper so sprite facing, scale and reminder GIFs remain intact.
 * Uses a steady, silky ~120 BPM "Party Parrot" groove so nodding never stutters or goes wild. */
class PetMusic {
  constructor(pet) {
    this.pet = pet; this.data = {enabled:true,playing:false,status:'waiting'}; this.received = 0;
    this.motion = document.getElementById('music-motion'); this.note = document.getElementById('music-note');
    this.bars = Array.from(document.querySelectorAll('#music-bars span'));
    this.barsWrap = document.getElementById('music-bars');
    this.toggle = document.getElementById('music-enabled'); this.intensity = document.getElementById('music-intensity');
    this.amount = Number(localStorage.getItem('music-intensity')) || 0.65;
    this.intensity.value = this.amount * 100;
    this.energy = 0; this.bass = 0; this.mid = 0; this.phase = 0; this.lastTime = 0;
    this._lastNoteParticleAt = 0;
    this.toggle.addEventListener('change', async () => {
      try { this.receive(await window.petAPI.configureMusic(this.toggle.checked)); }
      catch { this.toggle.checked = this.data.enabled; document.getElementById('music-status').textContent = '设置未保存，请重试'; }
    });
    this.intensity.addEventListener('input', () => { this.amount = Number(this.intensity.value)/100; localStorage.setItem('music-intensity',this.amount); });
    window.petAPI.onMusicStatus(data => this.receive(data));
    window.petAPI.getMusicStatus().then(data => this.receive(data)).catch(() => { this.data.status='error'; this.renderStatus(); });
    document.getElementById('language-select').addEventListener('change', () => this.renderStatus());
    const frame = time => { this.tick(time); this.frame = requestAnimationFrame(frame); };
    this.frame = requestAnimationFrame(frame);
    window.addEventListener('beforeunload', () => cancelAnimationFrame(this.frame));
  }
  _spawnBeatNote() {
    const layer = this.pet._ensureVfxLayer?.();
    if (!layer || layer.childElementCount > 24) return;
    const c = this.pet._petCenter?.();
    if (!c) return;
    const el = document.createElement('span');
    el.className = 'vfx-particle vfx-float';
    el.textContent = Math.random() < 0.5 ? '♫' : '♪';
    el.style.color = '#b76b42';
    el.style.fontWeight = '700';
    el.style.left = Math.round(c.x + (Math.random() - 0.5) * 60) + 'px';
    el.style.top = Math.round(c.top + 14) + 'px';
    el.style.setProperty('--vfx-dx', Math.round((Math.random() - 0.5) * 26) + 'px');
    el.style.setProperty('--vfx-dy', (-42 - Math.round(Math.random() * 16)) + 'px');
    layer.appendChild(el);
    setTimeout(() => el.remove(), 1100);
  }
  receive(data) {
    this.data = data; this.received = performance.now(); this.toggle.checked = data.enabled; this.renderStatus();
  }
  eligible() {
    const p = this.pet;
    return this.data.enabled && this.data.playing && performance.now()-this.received < 2500 &&
      p.mode === 'companion' && !p.isPaused && !p.isQuiet() && !p.isDragging && !p._gravityRaf && !p.activeReminder &&
      !p._introPhase && !p._systemSuspended && !p._laserActive && !p.container.classList.contains('farewell');
  }
  tick(time) {
    const p = this.pet, dt = Math.min(0.05, (time-this.lastTime)/1000 || 0.016); this.lastTime = time;
    // Click reactions retain their original duration before music resumes.
    const reacting = ['happy','annoyed','surprised'].includes(p.state) && Date.now() < p._expressionUntil;
    const active = this.eligible() && !reacting;
    if (p._musicDancing && (!active || p.state !== 'dancing')) this.leave();
    if (active && !p._musicDancing) {
      const rect = p.container.getBoundingClientRect(); p.x = rect.left; p.y = rect.top;
      p.container.style.transition = ''; p.container.style.left = p.x+'px'; p.container.style.top = p.y+'px'; p.container.style.bottom = 'auto';
      for (const name of ['state','seek','idleAnim','reaction','expressionReturn']) p._clearTimer(name);
      p.character.style.animation = ''; p._musicDancing = true; p.setState('dancing');
      this.note.classList.remove('hidden');
      this.barsWrap?.classList.remove('hidden');
      this._lastNoteParticleAt = performance.now();
    }
    if (!p._musicDancing) return;

    this.energy += ((this.data.energy || 0)-this.energy)*Math.min(1,dt*8);
    this.bass += ((this.data.bass || this.data.energy || 0)-this.bass)*Math.min(1,dt*10);
    this.mid += ((this.data.mid || this.data.energy * 0.7 || 0)-this.mid)*Math.min(1,dt*10);

    // Rock-steady 120 BPM (2 beats/sec) Party Parrot groove; volume softly scales amplitude only.
    const steadyHz = 2.0; // 120 BPM
    this.phase += dt * Math.PI * 2 * steadyHz;
    const beatWave = Math.sin(this.phase);            // 120 BPM nod bounce
    const swayWave = Math.sin(this.phase * 0.5);      // 60 BPM gentle left-right sway

    const personality = {clingy:0.9,tsundere:0.65,energetic:1.15,dramatic:1.1}[p.personality] || 1;
    const volScale = 0.55 + Math.min(1, this.energy) * 0.45;
    const strength = this.amount * personality * volScale;

    const sway = swayWave * 5.0 * strength;
    const bounce = Math.max(0, beatWave) * 5.5 * strength;
    const squash = Math.max(0, -beatWave) * 0.035 * strength;
    this.motion.style.transform = `translateY(${(-bounce).toFixed(2)}px) rotate(${sway.toFixed(2)}deg) scale(${(1 + squash).toFixed(3)}, ${(1 - squash).toFixed(3)})`;

    this.note.style.opacity = String(0.45 + Math.max(0, beatWave) * 0.55);
    this.note.style.transform = `scale(${(1 + Math.max(0, beatWave) * 0.22).toFixed(2)}) rotate(${(sway * 1.3).toFixed(1)}deg)`;

    const now = performance.now();
    if (now - this._lastNoteParticleAt > 1250) {
      this._lastNoteParticleAt = now;
      this._spawnBeatNote();
    }

    if (this.bars.length === 3) {
      const base = 0.35 + this.energy * 0.65;
      const h0 = 3 + Math.round((this.bass * 9 + Math.abs(Math.sin(this.phase)) * 4) * base);
      const h1 = 4 + Math.round((this.energy * 9 + Math.abs(Math.cos(this.phase)) * 5) * base);
      const h2 = 3 + Math.round((this.mid * 9 + Math.abs(Math.sin(this.phase + 1.2)) * 4) * base);
      this.bars[0].style.height = Math.min(14, h0) + 'px';
      this.bars[1].style.height = Math.min(14, h1) + 'px';
      this.bars[2].style.height = Math.min(14, h2) + 'px';
    }
  }
  leave() {
    const p = this.pet; p._musicDancing = false; this.motion.style.transform = '';
    this.note.classList.add('hidden'); this.note.style.transform = '';
    this.barsWrap?.classList.add('hidden');
    this.energy=0;this.bass=0;this.mid=0;
    if (p.state === 'dancing') p.setState(p.isQuiet() || p.isPaused ? 'sleeping' : 'idle');
    if (!p._systemSuspended && !p.isDragging && !p.activeReminder && !p.container.classList.contains('farewell')) { p.scheduleNextAction(); p._startSeekAttention(); p._startIdleAnimations(); }
  }
  renderStatus() {
    const language = window.DesktopPetI18n.getLanguage();
    const key = [language,this.data.enabled,this.data.status,this.data.source,this.data.player||''].join(':');
    if (key === this.statusKey) return;
    this.statusKey = key;
    const strings = {
      'zh-CN':['跟随网易云 / Apple Music','舞动幅度','已关闭音乐联动','等待网易云 / Apple Music','已连接，等待音乐播放','音乐已暂停','正在随音乐舞动','音频分析暂不可用','播放状态联动','声音感应联动','支持网易云音乐与 Apple Music。开启网易云 SMTC 可更准确识别暂停；只分析播放器声音，不使用麦克风。'],
      en:['Dance with NetEase / Apple Music','Motion intensity','Music link off','Waiting for NetEase / Apple Music','Connected, waiting for music','Music paused','Dancing to music','Audio analysis unavailable','Playback status linked','Audio detection','Supports NetEase Cloud Music & Apple Music. Enable SMTC in NetEase for accurate pause detection. No microphone is used.'],
      ja:['NetEase / Apple Music と踊る','動きの強さ','連携オフ','NetEase / Apple Music を待機中','接続済み・再生待ち','一時停止中','音楽に合わせて踊っています','音声解析を利用できません','再生状態連携','音声検出','NetEase Music と Apple Music に対応しています。マイクは使用しません。'],
      es:['Bailar con NetEase / Apple Music','Intensidad','Conexión desactivada','Esperando NetEase / Apple Music','Conectado, esperando música','Música en pausa','Bailando con la música','Análisis de audio no disponible','Estado de reproducción','Detección de audio','Compatible con NetEase Music y Apple Music. No se usa el micrófono.']
    }[language];
    const s = strings || ['跟随网易云 / Apple Music','舞动幅度','已关闭','等待音乐播放器','等待播放','已暂停','随音乐舞动','音频不可用','播放状态','声音感应',''];
    document.getElementById('music-label').textContent = '♫ '+s[0];
    document.getElementById('music-intensity-label').textContent = s[1];
    document.getElementById('music-help').textContent = s[10];
    const index = {disabled:2,waiting:3,listening:4,paused:5,playing:6,error:7}[this.data.status] || 3;
    const playerTag = this.data.player === 'apple' ? 'Apple Music' : this.data.player === 'spotify' ? 'Spotify' : this.data.player === 'netease' ? (language === 'zh-CN' ? '网易云音乐' : 'NetEase Music') : '';
    const extra = this.data.enabled && ['playing','paused','listening'].includes(this.data.status) ? ' · '+(playerTag || s[this.data.source==='smtc'?8:9]) : '';
    const status = s[index] + extra;
    const el = document.getElementById('music-status'); if (el.textContent !== status) el.textContent=status;
  }
}
