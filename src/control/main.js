// Laptop control panel. Sends commands to the TV window and mirrors its state.
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import './control.css';
import { STEPS, CHAPTERS, AREAS, ROLES, PRODUCTS, DURATION, DAY_T0, SUMMARY_T0, END_T0 } from '../data/day.js';
import { send, onMessage } from '../sync.js';

const app = document.getElementById('app');
app.innerHTML = `
<header>
  <img src="logos/Logo_Liberal-Goc.svg" class="logo">
  <div class="htitle"><b>A Day with Quan</b><span>Booth control · iSchoolBus + SchoolCare</span></div>
  <div class="conn" id="conn">TV not connected</div>
  <button id="openTv" class="ghost">Open TV window</button>
</header>
<section class="transport">
  <button id="prev" title="Previous step (←)">◀ Step</button>
  <button id="play" class="primary" title="Play / pause (Space)">Play</button>
  <button id="next" title="Next step (→)">Step ▶</button>
  <button id="restart" title="Restart (R)">⟲ Restart</button>
  <div class="speed" id="speed">${[0.5, 1, 2].map((s) => `<button data-s="${s}">${s}×</button>`).join('')}</div>
  <div class="now"><span id="clock">--:--</span><small id="nowStep">—</small></div>
</section>
<section class="scrub">
  <div class="ticks">${CHAPTERS.map((c) => `<div class="tick" style="left:${(c.t0 / DURATION) * 100}%;width:${((c.t1 - c.t0) / DURATION) * 100}%">${c.label}</div>`).join('')}</div>
  <input type="range" id="range" min="0" max="${DURATION}" step="0.1" value="0">
</section>
<main>
  <div class="col steps">
    <h3>Scenario · ${STEPS.length} steps</h3>
    <div id="stepList"></div>
  </div>
  <div class="col side">
    <h3>Fly to area</h3>
    <div class="areas" id="areas">
      <button data-a="auto" class="on">Auto (follow story)</button>
      ${AREAS.map((a, i) => `<button data-a="${a.id}">${i + 1}. ${a.label}</button>`).join('')}
    </div>
    <h3>Rotate the map</h3>
    <div class="pad" id="pad"><span>Drag to rotate · scroll to zoom</span></div>
    <div class="padbtns">
      <button id="zin">＋ Zoom in</button><button id="zout">－ Zoom out</button><button id="vreset">Reset view</button>
    </div>
    <h3>Show on TV</h3>
    <div class="toggles">
      ${[['popups', 'Event cards'], ['flow', 'Information flow'], ['screens', 'Real app screens'], ['claims', 'Claims on end card']]
        .map(([k, l]) => `<label><input type="checkbox" data-k="${k}" checked> ${l}</label>`).join('')}
    </div>
    <h3>Sound on TV</h3>
    <div class="sound">
      <button id="snd" title="Sound on / off (M)">🔊 Sound on</button>
      <label>Music <input type="range" id="volMusic" min="0" max="1" step="0.05" value="0.8"></label>
      <label>Effects <input type="range" id="volSfx" min="0" max="1" step="0.05" value="0.8"></label>
    </div>
    <div class="sstat" id="sndStatus">—</div>
    <button id="attract" class="ghost wide">Start attract loop now</button>
    <p class="hint">Keys: Space play/pause · ← → step · 1–${AREAS.length} areas · 0 auto · R restart · M sound on/off. The TV loops by itself after 60 s without input.</p>
  </div>
  <div class="col detail" id="detail"></div>
</main>`;

const $ = (s) => app.querySelector(s);
let state = null, lastSeen = 0;

// ---------- steps list ----------
const list = $('#stepList');
CHAPTERS.forEach((c) => {
  const grp = document.createElement('div'); grp.className = 'grp';
  grp.innerHTML = `<div class="gname">${c.label}</div>`;
  STEPS.filter((s) => s.chapter === c.id).forEach((s) => {
    const b = document.createElement('button'); b.className = `step ${s.product}`; b.dataset.id = s.id;
    b.innerHTML = `<span class="sid">${s.id}</span><span class="st"><b>${s.title}</b><small>${s.clock} · ${PRODUCTS[s.product].name}</small></span>${s.confirm ? '<span class="flag" title="Needs product-team confirmation">⚑</span>' : ''}`;
    b.onclick = () => send('step', { id: s.id });
    grp.append(b);
  });
  list.append(grp);
});

// ---------- transport ----------
$('#play').onclick = () => send('toggle-play');
$('#prev').onclick = () => send('step-rel', { dir: -1 });
$('#next').onclick = () => send('step-rel', { dir: 1 });
$('#restart').onclick = () => send('restart');
$('#speed').onclick = (e) => { const s = e.target.dataset.s; if (s) send('speed', { speed: +s }); };
let scrubbing = false;
$('#range').addEventListener('input', (e) => { scrubbing = true; send('seek', { t: +e.target.value, play: false }); });
$('#range').addEventListener('change', () => { scrubbing = false; });
$('#areas').onclick = (e) => { const a = e.target.dataset.a; if (a) send('area', { area: a }); };
$('#zin').onclick = () => send('zoom', { f: 0.85 });
$('#zout').onclick = () => send('zoom', { f: 1 / 0.85 });
$('#vreset').onclick = () => send('view-reset');
$('#attract').onclick = () => send('attract');
app.querySelectorAll('.toggles input').forEach((i) => { i.onchange = () => send('toggle', { key: i.dataset.k, value: i.checked }); });
$('#snd').onclick = () => send('sound-toggle');
const vols = { music: $('#volMusic'), sfx: $('#volSfx') };
Object.entries(vols).forEach(([key, el]) => { el.oninput = () => send('sound-vol', { key, value: +el.value }); });
$('#openTv').onclick = () => window.open('display.html', 'liberal-tv', 'popup,width=1280,height=720');

