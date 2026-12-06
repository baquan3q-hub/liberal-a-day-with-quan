// Live soundtrack for the TV window. Same design as the film (scripts/audio.mjs), driven by timeline time:
//   music: clean-tech intro sting (0–9 s) -> corporate bed -> funky outro for the last 26 s (summary + end card)
//   SFX:   pop when a step card appears, whoosh before each chapter and the summary, reader beep on each card tap
//          and the canteen face check-in, soft tick as each notice icon flies out, chime on the end card.
// Differences from the film, because the presenter pauses and jumps:
//   - the bed and outro loop, so music never runs out while the TV waits on a card;
//   - while paused, music ducks to DUCK and comes back when playing resumes;
//   - SFX fire only when the timeline plays across their time (not on seeks).
// Browsers start audio only after a user gesture unless Edge runs with --autoplay-policy=no-user-gesture-required
// (booth/serve.ps1 does that). Otherwise the first click or key on the TV window unlocks it.
import { STEPS, CHAPTERS, DURATION, SUMMARY_T0, END_T0, TAPS, FACE, flyLaunches } from '../data/day.js';

const BED_START = 8.6, OUTRO_AT = DURATION - 26, XF = 6;
const GAIN = { intro: 1.0, bed: 0.32, outro: 0.175 };      // film mix levels
const MASTER = 2.2;                                         // film was normalised +8 dB; a limiter catches peaks
const DUCK = 0.35;
const FILES = ['intro', 'bed', 'outro', 'pop', 'whoosh', 'chime'];

// timeline events, sorted: [t, kind]
const EVENTS = [
  ...STEPS.map((s) => [s.t0 + 0.15, 'pop']),
  ...[...CHAPTERS.map((c) => c.t0), SUMMARY_T0].map((t) => [t - 0.35, 'whoosh']),
  [END_T0 + 0.2, 'chime'],
  ...[...TAPS.map((x) => x.t), FACE.ok[0]].map((t) => [t, 'beep']),
  ...STEPS.flatMap(flyLaunches).map((x) => [x.t, 'tick']),
].map(([t, k]) => [(t + DURATION) % DURATION, k]).sort((a, b) => a[0] - b[0]);
const SFX = { pop: 0.45, whoosh: 0.35, chime: 0.5, beep: 0.22, tick: 0.12 };

const SETTINGS_KEY = 'liberal-sound';

