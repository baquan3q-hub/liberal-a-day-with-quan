// TV overlay. Designed on a 1920x1080 canvas and scaled to the stage.
// update(t) is a pure function of the timeline time so the film and the live demo look identical.
import {
  STEPS, CHAPTERS, MILESTONES, ROLES, ROLE_ORDER, PRODUCTS, SUMMARY, CLAIMS,
  DAY_T0, SUMMARY_T0, END_T0, DURATION, clockAt, stepAt, chapterAt, flyLaunches, FLY_DUR,
} from '../data/day.js';
import { ICONS, KINDS } from './icons.js';

const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const win = (t, a, b, f = 0.6) => clamp01(Math.min((t - a) / f, (b - t) / f)); // fade-in/out window
const FEED_GAP = 1.3; // seconds between notice cards sliding into the step-14 panel
const LOGO = 'logos/Logo_Liberal-Goc.svg';
const company = (cls) => `<div class="${cls}"><img src="${LOGO}"><span>Liberal Technology</span></div>`;

export function createHUD(root) {
  root.innerHTML = '';
  // ---- top bar
  const top = h('div', 'top');
  top.append(h('img', 'brand'));
  top.lastChild.src = LOGO;
  const rail = h('div', 'rail');
  const chapEls = CHAPTERS.map((c, i) => {
    const e = h('div', 'chap', `<span class="n">${i + 1}</span>${c.label}${c.fast ? `<i class="ffm">${ICONS.ff}</i>` : ''}`);
    rail.append(e); return e;
  });
  top.append(rail);
  const prodBadge = h('div', 'prod');
  top.append(prodBadge);
  root.append(top);

  // ---- left: Quan's day milestones
  const day = h('div', 'day panel', `<div class="day-head"><span class="kid">Q</span><div><b>Quan's day</b><small>Grade 4 · Class 4A</small></div></div>`);
  const msEls = MILESTONES.map((m) => {
    const e = h('div', `ms ${m.product}`, `<i>${ICONS.check}</i><span>${m.label}</span><em>${PRODUCTS[m.product].name}</em>`);
    day.append(e); return e;
  });
  day.append(h('div', 'day-foot', 'Each step is its own record.'));
  root.append(day);

  // ---- bottom-left clock (+ fast-forward badge)
  const clock = h('div', 'clock panel', `<div class="time"></div><div class="sub"></div><div class="ff">${ICONS.ff}<span>Fast-forward</span></div>`);
  root.append(clock);
  const ff = clock.querySelector('.ff');

  // ---- right: event card + real screen
  const card = h('div', 'card panel');
  card.innerHTML = `
    <div class="card-top"><img class="plogo"><span class="pname"></span><span class="stepn"></span></div>
    <div class="title"></div>
    <div class="happened"></div>
    <div class="row"><label class="lby"></label><div class="chips by"></div></div>
    <div class="row rto"><label class="lto"></label><div class="chips to"></div></div>
    <div class="row extra"><label class="lex"></label><div class="chips ex"></div></div>
    <div class="row next"><label>Next</label><div class="nexttxt"></div></div>`;
  root.append(card);
  const layerTemplate = card.innerHTML;
  const layers = h('div','layers');
  const old = h('div','layer old',layerTemplate), cur = h('div','layer cur',layerTemplate);
  card.replaceChildren(layers); layers.append(old,cur);
  const screen = h('div', 'screen', '<div class="phones"></div><div class="cap">Real app screen · Vietnamese UI · data masked</div>');
  root.append(screen);

  const SCREEN_LABEL = {
    isb_monitor_map: 'Monitor app', isb_parent_trip: 'Parent app', sc_teacher_attendance: 'Teacher app',
    sc_teacher_comment: 'Teacher app', sc_canteen: 'Canteen', sc_health: 'Health room', sc_parent_notes: 'Parent app',
    sc_parent_home: 'Parent app · Home', sc_canteen_web: 'Canteen · Meal photos', sc_canteen_menu: 'Parent app · Menu', sc_parent_announce: 'Parent app · Notices',
  };
  const screensOf = (step) => (!step || !step.screen ? [] : Array.isArray(step.screen) ? step.screen : [step.screen]);
  // illustrated notice feed (steps with `feed`): sits where the real screen would be
  const feed = h('div', 'feed', `<div class="feed-box"><div class="feed-head"><img src="logos/logo_schoolcare_icon.png"><b>For Quan's family</b><span>Notices</span></div><div class="feed-list"></div></div><div class="cap">Illustration · English mock-up</div>`);
  root.append(feed);
  const feedBox = feed.querySelector('.feed-box'), feedList = feed.querySelector('.feed-list');
  let feedCards = [];
  const QR = (() => { // a fixed, meaningless QR-like pattern (decorative only)
    let seed = 7, cells = '';
    const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const finder = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7" fill="#0B1953"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="#0B1953"/>`;
    for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
      const inFinder = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
      if (!inFinder && rnd() > 0.52) cells += `<rect x="${x}" y="${y}" width="1" height="1" fill="#0B1953"/>`;
    }
    return `<svg class="qr" viewBox="-1 -1 23 23"><rect x="-1" y="-1" width="23" height="23" fill="#fff"/>${cells}${finder(0, 0)}${finder(14, 0)}${finder(0, 14)}</svg>`;
  })();
  const MENU_PHOTO = `<svg class="thumb" viewBox="0 0 64 48"><rect width="64" height="48" rx="6" fill="#F6E3C6"/><rect x="0" y="34" width="64" height="14" fill="#C98B4F"/><ellipse cx="22" cy="28" rx="15" ry="9" fill="#fff"/><ellipse cx="22" cy="26" rx="11" ry="6" fill="#F4D35E"/><circle cx="18" cy="25" r="2.4" fill="#6AA84F"/><circle cx="25" cy="24" r="2.2" fill="#E06666"/><ellipse cx="47" cy="29" rx="12" ry="8" fill="#fff"/><ellipse cx="47" cy="27" rx="8.5" ry="5" fill="#93C47D"/><circle cx="45" cy="26" r="2" fill="#38761D"/></svg>`;
  function buildFeed(items) {
    feedList.innerHTML = '';
    feedCards = items.map((n, i) => {
      const k = KINDS[n.kind];
      const side = n.kind === 'fee' ? QR : n.photo ? MENU_PHOTO : '';
      const chips = (n.chips || []).map((c) => `<span class="fchip">${c}</span>`).join('');
      const el = h('div', 'fcard', `<div class="fin"><i style="--c:${k.color}">${k.icon}</i><div class="ftxt"><b>${n.title}</b><small><span>From</span> ${n.from} <span>· To</span> ${n.to}</small>${chips ? `<div class="fchips">${chips}</div>` : ''}</div>${side}</div>`);
      el.dataset.i = i; feedList.prepend(el); // newest on top
      return el;
    });
  }

  // ---- bottom: information flow
  const flow = h('div', 'flow panel');
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 960 190'); flow.append(svg);
  const nodeX = (i) => 60 + i * 120, NODE_Y = 128;
  const arcs = ROLE_ORDER.map(() => {
    const p = document.createElementNS(NS, 'path'); p.setAttribute('class', 'arc'); svg.append(p);
    const dot = document.createElementNS(NS, 'circle'); dot.setAttribute('r', '7'); dot.setAttribute('class', 'dot'); svg.append(dot);
    return { p, dot };
  });
  const nodes = ROLE_ORDER.map((r, i) => {
    const n = h('div', 'node', `<div class="ic">${ICONS[ROLES[r].icon]}</div><span>${ROLES[r].short}</span>`);
    n.style.left = `${nodeX(i) - 60}px`; n.style.setProperty('--c', ROLES[r].color); flow.append(n); return n;
  });
  const flowTitle = h('div', 'flow-title', 'Information flow');
  flow.append(flowTitle);
  const flyLayer = h('div', 'fly-layer');
  flow.append(flyLayer);
  const flyPool = [];
  const flyEl = (j) => flyPool[j] || (flyPool[j] = flyLayer.appendChild(h('div', 'fly', '<i></i><span></span>')));
  root.append(flow);

  // ---- intro / summary / end
  const intro = h('div', 'intro', `
    ${company('intro-company')}
    <h1>How <span class="isb">iSchoolBus</span> and <span class="sc">SchoolCare</span> connect<br> school, teachers and families</h1>
    <p class="intro-subtitle">A Day with Quan</p>
    <div class="intro-prods">${Object.entries(PRODUCTS).map(([key, product]) =>
      `<div class="tile-product ${key}"><span class="tile-icon"><img src="${product.logo}" alt="${product.name}"></span></div>`
    ).join('')}</div>`);
  root.append(intro);
  const introParts = ['.intro-company', 'h1', '.intro-subtitle', '.intro-prods'].map((s) => intro.querySelector(s));
  const summary = h('div', 'summary', '<h2>One connected school day</h2><div class="cards"></div>');
  SUMMARY.forEach((s, i) => {
    const r = ROLES[s.role];
    const c = h('div', 'scard', `<div class="ic" style="--c:${r.color}">${ICONS[r.icon]}</div><b>${s.head}</b><p>${s.text}</p>`);
    c.dataset.i = i; summary.querySelector('.cards').append(c);
  });
  root.append(summary);
  const end = h('div', 'end', `
    <div class="end-glass"><div class="end-company">Liberal Technology</div>
    <div class="end-logos">${intro.querySelector('.intro-prods').innerHTML}</div>
    <ul>${CLAIMS.map((c) => `<li>${c}</li>`).join('')}</ul>
    <div class="cta">Ask our team for a live demo</div></div>`);
  root.append(end);
  const illustration = h('div','coverage-label','Illustration'); root.append(illustration);

  let lastStepId = null;
  const roleChip = (r) => `<span class="chip" style="--c:${ROLES[r].color}"><i>${ICONS[ROLES[r].icon]}</i>${ROLES[r].label}</span>`;

  const oldScreen = screen.cloneNode(true);
  root.append(oldScreen);
  function fill(layer, step) {
    const q = selector => layer.querySelector(selector);
      const gather = !!step.gather;
      layer.style.setProperty('--c', PRODUCTS[step.product].color);
      q('.plogo').src = PRODUCTS[step.product].logo;
      q('.pname').textContent = PRODUCTS[step.product].name;
      q('.stepn').textContent = `Step ${step.id} of ${STEPS.length}`;
      q('.title').innerHTML = step.status ? `${step.title} <span class="status">${step.status}</span>` : step.title;
      q('.happened').textContent = step.happened;
      q('.lby').textContent = gather ? 'Seen by' : 'Updated by';
      q('.by').innerHTML = roleChip(step.by);
      q('.lto').textContent = gather ? 'Data from' : 'Notified';
      q('.to').innerHTML = (gather ? step.gather : step.to).map(roleChip).join('');
      q('.extra').style.display = step.extra ? '' : 'none';
      q('.lex').textContent = step.extraHead || '';
      q('.ex').innerHTML = (step.extra || []).map((x, i) => {
        const k = step.fly && step.fly.length === step.extra.length ? KINDS[step.fly[i]] : null;
        return k ? `<span class="chip plain kind" style="--c:${k.color}"><i>${k.icon}</i>${x}</span>`
          : `<span class="chip plain${/\(optional\)$/.test(x) ? ' opt' : ''}">${x}</span>`;
      }).join('');

      q('.nexttxt').textContent = step.next;
  }
  function setPhones(container,step) {
    const phones = container.querySelector('.phones');
      const list = screensOf(step);
      if (list.length) {
        const dual = list.length > 1;
        phones.innerHTML = list.map((src) => {
          const key = src.replace(/^.*\/|\.jpg$/g, '');
          return `<div class="ph"><div class="frame${/_web$/.test(key) ? ' web' : ''}"><img src="${src}"></div>${dual ? `<span class="plabel">${SCREEN_LABEL[key] || ''}</span>` : ''}</div>`;
        }).join('');

        container.classList.toggle('wide', !dual && /dashboard|admin_overview|tv_emotion/.test(list[0]));
        container.classList.toggle('dual', dual);
      }
    else phones.replaceChildren();
  }

  function update(t, o = {}) {
    const show = { popups: true, flow: true, screens: true, claims: true, ...o.toggles };
    const step = stepAt(t), chap = chapterAt(t);
    const inDay = t >= DAY_T0 && t < SUMMARY_T0;

    // top rail
    chapEls.forEach((e, i) => {
      const c = CHAPTERS[i];
      e.classList.toggle('active', chap === c);
      e.classList.toggle('done', t >= c.t1 && t < END_T0);
    });
    const prod = step ? PRODUCTS[step.product] : null;
    prodBadge.innerHTML = prod ? `<img src="${prod.logo}"><span>${prod.name}</span>` : '';
    prodBadge.style.setProperty('--c', prod ? prod.color : 'transparent');
    prodBadge.style.opacity = prod ? 1 : 0;
    rail.style.opacity = t >= DAY_T0 - 0.4 && t < END_T0 ? 1 : 0;

    // milestones + clock
    const panelsA = win(t, DAY_T0 - 0.2, SUMMARY_T0 + 0.6, 0.8);
    day.style.opacity = panelsA;
    msEls.forEach((e, i) => e.classList.toggle('on', t >= MILESTONES[i].t && t < END_T0));
    clock.style.opacity = panelsA;
    clock.querySelector('.time').textContent = clockAt(t);
    clock.querySelector('.sub').textContent = chap ? chap.label : t >= SUMMARY_T0 ? 'Summary' : '';
    ff.style.opacity = (chap && chap.fast) || (step && step.fast) ? 1 : 0;

    // event card
    const cardA = step && show.popups ? win(t, DAY_T0, SUMMARY_T0, 0.45) : 0;
    card.style.opacity = cardA; card.style.transform = `translateX(${(1 - cardA) * 40}px)`;
    const prev = step && STEPS[step.id - 2];
    const k = prev ? clamp01((t-step.t0)/.6) : 1;
    if(step && step.id !== lastStepId) {
      lastStepId = step.id;
      card.classList.toggle('has-screen',!!step.screen);
      card.style.setProperty('--c',PRODUCTS[step.product].color);
      fill(cur,step);
      if(prev) fill(old,prev);
      setPhones(screen,step);
      setPhones(oldScreen,prev);
      if(step.feed) buildFeed(step.feed);
    }
    old.style.display = prev && k<1 ? '' : 'none';
    old.style.opacity = 1-k;
    old.style.transform = `translateY(${-12*k}px)`;
    cur.style.opacity = k;
    layers.style.height = prev && k<1 ? `${old.offsetHeight*(1-k)+cur.offsetHeight*k}px` : 'auto';
    // Reserve the caption, labels and minimum phone height before sizing the card.
    for (const [container,item] of [[oldScreen,prev],[screen,step]]) {
      if (!item?.screen || (container===oldScreen && k===1)) continue;
      const frames = container.querySelectorAll('.frame');
      const dual = container.classList.contains('dual');
      const minHeight = dual ? 290 : 330;
      const largerPreview = item.id === 16 || item.id === 17;
      const cardGap = largerPreview ? 32 : 14;
      const bottomSpace = 1080 - 32 - 24 - (dual ? 30 : 0);
      const maxCardHeight = bottomSpace - minHeight - cardGap - card.offsetTop;
      const scale = Math.min(1, maxCardHeight / card.offsetHeight);
      card.style.scale = String(scale);
      const topY = Math.ceil(card.offsetTop + card.offsetHeight * scale) + cardGap;
      container.style.top = `${topY}px`;
      let hgt = Math.max(minHeight, Math.min(largerPreview ? 360 : 330, bottomSpace - topY));
      if (dual && [...frames].some((f) => f.classList.contains('web'))) hgt = Math.min(hgt, (560 - 18 - 20) / (0.97 + 0.45));
      frames.forEach((f) => { f.style.height = `${Math.round(hgt)}px`; });
    }
    if (!step?.screen && k===1) card.style.scale = '';
    const scrA = step && step.screen && show.screens ? win(t, DAY_T0, SUMMARY_T0, .45) * (prev ? clamp01((t-step.t0)/.5) : 1) : 0;
    screen.style.opacity = scrA;
    oldScreen.style.opacity = prev?.screen && show.screens ? 1-clamp01((t-step.t0)/.5) : 0;
    const feedA = step && step.feed && show.screens ? win(t, step.t0 + 0.4, step.t1, 0.45) : 0;
    feed.style.opacity = feedA;
    feed.style.display = feedA > 0 ? '' : 'none';
    if (feedA > 0) {
      feedCards.forEach((el) => {
        const i = +el.dataset.i, k = clamp01((t - step.t0 - 1 - i * FEED_GAP) / 0.45);
        const e = k * k * (3 - 2 * k);
        el.style.maxHeight = `${Math.round(e * 140)}px`;
        el.style.marginBottom = `${(e * 10).toFixed(1)}px`;
        el.style.opacity = e;
        el.style.transform = `translateX(${(1 - e) * 60}px)`;
        el.classList.toggle('fresh', k > 0 && t - step.t0 - 1 - i * FEED_GAP < FEED_GAP);
      });
      // left of the card, above the flow strip; shrink only if the full list would not fit
      const full = 64 + feedCards.reduce((a, el) => a + el.firstChild.offsetHeight + 10, 0);
      const sc = Math.min(1, (843 - 24 - 118 - 44) / full);
      feedBox.style.transform = `scale(${sc.toFixed(3)})`;
      feedBox.style.marginBottom = `${Math.round((sc - 1) * feedBox.offsetHeight)}px`;
    }

    // information flow: by -> to, or (gather steps) each source -> by
    const flowA = step && show.flow ? win(t, DAY_T0, SUMMARY_T0, 0.45) : inDay && show.flow ? 0.35 : 0;
    flow.style.opacity = flowA;
    const links = !step ? [] : step.gather ? step.gather : step.to;
    nodes.forEach((n, i) => {
      const r = ROLE_ORDER[i];
      const blend = prev ? clamp01((t-step.t0)/.4) : 1;
      const by = Number(prev?.by===r)*(1-blend)+Number(step?.by===r)*blend;
      const to = Number((prev?.gather || prev?.to || []).includes(r))*(1-blend)+Number(links.includes(r))*blend;
      const ic=n.firstElementChild;
      ic.style.background = `color-mix(in srgb, var(--c) ${100*by}%, color-mix(in srgb, white ${100*to}%, #eef1f7))`;
      ic.style.color = `color-mix(in srgb, white ${100*by}%, color-mix(in srgb, var(--c) ${100*to}%, #8a93ab))`;
      ic.style.borderColor = `color-mix(in srgb, var(--c) ${100*Math.max(by,to)}%, transparent)`;
      ic.style.transform = `scale(${1+.12*by})`;
      n.lastElementChild.style.fontWeight = String(Math.round(600+200*by));
    });
    arcs.forEach((a, i) => {
      const r = ROLE_ORDER[i];
      const on = links.includes(r);
      a.p.style.display = on ? '' : 'none'; a.dot.style.display = on ? '' : 'none';
      if (!on) return;
      const hub = nodeX(ROLE_ORDER.indexOf(step.by)), other = nodeX(i);
      const [x1, x2] = step.gather ? [other, hub] : [hub, other];
      const lift = Math.min(62, 28 + Math.abs(x2 - x1) * 0.08);
      a.p.setAttribute('d', `M ${x1} ${NODE_Y - 40} Q ${(x1 + x2) / 2} ${NODE_Y - 40 - lift * 2} ${x2} ${NODE_Y - 40}`);
      a.p.style.strokeDashoffset = String(-t * 60);
      const len = a.p.getTotalLength();
      const k = clamp01(((t - step.t0 - 0.5) % 2.6) / 2.1); // slow enough to follow by eye
      const pt = a.p.getPointAtLength(len * k);
      a.dot.setAttribute('cx', pt.x); a.dot.setAttribute('cy', pt.y);
      a.dot.style.opacity = k >= 1 || step.fly ? 0 : 1;
    });
    flowTitle.style.opacity = step && step.fly ? 0 : 1;
    let used = 0;
    if (step && step.fly && show.flow) {
      const arc = arcs[ROLE_ORDER.indexOf(step.to[0])].p, len = arc.getTotalLength();
      for (const L of flyLaunches(step)) {
        const k = (t - L.t) / FLY_DUR;
        if (k <= 0 || k >= 1) continue;
        const e = k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k);
        const pt = arc.getPointAtLength(len * e), K = KINDS[L.kind];
        const el = flyEl(used++);
        if (el.dataset.kind !== L.kind) {
          el.dataset.kind = L.kind;
          el.querySelector('i').innerHTML = K.icon; el.style.setProperty('--c', K.color);
          el.querySelector('span').textContent = K.label;
        }
        const a = clamp01(Math.min(k / 0.1, (1 - k) / 0.14));
        el.style.display = '';
        el.style.opacity = a;
        el.lastChild.style.opacity = clamp01(Math.min((k - 0.08) / 0.1, (0.86 - k) / 0.1));
        el.style.transform = `translate(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px) translate(-50%, -50%) scale(${(0.6 + 0.4 * a).toFixed(3)})`;
      }
    }
    for (let j = used; j < flyPool.length; j++) flyPool[j].style.display = 'none';

    // intro (company first, then the title), summary, end card
    intro.style.opacity = win(t, 0.2, DAY_T0 - 0.2, 0.9);
    [0.3, 1.3, 2.1, 2.6].forEach((t0, i) => {
      const k = clamp01((t - t0) / 0.8);
      introParts[i].style.opacity = k; introParts[i].style.transform = `translateY(${(1 - k) * 18}px)`;
    });
    summary.style.opacity = win(t, SUMMARY_T0 + 0.4, END_T0 - 0.2, 0.7);
    summary.querySelectorAll('.scard').forEach((c, i) => {
      const k = clamp01((t - SUMMARY_T0 - 0.6 - i * 0.5) / 0.6);
      c.style.opacity = k; c.style.transform = `translateY(${(1 - k) * 24}px)`;
    });
    illustration.style.opacity = win(t,177,200.3,.6);
    end.style.opacity = win(t, END_T0, DURATION - 0.4, 0.6);
    end.querySelector('ul').style.display = show.claims ? '' : 'none';
  }
  return { update };
}
