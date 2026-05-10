'use strict';

/**
 * Cronómetro + Cuenta atrás
 * Arquitectura SOLID:
 *   - Timer    → modelo: mide el tiempo, no toca el DOM
 *   - Display  → vista: pinta el tiempo en pantalla, no mide nada
 *   - Beep     → genera sonido con Web Audio API (sin archivos externos)
 *   - App      → controlador: conecta eventos del usuario con modelo y vista
 */

// ============================================================
// 1. TIMER (modelo)
// ============================================================
class Timer {
  constructor({ direction = 'up', initialMs = 0, onTick, onComplete } = {}) {
    this.direction = direction;       // 'up' (cronómetro) o 'down' (cuenta atrás)
    this.initialMs = initialMs;
    this.onTick = onTick || (() => {});
    this.onComplete = onComplete || (() => {});

    this.elapsedMs = 0;               // tiempo acumulado entre pausas
    this.startTimestamp = null;
    this.rafId = null;
    this.running = false;
  }

  start() {
    if (this.running) return;
    // Para cuenta atrás: si ya está a 0, no arrancamos
    if (this.direction === 'down' && this._currentMs() <= 0) return;
    this.running = true;
    this.startTimestamp = performance.now();
    this._loop();
  }

  pause() {
    if (!this.running) return;
    // Acumulamos el tiempo corrido desde el último start
    this.elapsedMs += performance.now() - this.startTimestamp;
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  reset(newInitialMs = null) {
    this.pause();
    this.elapsedMs = 0;
    if (newInitialMs !== null) this.initialMs = newInitialMs;
    this.onTick(this._currentMs());
  }

  setInitialMs(ms) {
    this.initialMs = Math.max(0, ms);
    if (!this.running) this.onTick(this._currentMs());
  }

  isRunning() { return this.running; }

  // performance.now() da precisión sub-milisegundo y es monotónico
  _currentMs() {
    const base = this.elapsedMs + (this.running ? performance.now() - this.startTimestamp : 0);
    return this.direction === 'up' ? base : Math.max(0, this.initialMs - base);
  }

  // requestAnimationFrame se sincroniza con el refresco de pantalla
  // y evita el "drift" típico de setInterval
  _loop() {
    const tick = () => {
      if (!this.running) return;
      const now = this._currentMs();
      this.onTick(now);
      if (this.direction === 'down' && now <= 0) {
        this.running = false;
        this.onComplete();
        return;
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }
}

// ============================================================
// 2. DISPLAY (vista)
// ============================================================
class Display {
  constructor({ hoursEl, minutesEl, secondsEl, msEl }) {
    this.hoursEl = hoursEl;
    this.minutesEl = minutesEl;
    this.secondsEl = secondsEl;
    this.msEl = msEl;
  }

  // OWASP básico: usamos textContent (no innerHTML) para evitar
  // cualquier inyección de HTML aunque los datos sean numéricos
  render(totalMs) {
    const ms = Math.floor(totalMs % 1000);
    const totalSec = Math.floor(totalMs / 1000);
    const s = totalSec % 60;
    const m = Math.floor(totalSec / 60) % 60;
    const h = Math.floor(totalSec / 3600);

    this.hoursEl.textContent = pad2(h);
    this.minutesEl.textContent = pad2(m);
    this.secondsEl.textContent = pad2(s);
    this.msEl.textContent = pad3(ms);
  }
}

function pad2(n) { return String(n).padStart(2, '0'); }
function pad3(n) { return String(n).padStart(3, '0'); }

// ============================================================
// 3. BEEP (audio)
// ============================================================
class Beep {
  constructor() {
    // Algunos navegadores requieren crear el AudioContext tras un gesto
    // del usuario, así que lo hacemos perezoso (en el primer play)
    this.ctx = null;
  }

  play({ frequency = 880, durationMs = 600, volume = 0.2 } = {}) {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return; // navegador sin soporte: silenciamos sin error
      this.ctx = new AudioCtx();
    }
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = frequency;
    gain.gain.value = volume;
    osc.connect(gain).connect(this.ctx.destination);
    const t0 = this.ctx.currentTime;
    osc.start(t0);
    // Fade out exponencial para evitar el "click" al cortar
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durationMs / 1000);
    osc.stop(t0 + durationMs / 1000);
  }
}

// ============================================================
// 4. APP (controlador)
// ============================================================
class App {
  constructor() {
    // Referencias DOM
    this.tabs = document.querySelectorAll('.mode-tab');
    this.btnStart = document.getElementById('btnStart');
    this.btnClear = document.getElementById('btnClear');
    this.countdownInputs = document.getElementById('countdownInputs');
    this.inputH = document.getElementById('inputHours');
    this.inputM = document.getElementById('inputMinutes');
    this.inputS = document.getElementById('inputSeconds');
    this.srStatus = document.getElementById('srStatus');

    this.display = new Display({
      hoursEl: document.getElementById('hours'),
      minutesEl: document.getElementById('minutes'),
      secondsEl: document.getElementById('seconds'),
      msEl: document.getElementById('milliseconds'),
    });

    this.beep = new Beep();
    this.mode = 'stopwatch';
    this.timer = this._buildTimer();

    this._bindEvents();
    this.display.render(0);
  }