export function createSound() {
  const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
  const set = { on: true, music: 0.8, sfx: 0.8, ...saved };
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return { update() {}, apply() {}, state: () => ({ ...set, unlocked: false, missing: true }) };

  const ctx = new AC();
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -4; limiter.knee.value = 2; limiter.ratio.value = 16; limiter.attack.value = 0.003; limiter.release.value = 0.25;
  const master = ctx.createGain(); master.connect(limiter); limiter.connect(ctx.destination);
  const musicBus = ctx.createGain(); musicBus.connect(master);
  const duck = ctx.createGain(); duck.connect(musicBus);
  const sfxBus = ctx.createGain(); sfxBus.connect(master);

  const buf = {};
  const loaded = Promise.all(FILES.map(async (n) => {
    try { buf[n] = await ctx.decodeAudioData(await (await fetch(`audio/${n}.mp3`)).arrayBuffer()); }
    catch (e) { console.warn(`sound: audio/${n}.mp3 not loaded`, e); }
  }));

  function applyLevels() {
    const now = ctx.currentTime;
    master.gain.setTargetAtTime(set.on ? MASTER : 0, now, 0.05);
    musicBus.gain.setTargetAtTime(set.music, now, 0.05);
    sfxBus.gain.setTargetAtTime(set.sfx, now, 0.05);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(set));
  }
  applyLevels();

  // ---------- music ----------
  let track = null; // { name, src, gain }
  const want = (t) => (t < BED_START ? 'intro' : t < OUTRO_AT ? 'bed' : 'outro');
  function stopTrack(tr, fade) {
    if (!tr) return;
    const now = ctx.currentTime;
    tr.gain.gain.cancelScheduledValues(now);
    tr.gain.gain.setValueAtTime(tr.gain.gain.value, now);
    tr.gain.gain.linearRampToValueAtTime(0, now + fade);
    tr.src.stop(now + fade + 0.05);
  }
  function startTrack(name, t, fadeIn, fadeOld) {
    const b = buf[name];
    stopTrack(track, fadeOld); track = null;
    if (!b) return;
    const src = ctx.createBufferSource(); src.buffer = b;
    const gain = ctx.createGain(); src.connect(gain); gain.connect(duck);
    const now = ctx.currentTime;
    let offset = name === 'intro' ? t : name === 'bed' ? t - BED_START : t - OUTRO_AT;
    if (name !== 'intro') { src.loop = true; offset %= b.duration; }
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(GAIN[name], now + fadeIn);
    if (name === 'intro') { // sting fades out under the first chapter, as in the film
      const left = Math.max(0, 7.8 - t);
      gain.gain.setValueAtTime(GAIN.intro, now + Math.max(fadeIn, left));
      gain.gain.linearRampToValueAtTime(0, now + Math.max(fadeIn, left) + 1.4);
    }
    src.start(now, Math.max(0, offset));
    track = { name, src, gain };
  }

  // ---------- SFX ----------
  function blip(freq, dur, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain(), now = ctx.currentTime;
    o.frequency.value = freq; o.connect(g); g.connect(sfxBus);
    g.gain.setValueAtTime(vol, now);
    g.gain.setValueAtTime(vol, now + dur * 0.35);
    g.gain.linearRampToValueAtTime(0, now + dur * 0.95);
    o.start(now); o.stop(now + dur);
  }
  function fire(kind) {
    const vol = SFX[kind];
    if (kind === 'beep') return blip(1760, 0.16, vol);
    if (kind === 'tick') return blip(2640, 0.07, vol);
    if (!buf[kind]) return;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = buf[kind]; g.gain.value = vol; s.connect(g); g.connect(sfxBus); s.start();
  }
  function fireBetween(a, b) { for (const [t, k] of EVENTS) if (t > a && t <= b) fire(k); }

  // ---------- unlock (autoplay policy) ----------
  const hint = document.createElement('div');
  hint.className = 'sound-hint'; hint.textContent = '🔈 Click to enable sound';
  document.body.append(hint);
  const showHint = () => { hint.style.display = ctx.state === 'running' || !set.on ? 'none' : 'block'; };
  const unlock = () => ctx.resume().then(showHint);
  ['pointerdown', 'keydown', 'touchstart'].forEach((e) => window.addEventListener(e, unlock, { passive: true }));
  ctx.onstatechange = showHint;
  ctx.resume().catch(() => {}).finally(showHint);

  let prevT = null, prevPlaying = false, ducked = null;
  return {
    loaded,
    // call every frame with the timeline state
    update(t, playing) {
      if (ctx.state !== 'running') { prevT = t; return; }
      const w = want(t);
      const jumped = prevT === null || (Math.abs(t - prevT) > 0.6 && !(prevT > DURATION - 0.6 && t < 0.6));
      if (playing && !jumped && prevPlaying) {
        if (t >= prevT) fireBetween(prevT, t);
        else { fireBetween(prevT, DURATION); fireBetween(-1, t); } // wrapped to the start
      }
      if (!track || track.name !== w) {
        // natural handover keeps the film's crossfade; jumps switch quickly
        const natural = !jumped && track;
        if (natural && w === 'outro') startTrack('outro', t, XF, XF);
        else if (natural && w === 'bed') startTrack('bed', t, 1.2, 0.3);
        else startTrack(w, t, w === 'intro' ? 0.05 : 0.8, 0.6);
      }
      const d = playing ? 1 : DUCK;
      if (d !== ducked) { duck.gain.setTargetAtTime(d, ctx.currentTime, playing ? 0.4 : 0.25); ducked = d; }
      prevT = t; prevPlaying = playing;
    },
    apply(patch) { Object.assign(set, patch); applyLevels(); showHint(); if (set.on) ctx.resume().then(showHint).catch(() => {}); },
    state: () => ({ on: set.on, music: set.music, sfx: set.sfx, unlocked: ctx.state === 'running' }),
  };
}
