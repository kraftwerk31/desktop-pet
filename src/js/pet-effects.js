/**
 * Pet Visual Effects, Drag Physics & Laser Toy Mode
 * Adds lightweight particle bursts, paw prints, Zzz bubbles, drag sway,
 * gravity landing squash-and-stretch, edge peeking cleanup, and 15s laser chase.
 */
(function () {
  'use strict';

  const proto = PetEngine.prototype;
  const MAX_PARTICLES = 28;

  proto._ensureVfxLayer = function () {
    if (this._vfxLayer) return this._vfxLayer;
    this._vfxLayer = typeof document !== 'undefined' ? document.getElementById('vfx-layer') : null;
    return this._vfxLayer;
  };

  proto._petCenter = function () {
    if (!this.container || typeof this.container.getBoundingClientRect !== 'function') {
      return { x: (this.x || 0) + (this.petWidth || 160) / 2, y: (this.y || 0) + (this.petHeight || 160) / 2, bottom: (this.y || 0) + (this.petHeight || 160) };
    }
    const r = this.container.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
  };

  proto.spawnParticles = function (kind, count) {
    const layer = this._ensureVfxLayer();
    if (!layer) return;
    if (layer.childElementCount > MAX_PARTICLES) return;

    const c = this._petCenter();
    const presets = {
      happy: { glyphs: ['❤️', '✨', '🐟', '💛'], n: count || 5, spreadX: 46, rise: 54, cls: 'vfx-float' },
      water: { glyphs: ['💧', '💦', '✨'], n: count || 4, spreadX: 42, rise: 46, cls: 'vfx-float' },
      break: { glyphs: ['✨', '🐾', '🌿'], n: count || 4, spreadX: 46, rise: 48, cls: 'vfx-float' },
      annoyed: { glyphs: ['💢'], n: count || 1, spreadX: 12, rise: 26, cls: 'vfx-pop' },
      zzz: { glyphs: ['Z', 'z'], n: 1, spreadX: 14, rise: 52, cls: 'vfx-zzz' },
      dust: { glyphs: ['✨', '🐾'], n: count || 3, spreadX: 36, rise: 18, cls: 'vfx-dust' },
      pounce: { glyphs: ['✨', '🪶', '🐾'], n: count || 4, spreadX: 40, rise: 36, cls: 'vfx-float' },
    };
    const spec = presets[kind] || presets.happy;

    for (let i = 0; i < spec.n; i++) {
      const el = document.createElement('span');
      el.className = 'vfx-particle ' + spec.cls;
      el.textContent = spec.glyphs[Math.floor(Math.random() * spec.glyphs.length)];
      const ox = (Math.random() - 0.5) * 2 * spec.spreadX;
      const oy = kind === 'dust' ? (c.bottom - 10) : (c.top + 18 + Math.random() * 20);
      el.style.left = Math.round(c.x + ox) + 'px';
      el.style.top = Math.round(oy) + 'px';
      el.style.setProperty('--vfx-dx', Math.round((Math.random() - 0.5) * 34) + 'px');
      el.style.setProperty('--vfx-dy', (-spec.rise - Math.round(Math.random() * 18)) + 'px');
      el.style.animationDelay = (i * 55) + 'ms';
      layer.appendChild(el);
      setTimeout(() => el.remove(), 1250 + i * 55);
    }
  };

  proto.spawnPawPrint = function () {
    const layer = this._ensureVfxLayer();
    if (!layer || layer.childElementCount > MAX_PARTICLES) return;
    if (this.mode !== 'companion' || this.isPaused || this.isQuiet()) return;
    const c = this._petCenter();
    const el = document.createElement('span');
    el.className = 'vfx-particle vfx-paw';
    el.textContent = '🐾';
    const footOffset = this._pawParity ? -10 : 10;
    this._pawParity = !this._pawParity;
    el.style.left = Math.round(c.x + footOffset) + 'px';
    el.style.top = Math.round(c.bottom - 14) + 'px';
    layer.appendChild(el);
    setTimeout(() => el.remove(), 1400);
  };

  proto._syncAmbientVfx = function (newState) {
    if (this._vfxInterval) {
      clearInterval(this._vfxInterval);
      this._vfxInterval = null;
    }
    if (newState === 'happy') {
      this.spawnParticles('happy');
    } else if (newState === 'annoyed') {
      this.spawnParticles('annoyed', 1);
    } else if (newState === 'reminding') {
      const isWater = this.activeReminder?.types?.includes('healthWater') && !this.activeReminder?.types?.includes('healthBreak');
      this.spawnParticles(isWater ? 'water' : 'break');
    } else if (newState === 'sleeping') {
      this.spawnParticles('zzz', 1);
      this._vfxInterval = setInterval(() => {
        if (this.state === 'sleeping' && this.mode === 'companion' && !this._systemSuspended) {
          this.spawnParticles('zzz', 1);
        }
      }, 2400);
    } else if (newState === 'walking') {
      this._vfxInterval = setInterval(() => {
        if (this.state === 'walking' && !this.isDragging && !this._systemSuspended) {
          this.spawnPawPrint();
        }
      }, 340);
    }
  };

  proto._triggerStatePop = function (newState) {
    if (!this.character || !this.character.classList) return;
    if (['drag', 'sleeping', 'dancing'].includes(newState)) return;
    this.character.classList.remove('state-pop');
    void this.character.offsetWidth;
    this.character.classList.add('state-pop');
    clearTimeout(this._statePopTimer);
    this._statePopTimer = setTimeout(() => {
      this.character?.classList?.remove('state-pop');
    }, 240);
  };

  proto._clearPeek = function () {
    if (!this.character || !this.character.classList) return;
    this.character.classList.remove('peek-left', 'peek-right');
  };

  // ========== DRAG SWAY & GRAVITY LANDING ==========

  proto._updateDragSway = function (clientX) {
    if (!this.character || !this.character.style) return;
    const prevX = this._lastDragClientX != null ? this._lastDragClientX : clientX;
    const vx = clientX - prevX;
    this._lastDragClientX = clientX;
    const targetAngle = Math.max(-22, Math.min(22, -vx * 1.15));
    this._dragSwayAngle = (this._dragSwayAngle || 0) * 0.65 + targetAngle * 0.35;
    this.character.style.transformOrigin = '50% 18%';
    this.character.style.transform = `rotate(${this._dragSwayAngle.toFixed(1)}deg)`;
  };

  proto._resetDragSway = function () {
    this._lastDragClientX = null;
    this._dragSwayAngle = 0;
    if (!this.character || !this.character.style) return;
    this.character.style.transformOrigin = '';
    this.character.style.transform = '';
  };

  proto._playLandingSquash = function () {
    if (!this.character || !this.character.classList) return;
    this.character.classList.remove('landing-squash');
    void this.character.offsetWidth;
    this.character.classList.add('landing-squash');
    this.spawnParticles('dust', 3);
    clearTimeout(this._landingSquashTimer);
    this._landingSquashTimer = setTimeout(() => {
      this.character?.classList?.remove('landing-squash');
    }, 380);
  };

  proto._cancelGravityDrop = function () {
    if (this._gravityRaf) {
      cancelAnimationFrame(this._gravityRaf);
      this._gravityRaf = null;
    }
  };

  proto._gravityDropToGround = function (onLand) {
    this._cancelGravityDrop();
    const groundY = this.maxY;
    if (this.positionLocked || this.y >= groundY - 12 || typeof requestAnimationFrame !== 'function') {
      this._playLandingSquash();
      if (onLand) onLand();
      return;
    }

    let vy = 0;
    let lastTs = performance.now();
    const gravity = 2400; // px/s^2
    this.container.style.transition = 'none';
    this.container.style.bottom = 'auto';

    const step = (ts) => {
      const dt = Math.min(0.05, Math.max(0.004, (ts - lastTs) / 1000));
      lastTs = ts;
      vy += gravity * dt;
      this.y = Math.min(groundY, this.y + vy * dt);
      this.container.style.top = Math.round(this.y) + 'px';

      if (this.y >= groundY) {
        this._gravityRaf = null;
        this.container.style.transition = '';
        this.container.style.bottom = '32px';
        this.container.style.top = '';
        this._playLandingSquash();
        if (onLand) onLand();
        return;
      }
      this._gravityRaf = requestAnimationFrame(step);
    };
    this._gravityRaf = requestAnimationFrame(step);
  };

  // ========== LASER POINTER TOY MODE ==========

  proto.startLaserToy = function (durationMs = 15000) {
    if (this.isPaused || this.isQuiet() || this.activeReminder || this._systemSuspended) return;
    if (this.mode !== 'companion') {
      this.switchMode('companion');
    }
    this.stopLaserToy(true);
    this._clearPeek();
    this._cancelGravityDrop();
    this._clearTimer('state');
    this._clearTimer('seek');
    this._clearTimer('reaction');
    this.hideBubble();

    this._laserActive = true;
    this._laserTargetX = this._mouseX || this.screenWidth * 0.5;
    this._laserTargetY = this._mouseY || this.maxY;
    this._laserPounceCooldown = 0;

    const stage = document.getElementById('laser-stage');
    const dot = document.getElementById('laser-dot');
    const hint = document.getElementById('laser-hint');
    if (hint && window.DesktopPetI18n) {
      hint.textContent = window.DesktopPetI18n.t('upgrade.laserHint');
    }
    if (stage) stage.classList.remove('hidden');
    if (dot) {
      dot.style.left = this._laserTargetX + 'px';
      dot.style.top = this._laserTargetY + 'px';
    }
    window.petAPI?.setIgnoreMouseEvents?.(false);
    window.petAPI?.setFocusable?.(true);

    let prevWandX = this._laserTargetX;
    let wandAngle = 0;
    this._onLaserMove = (e) => {
      const vx = e.clientX - prevWandX;
      prevWandX = e.clientX;
      wandAngle = wandAngle * 0.65 + Math.max(-28, Math.min(28, -vx * 1.1)) * 0.35;
      this._laserTargetX = e.clientX;
      this._laserTargetY = e.clientY;
      if (dot) {
        dot.style.left = e.clientX + 'px';
        dot.style.top = e.clientY + 'px';
        dot.style.transform = `translate(-26px, -62px) rotate(${wandAngle.toFixed(1)}deg)`;
      }
    };
    this._onLaserStopClick = (e) => {
      if (e.target && e.target.closest && e.target.closest('#settings-panel')) return;
      this.stopLaserToy();
    };
    this._onLaserKey = (e) => {
      if (e.key === 'Escape') this.stopLaserToy();
    };
    window.addEventListener('mousemove', this._onLaserMove);
    window.addEventListener('mousedown', this._onLaserStopClick);
    window.addEventListener('keydown', this._onLaserKey);

    this.container.style.transition = 'none';
    this.container.style.bottom = 'auto';
    let lastTs = performance.now();

    const tick = (ts) => {
      if (!this._laserActive) return;
      const dt = Math.min(0.05, Math.max(0.008, (ts - lastTs) / 1000));
      lastTs = ts;

      const targetX = Math.max(this.minX, Math.min(this._laserTargetX - (this.petWidth || 160) / 2, this.maxX));
      const targetY = this.positionLocked ? this.y : Math.max(this.minY, Math.min(this._laserTargetY - (this.petHeight || 160) * 0.65, this.maxY));
      const dx = targetX - this.x;
      const dy = targetY - this.y;
      const dist = Math.hypot(dx, dy);

      if (Math.abs(dx) > 4) {
        this._facingLeft = dx < 0;
        this.sprite?.setFlip(this._facingLeft);
      }

      if (dist > 26 && !this.positionLocked) {
        const speed = 360 * (this._getBehavior()?.speedMul || 1);
        const step = Math.min(dist, speed * dt);
        this.x += (dx / dist) * step;
        this.y += (dy / dist) * step;
        this.container.style.left = Math.round(this.x) + 'px';
        this.container.style.top = Math.round(this.y) + 'px';
        if (this.state !== 'walking') this.setState('walking');
      } else if (ts > this._laserPounceCooldown) {
        this._laserPounceCooldown = ts + 950;
        this.setState('surprised');
        this._playLandingSquash();
        this.spawnParticles('pounce', 4);
      }

      this._laserRaf = requestAnimationFrame(tick);
    };
    this._laserRaf = requestAnimationFrame(tick);

    this._laserTimer = setTimeout(() => this.stopLaserToy(), durationMs);
  };

  proto.stopLaserToy = function (silent = false) {
    if (!this._laserActive) return;
    this._laserActive = false;
    clearTimeout(this._laserTimer);
    this._laserTimer = null;
    if (this._laserRaf) {
      cancelAnimationFrame(this._laserRaf);
      this._laserRaf = null;
    }
    if (this._onLaserMove) window.removeEventListener('mousemove', this._onLaserMove);
    if (this._onLaserStopClick) window.removeEventListener('mousedown', this._onLaserStopClick);
    if (this._onLaserKey) window.removeEventListener('keydown', this._onLaserKey);
    this._onLaserMove = null;
    this._onLaserStopClick = null;
    this._onLaserKey = null;

    const stage = typeof document !== 'undefined' ? document.getElementById('laser-stage') : null;
    if (stage) stage.classList.add('hidden');
    window.petAPI?.setIgnoreMouseEvents?.(true);
    window.petAPI?.setFocusable?.(false);

    if (!silent && !this.activeReminder && !this.isPaused && !this.isQuiet()) {
      this._gravityDropToGround(() => {
        this.setState('happy');
        const texts = this._getTexts();
        const line = texts?.moodHigh ? pickRandom(texts.moodHigh) : '';
        if (line) this.showBubble(line, true);
        this._setTimer('state', () => {
          this.hideBubble();
          this.setState('idle');
          this.scheduleNextAction();
          this._startSeekAttention();
        }, 1600);
      });
    }
  };
})();
