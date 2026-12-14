/**
 * TIMER — hitung mundur latihan otot PC (siklus tahan/lepas) & istirahat antar-set.
 * Akurat berbasis jam (performance.now), tetap jalan walau frame tersendat.
 */
const Timer = (() => {
  let audio = null, wake = null, active = [];

  function beep(freq = 880, dur = 0.12, vol = 0.18) {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
      o.connect(g); g.connect(audio.destination);
      o.start(); o.stop(audio.currentTime + dur);
    } catch (e) { /* tanpa suara */ }
  }

  async function keepAwake(on) {
    try {
      if (on && 'wakeLock' in navigator && !wake) {
        wake = await navigator.wakeLock.request('screen');
        wake.addEventListener('release', () => { wake = null; });
      } else if (!on && wake) { await wake.release(); wake = null; }
    } catch (e) { /* tidak didukung */ }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && active.some(t => t.running())) keepAwake(true);
  });

  function mmss(sec) {
    sec = Math.max(0, Math.ceil(sec));
    return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
  }

  function ringSet(circle, frac) {
    const c = Number(circle.getAttribute('stroke-dasharray'));
    circle.setAttribute('stroke-dashoffset', (c * (1 - Math.max(0, Math.min(1, frac)))).toFixed(2));
  }

  /**
   * Timer otot PC.
   * els: { ring, num, sub, total, cycles, phaseHold, phaseRel, wrap }
   * opts: { totalSec, holdSec, onTick, onFinish, onState }
   */
  function pc(els, opts) {
    let total = opts.totalSec, hold = opts.holdSec;
    let elapsed = 0, startAt = 0, raf = 0, running = false, lastPhase = -1, finished = false;

    function phaseInfo(ms) {
      const cyc = hold * 2000;
      const inCyc = ms % cyc;
      const isHold = inCyc < hold * 1000;
      const left = isHold ? hold - inCyc / 1000 : hold * 2 - inCyc / 1000;
      return { isHold, left, frac: isHold ? inCyc / (hold * 1000) : (inCyc - hold * 1000) / (hold * 1000), cycles: Math.floor(ms / cyc), idx: Math.floor(ms / (hold * 1000)) };
    }

    function paint(ms) {
      const p = phaseInfo(ms);
      const rem = total - ms / 1000;
      els.num.textContent = Math.max(1, Math.ceil(p.left));
      els.sub.textContent = p.isHold ? 'detik · kencangkan' : 'detik · lepaskan perlahan';
      els.total.textContent = mmss(rem);
      els.cycles.textContent = p.cycles;
      els.phaseHold.classList.toggle('on', p.isHold);
      els.phaseRel.classList.toggle('on', !p.isHold);
      els.ring.setAttribute('stroke', p.isHold ? '#FFC700' : '#22C55E');
      ringSet(els.ring, p.isHold ? 1 - p.frac : p.frac);
      if (running && p.idx !== lastPhase) {
        if (lastPhase !== -1) { beep(p.isHold ? 880 : 520); vibrate(p.isHold ? 120 : [60, 60, 60]); }
        lastPhase = p.idx;
      }
    }

    function loop() {
      const ms = elapsed + (performance.now() - startAt);
      if (ms >= total * 1000) { finish(); return; }
      paint(ms);
      raf = requestAnimationFrame(loop);
    }

    function finish() {
      running = false; finished = true;
      cancelAnimationFrame(raf);
      elapsed = total * 1000;
      els.total.textContent = '00:00';
      els.num.textContent = '✓';
      els.sub.textContent = 'selesai! mantap';
      ringSet(els.ring, 1);
      els.ring.setAttribute('stroke', '#22C55E');
      els.wrap && els.wrap.classList.remove('pulse');
      beep(660, .15); setTimeout(() => beep(880, .15), 180); setTimeout(() => beep(1100, .3), 360);
      vibrate([200, 100, 200]);
      keepAwake(false);
      opts.onState && opts.onState('done');
      opts.onFinish && opts.onFinish(Math.round(total));
    }

    const api = {
      start() {
        if (running || finished) return;
        beep(880, .08, .12);
        running = true; startAt = performance.now();
        if (lastPhase === -1) lastPhase = 0;
        els.wrap && els.wrap.classList.add('pulse');
        keepAwake(true);
        opts.onState && opts.onState('run');
        raf = requestAnimationFrame(loop);
      },
      pause() {
        if (!running) return;
        running = false; elapsed += performance.now() - startAt;
        cancelAnimationFrame(raf);
        els.wrap && els.wrap.classList.remove('pulse');
        keepAwake(false);
        opts.onState && opts.onState('pause');
      },
      reset() {
        api.pause(); elapsed = 0; finished = false; lastPhase = -1; paint(0);
        opts.onState && opts.onState('idle');
      },
      setHold(s) { hold = s; if (!running && !elapsed) paint(0); },
      running: () => running,
      elapsedSec: () => Math.round((elapsed + (running ? performance.now() - startAt : 0)) / 1000),
      stop() { cancelAnimationFrame(raf); running = false; keepAwake(false); }
    };
    paint(0);
    active.push(api);
    return api;
  }

  /** Hitung mundur istirahat antar-set. */
  function rest(els, sec, onDone) {
    const t0 = performance.now(); let raf = 0, running = true;
    keepAwake(true);
    function loop() {
      const left = sec - (performance.now() - t0) / 1000;
      if (left <= 0) {
        running = false; ringSet(els.ring, 0); els.num.textContent = '0';
        beep(880, .2); vibrate([150, 80, 150]); keepAwake(false);
        onDone && onDone();
        return;
      }
      els.num.textContent = Math.ceil(left);
      ringSet(els.ring, left / sec);
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
    const api = { stop() { cancelAnimationFrame(raf); running = false; keepAwake(false); }, running: () => running };
    active.push(api);
    return api;
  }

  function stopAll() { active.forEach(t => t.stop()); active = []; keepAwake(false); }

  return { pc, rest, stopAll, mmss, beep };
})();