// ---------- orbit pad ----------
const pad = $('#pad');
let drag = null;
pad.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; pad.setPointerCapture(e.pointerId); pad.classList.add('drag'); });
pad.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = (e.clientX - drag.x) * -0.008, dy = (e.clientY - drag.y) * 0.006;
  drag = { x: e.clientX, y: e.clientY };
  if (dx || dy) send('orbit', { dx, dy });
});
const endDrag = () => { drag = null; pad.classList.remove('drag'); };
pad.addEventListener('pointerup', endDrag); pad.addEventListener('pointercancel', endDrag);
pad.addEventListener('wheel', (e) => { e.preventDefault(); send('zoom', { f: e.deltaY > 0 ? 1.08 : 1 / 1.08 }); }, { passive: false });

// ---------- keyboard ----------
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' && e.target.type !== 'checkbox' && e.target.type !== 'range') return;
  if (e.code === 'Space') { e.preventDefault(); send('toggle-play'); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); send('step-rel', { dir: 1 }); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); send('step-rel', { dir: -1 }); }
  else if (e.key === 'r' || e.key === 'R') send('restart');
  else if (e.key === 'm' || e.key === 'M') send('sound-toggle');
  else if (e.key === '0') send('area', { area: 'auto' });
  else if (/^[1-9]$/.test(e.key) && AREAS[+e.key - 1]) send('area', { area: AREAS[+e.key - 1].id });
});

// ---------- mirror TV state ----------
const roleName = (r) => `<span class="rchip" style="--c:${ROLES[r].color}">${ROLES[r].label}</span>`;
let shownStep = undefined;
onMessage((m) => {
  if (m.type !== 'state') return;
  state = m; lastSeen = performance.now();
  $('#play').textContent = m.playing ? 'Pause' : 'Play';
  $('#play').classList.toggle('playing', m.playing);
  $('#clock').textContent = m.clock;
  const st = STEPS.find((s) => s.id === m.step);
  $('#nowStep').textContent = st ? `Step ${st.id} · ${st.title}` : m.t < DAY_T0 ? 'Intro' : m.t >= END_T0 ? 'End card' : m.t >= SUMMARY_T0 ? 'Summary' : '—';
  if (!scrubbing) $('#range').value = m.t;
  app.querySelectorAll('.step').forEach((b) => b.classList.toggle('on', +b.dataset.id === m.step));
  app.querySelectorAll('#speed button').forEach((b) => b.classList.toggle('on', +b.dataset.s === m.speed));
  app.querySelectorAll('#areas button').forEach((b) => b.classList.toggle('on', b.dataset.a === (m.area || 'auto')));
  app.querySelectorAll('.toggles input').forEach((i) => { i.checked = !!m.toggles[i.dataset.k]; });
  if (m.sound) {
    const snd = m.sound;
    $('#snd').textContent = snd.on ? '🔊 Sound on' : '🔇 Sound off';
    $('#snd').classList.toggle('on', snd.on);
    Object.entries(vols).forEach(([k, el]) => { if (document.activeElement !== el) el.value = snd[k]; });
    const st = $('#sndStatus');
    st.textContent = !snd.on ? 'Muted' : snd.unlocked ? `Playing · music ${Math.round(snd.music * 100)}% · effects ${Math.round(snd.sfx * 100)}%`
      : 'Sound blocked by the browser — click the TV window once';
    st.classList.toggle('warn', snd.on && !snd.unlocked);
  }
  if (shownStep !== m.step) {
    shownStep = m.step;
    $('#detail').innerHTML = st ? `
      <h3>Now on TV</h3>
      <div class="dcard ${st.product}">
        <div class="dp">${PRODUCTS[st.product].name} · ${st.clock}</div>
        <h2>${st.title}${st.status ? ` <em>${st.status}</em>` : ''}</h2>
        <p>${st.happened}</p>
        <dl><dt>${st.gather ? 'Seen by' : 'Updated by'}</dt><dd>${roleName(st.by)}</dd><dt>${st.gather ? 'Data from' : 'Notified'}</dt><dd>${(st.gather || st.to).map(roleName).join(' ')}</dd>${st.extra ? `<dt>Also on Smart TV</dt><dd>${st.extra.join(' · ')}</dd>` : ''}<dt>Next</dt><dd>${st.next}</dd></dl>
      </div>
      ${st.confirm ? `<div class="confirm"><b>⚑ Waiting for product-team confirmation</b><p>${st.confirm}</p><small>Talk about this point in neutral terms until confirmed.</small></div>` : ''}
      <div class="talk"><b>Talking point</b><p>${talk(st)}</p></div>` : `<h3>Now on TV</h3><p class="muted">${$('#nowStep').textContent}</p>`;
  }
});
function talk(st) {
  if (st.talk) return st.talk;
  const to = st.to.map((r) => ROLES[r].label.toLowerCase()).join(' and ');
  return `${ROLES[st.by].label} records it once in ${PRODUCTS[st.product].name}; the ${to} see${st.to.length > 1 ? '' : 's'} it.`;
}
setInterval(() => {
  const ok = performance.now() - lastSeen < 1500;
  const c = $('#conn');
  c.textContent = ok ? (state?.attract ? 'TV connected · attract loop' : 'TV connected') : 'TV not connected — open the TV window';
  c.classList.toggle('ok', ok);
}, 500);
send('hello');
