// Canvas drawings for the in-world screens: the class Smart TV and the school office dashboard.
// All names and numbers are fictional demo data.
const FONT = '"Be Vietnam Pro", "Segoe UI", system-ui, sans-serif';
const EMOJI = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
const F = (wt, px) => `${wt} ${px}px ${FONT}`;
const E = (px) => `${px}px ${EMOJI}`;
const NAVY = '#0B1953', BLUE = '#1A73E8', ORANGE = '#FFA901', GREEN = '#27AE60', RED = '#EB5757';

function rr(ctx, x, y, w, h, r, fill, stroke, lw = 3) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function text(ctx, s, x, y, font, color, align = 'left') {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}

// ---------- Class Smart TV ----------
const TV_KIDS = [
  { who: 'Quan', e: '😊', word: 'Happy' }, { who: 'Mai', e: '😄', word: 'Cheerful' }, { who: 'Linh', e: '😌', word: 'Relaxed' },
  { who: 'Minh', e: '😟', word: 'Worried' }, { who: 'Nam', e: '🤩', word: 'Excited' }, { who: 'Hoa', e: '🙂', word: 'Satisfied' },
  { who: 'Tuan', e: '😊', word: 'Happy' }, { who: 'Ben', absent: true },
];
const PAGES = ['points', 'birthday', 'honours', 'rewards'];

export function drawTV(ctx, w, h, s) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, NAVY); g.addColorStop(1, BLUE);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(0, 0, w, 58);
  text(ctx, 'SchoolCare', 28, 30, F(700, 26), '#FFFFFF');
  text(ctx, 'Class 4A', w - 28, 30, F(600, 22), '#FFFFFF', 'right');
  const page = PAGES.indexOf(s.mode);
  if (page >= 0) for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.arc(w / 2 - 33 + i * 22, 30, 6, 0, Math.PI * 2);
    ctx.fillStyle = i === page ? ORANGE : 'rgba(255,255,255,0.35)'; ctx.fill();
  }

  if (s.mode === 'emotion') {
    text(ctx, 'How are you feeling today?', w / 2, 100, F(700, 38), '#FFFFFF', 'center');
    TV_KIDS.forEach((k, i) => {
      const x = 40 + (i % 4) * 240, y = 138 + Math.floor(i / 4) * 188;
      const done = !k.absent && s.done && s.done[i];
      rr(ctx, x, y, 220, 170, 18, k.absent ? 'rgba(255,255,255,0.18)' : '#FFFFFF', i === 0 && done ? ORANGE : null, 6);
      if (k.absent) {
        text(ctx, k.who, x + 110, y + 62, F(700, 30), 'rgba(255,255,255,0.85)', 'center');
        text(ctx, 'Absent today', x + 110, y + 112, F(500, 22), 'rgba(255,255,255,0.75)', 'center');
      } else if (done) {
        text(ctx, k.e, x + 110, y + 66, E(76), '#000', 'center');
        text(ctx, `${k.who} · ${k.word}`, x + 110, y + 138, F(700, 22), NAVY, 'center');
      } else {
        ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.arc(x + 110, y + 66, 38, 0, Math.PI * 2);
        ctx.strokeStyle = '#B8C4D6'; ctx.lineWidth = 4; ctx.stroke(); ctx.setLineDash([]);
        text(ctx, '?', x + 110, y + 68, F(700, 36), '#B8C4D6', 'center');
        text(ctx, k.who, x + 110, y + 138, F(700, 24), NAVY, 'center');
      }
    });
    text(ctx, 'Tap your name, then pick how you feel', w / 2, 546, F(500, 22), 'rgba(255,255,255,0.85)', 'center');
    return;
  }
  if (s.mode === 'points') {
    text(ctx, 'Class points · this week', w / 2, 108, F(700, 38), '#FFFFFF', 'center');
    const teams = [['Team Sun', 128, ORANGE], ['Team Sky', 120, '#4FC3F7'], ['Team Leaf', 115, GREEN], ['Team Star', 109, '#B388FF']];
    teams.forEach(([name, pts, col], i) => {
      const y = 170 + i * 92;
      text(ctx, name, 70, y + 30, F(700, 28), '#FFFFFF');
      rr(ctx, 290, y + 6, 560, 48, 24, 'rgba(255,255,255,0.15)');
      rr(ctx, 290, y + 6, 560 * (pts / 128), 48, 24, col);
      text(ctx, String(pts), 900, y + 30, F(800, 32), '#FFFFFF');
    });
    return;
  }
  const hero = {
    birthday: ['🎂', 'Happy birthday, Mai!', 'From everyone in Class 4A'],
    honours: ['🏅', 'Student of the week: Linh', 'Kind and helpful to classmates'],
    rewards: ['🎁', 'Reading badges', '12 students earned a badge this week'],
    home: ['☀️', 'Good morning, Class 4A!', 'Today: Maths · Vietnamese · Science · Art'],
  }[s.mode] || null;
  if (hero) {
    if (s.mode === 'birthday') { // deterministic confetti
      const cols = [ORANGE, '#4FC3F7', GREEN, '#FF8A80', '#FFFFFF'];
      for (let i = 0; i < 60; i++) {
        const x = (i * 197) % w, y = 70 + ((i * 131) % (h - 90));
        ctx.fillStyle = cols[i % 5]; ctx.globalAlpha = 0.55; ctx.fillRect(x, y, 10, 16); ctx.globalAlpha = 1;
      }
    }
    text(ctx, hero[0], w / 2, 220, E(150), '#000', 'center');
    text(ctx, hero[1], w / 2, 380, F(800, 50), '#FFFFFF', 'center');
    text(ctx, hero[2], w / 2, 450, F(500, 28), 'rgba(255,255,255,0.88)', 'center');
  }
}

