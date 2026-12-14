/**
 * Sprite Manager - GIF-based animation system for the pet
 * Each state is a single animated GIF file that plays automatically
 * Supports both GIF (auto-playing) and static PNG/SVG fallback
 */

class SpriteManager {
  constructor() {
    /** @type {HTMLImageElement} */
    this.img = null;

    // State → file path mapping (subdirectory/same-name.gif)
    this._aliases = { dancing: 'dance', walking: 'walk', sleeping: 'sleep', sitting: 'sit', remind: 'reminding', stopping: 'idle' };
    // Preserve source GIFs; anchor every action at its bottom center.
    this._presentation = {
      idle: { scale: 1, y: 0, duration: 1600 }, walk: { scale: 1, y: 0, duration: 1970 },
      sit: { scale: 1, y: 0, duration: 3480 }, sleep: { scale: 1, y: 0, duration: 3000 },
      happy: { scale: 1, y: 0, duration: 1600 }, reminding: { scale: 1, y: 0, duration: 1800 },
      annoyed: { scale: 1, y: 0, duration: 4370 }, surprised: { scale: 1, y: 0, duration: 1650 },
      drag: { scale: 1, y: 0, duration: 1760 },
      dance: { scale: 1, y: 0, duration: 1600 },
    };
    this._states = {
      idle:      'idle/idle.gif',
      walk:      'walk/walk.gif',
      sit:       'sit/sit.gif',
      sit2:      'sit/sit2.gif',
      sleep:     'sleep/sleep.gif',
      happy:     'happy/happy.gif',
      reminding: 'remind/remind.gif',
      remindingWaterSniff: 'candidates/camera-sniff-cat.gif',
      remindingWaterCloseup: 'candidates/fisheye-closeup-cat.gif',
      remindingBreak: 'walk/walk.gif',
      remindingBreakCream: 'walk/walk-real-cream-cat-transparent.gif',
      remindingBreakTabby: 'walk/walk-real-tabby-cat-transparent.gif',
      remindingBreakApproaching: 'walk/walk-tenor-tabby-approaching-transparent.gif',
      annoyed:   'annoyed/annoyed.gif',
      surprised: 'surprised/surprised.gif',
      stopping:  'idle/idle.gif',
      drag:      'drag/drag.gif',
      dance:     'dance/dance.gif',
    };

    this._reminderPools = {
      healthWater: ['reminding', 'remindingWaterSniff', 'remindingWaterCloseup'],
      healthBreak: ['remindingBreak', 'remindingBreakCream', 'remindingBreakTabby', 'remindingBreakApproaching'],
    };
    this._reminderIndex = { healthWater: 0, healthBreak: 0 };
    this._sitIndex = 0;
    for (const states of Object.values(this._reminderPools)) {
      for (const state of states) this._presentation[state] = this._presentation.reminding;
    }
    this._presentation.sit2 = this._presentation.sit;

    // Preloaded cache: state → Image object
    this._cache = {};
    this._personality = 'clingy';
    this._personalityCache = {};
    this._currentSrc = null;
    this._loaded = false;

    // Current state
    this._currentState = null;
    this._flipX = false;
  }

  // ========== INITIALIZATION ==========

  bind(imgElement) {
    this.img = imgElement;
    this.img.draggable = false;
    this.img.style.imageRendering = 'auto';
  }

  async preloadAll() {
    var basePath = 'assets/pet';
    var promises = [];

    for (var state in this._states) {
      var filepath = this._states[state];
      var candidates = [
        basePath + '/' + filepath,
        basePath + '/' + filepath.replace('.gif', '.png'),
        basePath + '/' + filepath.split('/')[0] + '/1.svg',
      ];
      // Missing optional GIFs use the original cat for the same reminder kind.
      if (state.startsWith('remindingWater') || state.startsWith('remindingBreak')) {
        const fallback = state.startsWith('remindingBreak') ? 'walk/walk.gif' : 'remind/remind.gif';
        candidates = [basePath + '/' + filepath, basePath + '/' + fallback,
          basePath + '/' + fallback.replace('.gif', '.png'),
          basePath + '/' + fallback.split('/')[0] + '/1.svg'];
      }
      promises.push(this._loadWithFallback(state, candidates));
    }

    await Promise.all(promises);
    this._loaded = true;
  }

  _loadWithFallback(state, candidates) {
    var self = this;
    return new Promise(function (resolve) {
      function tryNext(index) {
        if (index >= candidates.length) {
          self._cache[state] = self._createFallback();
          resolve();
          return;
        }
        var img = new Image();
        img.onload = function () {
          self._cache[state] = img;
          resolve();
        };
        img.onerror = function () {
          tryNext(index + 1);
        };
        img.src = candidates[index];
      }
      tryNext(0);
    });
  }

