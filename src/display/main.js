// TV window: renders the 3D map + overlay. Driven by the laptop (control.html) or by itself in attract mode.
// ?mode=film exposes window.__seek(t) for frame-by-frame capture.
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import '@fontsource/be-vietnam-pro/800.css';
import '../ui/hud.css';
import * as THREE from 'three';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { buildWorld, updateWorld } from '../scene/world.js';
import { busState } from '../scene/world.js';
import { sceneT, DISSOLVES } from '../data/day.js';
import { CameraRig, timelinePose } from '../scene/camera.js';
import { createHUD } from '../ui/hud.js';
import { DURATION, STEPS, DAY_T0, SUMMARY_T0, stepAt, chapterAt, clockAt } from '../data/day.js';
import { send, onMessage } from '../sync.js';
import { createSound } from './audio.js';

const params = new URLSearchParams(location.search);
const FILM = params.get('mode') === 'film';
if (FILM) document.body.classList.add('film');

const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: FILM });
renderer.setPixelRatio(FILM ? 1 : Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
stage.prepend(renderer.domElement);
const labelsEl = document.getElementById('labels');
const labels = new CSS2DRenderer({ element: labelsEl });

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.5, 1600);
const W = buildWorld(scene);
const rig = new CameraRig(camera);
const hud = createHUD(document.getElementById('hud'));

// ---------- layout: fixed 16:9 stage, letterboxed ----------
let SW = 1920, SH = 1080;
function layout() {
  const ww = window.innerWidth, wh = window.innerHeight;
  if (FILM) { SW = ww; SH = wh; } else { SW = Math.min(ww, (wh * 16) / 9); SH = (SW * 9) / 16; }
  Object.assign(stage.style, { width: `${SW}px`, height: `${SH}px`, left: `${(ww - SW) / 2}px`, top: `${(wh - SH) / 2}px` });
  renderer.setSize(SW, SH, false);
  labels.setSize(SW, SH);
  labelsEl.style.setProperty('--ls', (SW / 1920).toFixed(3));
  document.getElementById('hud').style.transform = `scale(${SW / 1920})`;
  camera.aspect = SW / SH; camera.updateProjectionMatrix();
}
window.addEventListener('resize', layout);
layout();

// ---------- state ----------
const S = {
  t: 0, playing: true, speed: 1, stopAt: null, // stopAt: pause when reaching this t (step mode)
  toggles: { popups: true, flow: true, screens: true, claims: true },
  lastInput: performance.now(), attract: true,
};
const ATTRACT_AFTER = 60_000;

// Panels sit on the left/right; shift the 3D focus into the free middle area while the day is running.
function viewShift(t) {
  const k = Math.max(0, Math.min(1, Math.min((t - DAY_T0 + 0.5) / 1.5, (SUMMARY_T0 + 0.5 - t) / 1.5)));
  return k * 0.065; // fraction of the width
}

// Labels fade out where they would slide under the HUD (top rail, left panels, event card, flow bar).
// Positions are in the 1920x1080 design space; a label's anchor is its bottom centre.
const tmpV = new THREE.Vector3();
const c01 = (x) => Math.max(0, Math.min(1, x));
function edgeFade(cardOn) {
  for (const o of W.labels) {
    if (!o.visible) continue;
    o.getWorldPosition(tmpV).project(camera);
    const X = (tmpV.x + 1) * 960, Y = (1 - tmpV.y) * 540;
    let k = c01((Y - 104) / 36); // top chapter rail
    if (Y < 700 || Y > 900) k = Math.min(k, c01((X - 360) / 50)); // day panel / clock
    if (X > 330 && X < 1330) k = Math.min(k, c01((890 - Y) / 40)); // flow bar
    if (cardOn) k = Math.min(k, c01((1300 - X) / 60)); // event card + app screen
    o.element.style.opacity = k < 0.999 ? k.toFixed(3) : '';
  }
}

const dissolveTarget = new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,samples:4});
const dissolveScene = new THREE.Scene();
const screenCamera = new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const fadeMaterial = new THREE.MeshBasicMaterial({map:dissolveTarget.texture,transparent:true,depthTest:false,depthWrite:false});
dissolveScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),fadeMaterial));
const previousCamera = camera.clone();
function render(t, dtReal) {
  const { bus } = updateWorld(W, t, { openRoofs: rig.roofsOpen() });
  rig.update(t, bus, dtReal);
  const d = viewShift(t) * SW;
  if (d > 0.5) camera.setViewOffset(SW + 2 * d, SH, 2 * d, 0, SW, SH);
  else if (camera.view && camera.view.enabled) { camera.clearViewOffset(); camera.aspect = SW / SH; camera.updateProjectionMatrix(); }
  hud.update(t, { toggles: S.toggles });
  const cut=DISSOLVES.find(c => t>=c && t<c+.8);
  if(cut !== undefined) {
    const time=cut-.001, pose=timelinePose(time,busState(sceneT(time)));
    previousCamera.copy(camera); previousCamera.position.copy(pose.p);previousCamera.lookAt(pose.l);
    dissolveTarget.setSize(renderer.domElement.width,renderer.domElement.height);
    renderer.setRenderTarget(dissolveTarget);renderer.render(scene,previousCamera);renderer.setRenderTarget(null);
  }
  renderer.render(scene, camera);
  if(cut !== undefined) {
    const k=(t-cut)/.8;fadeMaterial.opacity=1-k*k*k*(k*(6*k-15)+10);
    renderer.autoClear=false;renderer.render(dissolveScene,screenCamera);renderer.autoClear=true;
  }
  edgeFade(!!stepAt(t) && S.toggles.popups);
  // map pins only while the day is running (intro / summary / end card stay clean)
  labelsEl.style.opacity = Math.max(0, Math.min(1, (t - DAY_T0 + 0.4) / 0.8, (SUMMARY_T0 + 0.4 - t) / 0.6));
  labels.render(scene, camera);
}