// ---------- School office dashboard ----------
const FEED = [
  ['Bus 01 · trip ended ✓', '07:27'], ['Quan · got off at school', '07:25'], ['Mai · got off at school', '07:25'],
  ['Linh · got off at school', '07:26'], ['Bus 02 · trip ended ✓', '07:31'], ['Bao · got off at school', '07:30'],
];
const TILES = [
  ['Present', '412', '/420', BLUE], ['Absent', '8', '', RED], ['Late', '3', '', ORANGE],
  ['Canteen', '396', '', GREEN], ['Health room', '2', '', '#E05297'], ['Bus trips', '6', '/6 ✓', '#F57C00'],
];

export function drawOffice(ctx, w, h, s) {
  ctx.fillStyle = '#EEF3FA'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = NAVY; ctx.fillRect(0, 0, w, 58);
  text(ctx, 'SchoolCare · School admin', 26, 30, F(700, 26), '#FFFFFF');
  text(ctx, 'Liberal Demo School', w - 26, 30, F(500, 20), 'rgba(255,255,255,0.85)', 'right');

  if (s.mode === 'announce') {
    rr(ctx, 112, 92, 800, 440, 24, '#FFFFFF');
    rr(ctx, 152, 124, 290, 52, 26, '#E3EEFD');
    text(ctx, '✉  New announcement', 297, 151, F(700, 24), BLUE, 'center');
    text(ctx, 'Parent meeting on Saturday', 152, 240, F(800, 46), NAVY);
    text(ctx, 'Please confirm whether you can attend.', 152, 300, F(500, 28), '#4A5568');
    rr(ctx, 152, 336, 300, 46, 23, '#F1F4F9');
    text(ctx, 'To: Class 4A parents', 302, 360, F(600, 22), NAVY, 'center');
    [['3 photos', '#E67E22', 150], ['Agenda.pdf', '#1A73E8', 170], ['Link', '#8E44AD', 100]].reduce((x, [lab, col, cw]) => {
      rr(ctx, x, 396, cw, 42, 21, '#FFFFFF', col, 3);
      ctx.beginPath(); ctx.arc(x + 22, 417, 7, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
      text(ctx, lab, x + 36, 418, F(600, 20), NAVY);
      return x + cw + 12;
    }, 152);
    rr(ctx, 600, 452, 280, 62, 31, GREEN);
    text(ctx, 'Sent ✓  14:30', 740, 484, F(800, 28), '#FFFFFF', 'center');
    return;
  }
  // dashboard
  text(ctx, 'Today', 26, 92, F(800, 30), NAVY);
  rr(ctx, 22, 118, 392, 436, 18, '#FFFFFF');
  ctx.beginPath(); ctx.arc(48, 148, 9, 0, Math.PI * 2); ctx.fillStyle = ORANGE; ctx.fill();
  text(ctx, 'iSchoolBus · latest', 66, 149, F(700, 24), NAVY);
  FEED.forEach(([what, when], i) => {
    const y = 192 + i * 60;
    rr(ctx, 38, y, 360, 50, 12, i % 2 ? '#FFFFFF' : '#FFF6E5');
    text(ctx, what, 52, y + 26, F(600, 20), NAVY);
    text(ctx, when, 386, y + 26, F(500, 18), '#6B7A90', 'right');
  });
  TILES.forEach(([lab, big, small, col], i) => {
    const x = 432 + (i % 3) * 196, y = 118 + Math.floor(i / 3) * 146;
    rr(ctx, x, y, 182, 132, 18, '#FFFFFF');
    ctx.fillStyle = col; ctx.fillRect(x, y + 18, 6, 96);
    text(ctx, lab, x + 22, y + 36, F(600, 22), '#4A5568');
    text(ctx, big, x + 22, y + 90, F(800, 52), col);
    if (small) { ctx.font = F(800, 52); const bw = ctx.measureText(big).width; text(ctx, small, x + 26 + bw, y + 98, F(700, 24), '#6B7A90'); }
  });
  rr(ctx, 432, 412, 574, 142, 18, '#FFFFFF');
  text(ctx, '✉  Parent meeting on Saturday', 454, 446, F(700, 24), NAVY);
  const bar = (y, lab, n, col) => {
    text(ctx, lab, 454, y + 14, F(600, 20), '#4A5568');
    rr(ctx, 600, y, 300, 28, 14, '#EDF1F7'); rr(ctx, 600, y, 300 * (n / 420), 28, 14, col);
    text(ctx, `${n}`, 990, y + 14, F(800, 22), col, 'right');
  };
  bar(476, 'Read', 268, BLUE);
  bar(514, 'Confirmed', 214, GREEN);
}

// ---------- Canteen face check-in device (School IoT) ----------
// A stylised outline only — never a real face.
export function drawKiosk(ctx, w, h, s) {
  ctx.fillStyle = '#0E1A3A'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = BLUE; ctx.fillRect(0, 0, w, 44);
  text(ctx, 'SchoolCare · Canteen', w / 2, 23, F(700, 22), '#FFFFFF', 'center');
  const cx = w / 2, cy = 200;
  const col = s.mode === 'ok' ? GREEN : s.mode === 'scan' ? '#7CF2B0' : 'rgba(255,255,255,0.55)';
  // head + shoulders outline
  ctx.strokeStyle = col; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(cx, cy - 20, 52, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy + 112, 92, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  // corner brackets
  const b = 104, L = 34;
  ctx.lineWidth = 8;
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    ctx.beginPath();
    ctx.moveTo(cx + sx * b, cy - 10 + sy * (b - L)); ctx.lineTo(cx + sx * b, cy - 10 + sy * b); ctx.lineTo(cx + sx * (b - L), cy - 10 + sy * b);
    ctx.stroke();
  }
  if (s.mode === 'scan') {
    const y = cy - 10 - b + 2 * b * s.k;
    ctx.fillStyle = 'rgba(124,242,176,0.85)'; ctx.fillRect(cx - b + 6, y - 3, 2 * b - 12, 6);
    text(ctx, 'Checking in…', cx, h - 78, F(700, 30), '#FFFFFF', 'center');
  } else if (s.mode === 'ok') {
    rr(ctx, 40, h - 128, w - 80, 96, 22, GREEN);
    text(ctx, '✓  Quan · Class 4A', cx, h - 96, F(800, 30), '#FFFFFF', 'center');
    text(ctx, 'Canteen check-in', cx, h - 58, F(600, 22), 'rgba(255,255,255,0.92)', 'center');
  } else {
    text(ctx, 'Look at the camera', cx, h - 78, F(600, 28), 'rgba(255,255,255,0.85)', 'center');
  }
}
