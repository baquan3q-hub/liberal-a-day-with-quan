// Render the film (DURATION from day.js) frame-by-frame from the web scene (display.html?mode=film) and encode it with ffmpeg.
//   node scripts/capture.mjs                 -> film/output/_video.mp4 (DURATION × 30 frames, no audio)
//   node scripts/capture.mjs --at 3,20,50    -> film/review/t003.0.png ... (stills for review)
// Requires: `npm run build` first (serves dist/), Microsoft Edge, ffmpeg on PATH.
import { spawn } from 'node:child_process';
import { mkdirSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { preview } from 'vite';
import { DURATION } from '../src/data/day.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FILM_DIR = resolve(ROOT, '..', 'film');
const FPS = 30, W = 1920, H = 1080;
const EDGE = [
  process.env.CAPTURE_BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
].find((path) => path && existsSync(path));

const args = process.argv.slice(2);
const atIdx = args.indexOf('--at');
const AT = atIdx >= 0 ? args[atIdx + 1].split(',').map(Number) : null;
const fromIdx = args.indexOf('--frames');
const FRAMES = fromIdx >= 0 ? +args[fromIdx + 1] : DURATION * FPS;

if (!existsSync(resolve(ROOT, 'dist', 'display.html'))) { console.error('Run `npm run build` first.'); process.exit(1); }
if (!EDGE) { console.error('Install Microsoft Edge or set CAPTURE_BROWSER to a Chromium executable.'); process.exit(1); }

const server = await preview({ root: ROOT, preview: { port: 4179, strictPort: true, open: false }, logLevel: 'warn' });
const url = 'http://localhost:4179/display.html?mode=film';
const browser = await puppeteer.launch({
  executablePath: EDGE, headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--use-angle=d3d11', `--window-size=${W},${H}`, '--hide-scrollbars', '--mute-audio'],
  defaultViewport: { width: W, height: H, deviceScaleFactor: 1 },
});
const page = await browser.newPage();
page.on('console', (m) => { if (m.type() === 'error') console.log('[page]', m.text()); });
page.on('pageerror', (e) => console.log('[page error]', e.message));
await page.goto(url, { waitUntil: 'load' });
await page.waitForFunction('window.__ready === true', { timeout: 60000 });
const gl = await page.evaluate(() => {
  const c = document.createElement('canvas').getContext('webgl2');
  const ext = c && c.getExtension('WEBGL_debug_renderer_info');
  return ext ? c.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown';
});
console.log('GPU:', gl);

const shot = () => page.screenshot({ type: 'jpeg', quality: 95, optimizeForSpeed: true, captureBeyondViewport: false });

try {
  if (AT) {
    const out = resolve(FILM_DIR, 'review'); mkdirSync(out, { recursive: true });
    for (const t of AT) {
      await page.evaluate((x) => window.__seek(x), t);
      await page.screenshot({ path: resolve(out, `t${t.toFixed(1).padStart(5, '0')}.png`) });
      console.log('still', t);
    }
  } else {
    const out = resolve(FILM_DIR, 'output'); mkdirSync(out, { recursive: true });
    const file = resolve(out, '_video.mp4');
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-movflags', '+faststart', file],
      { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let f = 0; f < FRAMES; f++) {
      await page.evaluate((x) => window.__seek(x), f / FPS);
      const buf = await shot();
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      if (f % 150 === 0) {
        const el = (Date.now() - t0) / 1000;
        console.log(`frame ${f}/${FRAMES}  ${(f / FPS).toFixed(1)}s  elapsed ${el.toFixed(0)}s  eta ${f ? ((el / f) * (FRAMES - f)).toFixed(0) : '?'}s`);
      }
    }
    ff.stdin.end();
    await new Promise((r) => ff.on('close', r));
    console.log('video ->', file);
  }
} finally {
  await browser.close();
  await new Promise((r) => server.httpServer.close(r));
}