  _buildTimer() {
    const onTick = (ms) => this.display.render(ms);
    if (this.mode === 'stopwatch') {
      return new Timer({ direction: 'up', onTick });
    }
    return new Timer({
      direction: 'down',
      initialMs: this._readInputsMs(),
      onTick,
      onComplete: () => {
        this.beep.play();
        this.btnStart.textContent = 'Start';
        // Anuncio para lectores de pantalla
        this.srStatus.textContent = 'Cuenta atrás finalizada';
      },
    });
  }

  _readInputsMs() {
    const h = clampInt(this.inputH.value, 0, 99);
    const m = clampInt(this.inputM.value, 0, 59);
    const s = clampInt(this.inputS.value, 0, 59);
    return ((h * 3600) + (m * 60) + s) * 1000;
  }

  _bindEvents() {
    this.tabs.forEach(tab => {
      tab.addEventListener('click', () => this._switchMode(tab.dataset.mode));
    });

    this.btnStart.addEventListener('click', () => this._toggleStart());
    this.btnClear.addEventListener('click', () => this._reset());

    [this.inputH, this.inputM, this.inputS].forEach(input => {
      input.addEventListener('input', () => {
        // Solo actualizamos el objetivo si no está corriendo
        if (this.mode === 'countdown' && !this.timer.isRunning()) {
          this.timer.setInitialMs(this._readInputsMs());
        }
      });
    });
  }

  _switchMode(newMode) {
    if (newMode === this.mode) return;
    this.timer.pause();
    this.mode = newMode;

    // Actualizar pestañas (visual + ARIA)
    this.tabs.forEach(t => {
      const active = t.dataset.mode === newMode;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    // Mostrar/ocultar inputs de countdown
    const showInputs = newMode === 'countdown';
    this.countdownInputs.classList.toggle('hidden', !showInputs);

    this.timer = this._buildTimer();
    this.btnStart.textContent = 'Start';
    this.srStatus.textContent = '';
    this.display.render(this.mode === 'countdown' ? this._readInputsMs() : 0);
  }

  _toggleStart() {
    if (this.timer.isRunning()) {
      this.timer.pause();
      this.btnStart.textContent = 'Start';
    } else {
      // Si countdown y empezamos de cero, refrescar el objetivo desde inputs
      if (this.mode === 'countdown' && this.timer.elapsedMs === 0) {
        this.timer.setInitialMs(this._readInputsMs());
      }
      this.timer.start();
      this.btnStart.textContent = 'Pause';
      this.srStatus.textContent = '';
    }
  }

  _reset() {
    this.timer.reset(this.mode === 'countdown' ? this._readInputsMs() : 0);
    this.btnStart.textContent = 'Start';
    this.srStatus.textContent = '';
  }
}

// Sanitiza un input numérico al rango permitido
function clampInt(value, min, max) {
  const n = parseInt(value, 10);
  if (isNaN(n)) return 0;
  return Math.max(min, Math.min(max, n));
}

// ============================================================
// Bootstrap
// ============================================================
document.addEventListener('DOMContentLoaded', () => new App());