  _createFallback() {
    var c = document.createElement('canvas');
    c.width = 120;
    c.height = 140;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#D4A574';
    ctx.beginPath(); ctx.ellipse(60, 90, 35, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(60, 55, 25, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(38, 40); ctx.lineTo(32, 18); ctx.lineTo(50, 35); ctx.fill();
    ctx.beginPath(); ctx.moveTo(82, 40); ctx.lineTo(88, 18); ctx.lineTo(70, 35); ctx.fill();
    ctx.fillStyle = '#4A3F35';
    ctx.beginPath(); ctx.ellipse(50, 52, 5, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(70, 52, 5, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(52, 50, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(72, 50, 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#D4918A';
    ctx.beginPath(); ctx.ellipse(60, 60, 3, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#E8C9A8';
    ctx.beginPath(); ctx.ellipse(42, 118, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(78, 118, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
    return c;
  }

  // ========== PLAYBACK ==========

  nextSitState() {
    const pool = ['sit', 'sit2'];
    const state = pool[this._sitIndex % pool.length];
    this._sitIndex = (this._sitIndex + 1) % pool.length;
    return this._cache[state] ? state : 'sit';
  }

  nextReminderState(types) {
    // Combined reminders include movement, so use a walking cat.
    const kind = types.includes('healthBreak') ? 'healthBreak' : 'healthWater';
    const pool = this._reminderPools[kind];
    const index = this._reminderIndex[kind];
    this._reminderIndex[kind] = (index + 1) % pool.length;
    return pool[index];
  }

  setPersonality(id) {
    if (!id || this._personality === id) return;
    this._personality = id;
    if (this._currentState && this._loaded) {
      this.play(this._currentState, true);
    }
  }

  async loadPersonalityOverrides(map) {
    if (!map || typeof map !== 'object') return;
    const promises = [];
    for (const [pid, states] of Object.entries(map)) {
      if (!states || typeof states !== 'object') continue;
      this._personalityCache[pid] = this._personalityCache[pid] || {};
      for (const [state, url] of Object.entries(states)) {
        if (!url) continue;
        promises.push(new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
            this._personalityCache[pid][state] = img;
            resolve();
          };
          img.onerror = () => resolve();
          img.src = url;
        }));
      }
    }
    await Promise.all(promises);
    if (this._currentState && this._loaded) {
      this.play(this._currentState, true);
    }
  }

  _resolveAsset(resolvedState) {
    const pCache = this._personalityCache[this._personality];
    if (pCache) {
      if (pCache[resolvedState]) return pCache[resolvedState];
      if (resolvedState.startsWith('remindingWater') && (pCache.remindingWater || pCache.reminding)) {
        return pCache.remindingWater || pCache.reminding;
      }
      if (resolvedState.startsWith('remindingBreak') && (pCache.remindingBreak || pCache.reminding)) {
        return pCache.remindingBreak || pCache.reminding;
      }
    }
    return this._cache[resolvedState];
  }

  play(state, force = false) {
    state = this._aliases[state] || state;
    var resolvedState = state;
    if (!this._cache[state]) {
      resolvedState = this._states[state] ? state : 'idle';
    }
    if (!this._cache[resolvedState]) {
      resolvedState = 'idle';
    }
    var cached = this._resolveAsset(resolvedState);
    var nextCleanSrc = cached && !(cached instanceof HTMLCanvasElement) ? cached.src.split('?')[0] : null;
    if (!force && this._currentState === resolvedState && this._currentSrc === nextCleanSrc) return;
    if (force && this._currentState === resolvedState && this._currentSrc === nextCleanSrc) return;
    this._currentState = resolvedState;
    this._currentSrc = nextCleanSrc;

    if (!this.img) return;
    const layout = this._presentation[resolvedState] || this._presentation.idle;
    this.img.style.setProperty('--action-scale', layout.scale);
    this.img.style.setProperty('--action-y', layout.y + 'px');
    this.img.dataset.state = resolvedState;

    if (!cached) return;

    if (cached instanceof HTMLCanvasElement) {
      this.img.src = cached.toDataURL();
    } else {
      this.img.src = nextCleanSrc + '?t=' + Date.now();
    }
  }

  duration(state) { return (this._presentation[this._aliases[state] || state] || this._presentation.idle).duration; }

  stop() {
    // GIF auto-loops, nothing to stop
  }

  setFlip(left) {
    this._flipX = left;
    if (this.img) {
      this.img.style.setProperty('--facing', left ? '-1' : '1');
    }
  }

  getState() {
    return this._currentState;
  }
}