// ---------- film mode ----------
if (FILM) {
  window.__seek = async (t) => { render(t, null); return true; };
  window.__cam = camera;
  // wait for fonts + every image (logos and app screens) so a seek never shows a half-loaded frame
  const loadImg = (src) => new Promise((res) => { const i = new Image(); i.onload = i.onerror = () => res(); i.src = src; });
  const srcs = new Set([...document.images].map((i) => i.getAttribute('src')).filter(Boolean));
  STEPS.forEach((s) => [s.screen].flat().filter(Boolean).forEach(src => srcs.add(src)));
  Promise.all([W.ready, document.fonts.ready, ...[...srcs].map(loadImg)]).then(() => { render(0, null); window.__ready = true; });
} else {
  // ---------- live loop ----------
  const sound = createSound();
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!S.attract && now - S.lastInput > ATTRACT_AFTER) startAttract();
    if (S.playing) {
      S.t += dt * S.speed;
      if (S.stopAt !== null && S.t >= S.stopAt) { S.t = S.stopAt - 0.001; S.playing = false; S.stopAt = null; }
      if (S.t >= DURATION) S.t -= DURATION;
    }
    render(S.t, dt);
    sound.update(S.t, S.playing);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  function startAttract() {
    S.attract = true; S.playing = true; S.speed = 1; S.stopAt = null;
    rig.reset();
    S.toggles = { popups: true, flow: true, screens: true, claims: true };
  }
  const input = () => { S.lastInput = performance.now(); S.attract = false; };

  onMessage((m) => {
    switch (m.type) {
      case 'hello': break;
      case 'play': input(); S.playing = true; S.stopAt = null; break;
      case 'pause': input(); S.playing = false; break;
      case 'toggle-play': input(); S.playing = !S.playing; S.stopAt = null; break;
      case 'restart': input(); S.t = 0; S.playing = true; S.stopAt = null; rig.reset(); break;
      case 'seek': input(); S.t = Math.max(0, Math.min(DURATION - 0.01, m.t)); if (m.play !== undefined) S.playing = m.play; S.stopAt = null; break;
      case 'step': { // play one step window, then pause just before its card fades out
        input();
        const st = STEPS.find((s) => s.id === m.id);
        if (st) { S.t = st.t0; S.stopAt = st.t1 - 0.5; S.playing = true; rig.area = null; }
        break;
      }
      case 'step-rel': {
        input();
        const cur = stepAt(S.t);
        let idx;
        if (cur) idx = STEPS.indexOf(cur) + m.dir;
        else if (m.dir > 0) idx = STEPS.findIndex((s) => s.t0 > S.t);
        else idx = STEPS.findLastIndex((s) => s.t1 <= S.t);
        if (idx < 0) idx = m.dir > 0 ? 0 : STEPS.length - 1;
        idx = Math.max(0, Math.min(STEPS.length - 1, idx));
        const st = STEPS[idx];
        S.t = st.t0; S.stopAt = st.t1 - 0.5; S.playing = true; rig.area = null;
        break;
      }
      case 'speed': input(); S.speed = m.speed; break;
      case 'area': input(); rig.area = m.area === 'auto' ? null : m.area; break;
      case 'orbit': input(); rig.az += m.dx; rig.el = Math.max(-0.6, Math.min(0.9, rig.el + m.dy)); break;
      case 'zoom': input(); rig.zoom = Math.max(0.35, Math.min(2.2, rig.zoom * m.f)); break;
      case 'view-reset': input(); rig.az = 0; rig.el = 0; rig.zoom = 1; break;
      case 'toggle': input(); S.toggles[m.key] = m.value; break;
      case 'attract': startAttract(); break;
      case 'sound-toggle': sound.apply({ on: !sound.state().on }); break;
      case 'sound-vol': if (m.key === 'music' || m.key === 'sfx') sound.apply({ [m.key]: Math.max(0, Math.min(1, +m.value)) }); break;
    }
    broadcast();
  });

  function broadcast() {
    const st = stepAt(S.t), ch = chapterAt(S.t);
    send('state', {
      t: S.t, playing: S.playing, speed: S.speed, attract: S.attract, area: rig.area,
      step: st ? st.id : null, chapter: ch ? ch.id : null, clock: clockAt(S.t), toggles: S.toggles,
      idleFor: Math.round((performance.now() - S.lastInput) / 1000), sound: sound.state(),
    });
  }
  setInterval(broadcast, 250);
  // keyboard on the TV window too (handy when testing on one screen)
  window.addEventListener('keydown', (e) => {
    if (e.key === 'f' || e.key === 'F') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); }
    if (e.key === 'm' || e.key === 'M') { sound.apply({ on: !sound.state().on }); broadcast(); }
  });
}
