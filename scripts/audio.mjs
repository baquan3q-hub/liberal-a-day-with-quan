// Build the instrumental soundtrack (length = DURATION from day.js) and mux it with the rendered video.
//   node scripts/audio.mjs   -> film/output/_audio.wav + film/output/Liberal_A_Day_with_Quan_<DURATION>s.mp4
// Music: clean-tech logo intro (0–9 s), then one long corporate track played once (no loop), crossfading into
// a funky track for the last 26 s (summary + end card); its own fade-out lands on the final seconds so the film loops cleanly.
// SFX on the timeline: soft pop when each step card appears, whoosh at chapter changes, a short reader beep on each
// card tap and on the canteen face check-in, a soft tick as each notice icon flies out (synthesised sine,
// no extra files), chime on the end card.
// Loudness: EBU R128, −16 LUFS integrated, true peak ≤ −1 dBTP. Music fades out at the end so the loop restarts cleanly.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STEPS, CHAPTERS, DURATION, SUMMARY_T0, END_T0, TAPS, FACE, flyLaunches } from '../src/data/day.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SND = resolve(ROOT, '..', 'Sound and Music');
const OUT = resolve(ROOT, '..', 'film', 'output');
mkdirSync(OUT, { recursive: true });

const F = {
  intro: resolve(SND, 'Sound_Intro and background', 'vadim_makes_sound-clean-tech-logo-intro-550965.mp3'),
  bed: resolve(SND, 'Sound_Intro and background', 'atlasaudio-upbeat-corporate-636762.mp3'),  // 187.9 s, −14.1 LUFS
  outro: resolve(SND, 'Sound_Intro and background', 'prettyjohn1-funk-funky-music_32sec-483398.mp3'), // 32 s, −8.8 LUFS
  pop: resolve(SND, 'SoundEffect_SFX', 'universfield-bubble-pop-02-293341.mp3'),
  whoosh: resolve(SND, 'SoundEffect_SFX', 'whoosh-sfx.mp3'),
  chime: resolve(SND, 'SoundEffect_SFX', 'apple-pay-sound-effect-original.mp3'),
};
for (const [k, f] of Object.entries(F)) if (!existsSync(f)) { console.error(`Missing ${k}: ${f}`); process.exit(1); }

// seconds: the bed enters under the intro sting's fade; the outro track takes over at OUTRO_AT with an XF-long crossfade.
// Gains bring both tracks to about −24 LUFS so the SFX stay on top and the handover has no jump in level.
const BED_START = 8.6, OUTRO_AT = DURATION - 26, XF = 6, BED_GAIN = 0.32, OUTRO_GAIN = 0.175;
const inputs = [], filters = [], mixLabels = [];
let nIn = 0;
const add = (file) => { inputs.push('-i', file); return nIn++; };
const addLavfi = (expr) => { inputs.push('-f', 'lavfi', '-i', expr); return nIn++; };
const ms = (s) => Math.round(s * 1000);

// 1) intro sting, fade out under the first chapter
{
  const i = add(F.intro);
  filters.push(`[${i}:a]atrim=0:9.2,afade=t=out:st=7.8:d=1.4,volume=1.0[intro]`);
  mixLabels.push('[intro]');
}
// 2) one continuous bed: corporate track from BED_START, crossfaded into the funky outro, faded out at the very end
const bedI = add(F.bed), outI = add(F.outro);
const bedLen = OUTRO_AT + XF - BED_START, outLen = DURATION - OUTRO_AT;
filters.push(`[${bedI}:a]atrim=0:${bedLen.toFixed(3)},asetpts=PTS-STARTPTS,aformat=sample_rates=48000:channel_layouts=stereo,volume=${BED_GAIN},afade=t=in:d=1.2,afade=t=out:st=${(bedLen - XF).toFixed(3)}:d=${XF}:curve=qsin,adelay=${ms(BED_START)}|${ms(BED_START)}[bedA]`);
filters.push(`[${outI}:a]atrim=0:${outLen.toFixed(3)},asetpts=PTS-STARTPTS,aformat=sample_rates=48000:channel_layouts=stereo,volume=${OUTRO_GAIN},afade=t=in:d=${XF}:curve=qsin,afade=t=out:st=${(outLen - 1.6).toFixed(3)}:d=1.4,adelay=${ms(OUTRO_AT)}|${ms(OUTRO_AT)}[bedB]`);
filters.push(`[bedA][bedB]amix=inputs=2:normalize=0[bed]`);
mixLabels.push('[bed]');

// 3) SFX
const sfx = (file, times, vol, tag) => {
  const i = add(file);
  filters.push(`[${i}:a]asplit=${times.length}${times.map((_, k) => `[${tag}s${k}]`).join('')}`);
  times.forEach((t, k) => {
    filters.push(`[${tag}s${k}]volume=${vol},adelay=${ms(t)}|${ms(t)}[${tag}${k}]`);
    mixLabels.push(`[${tag}${k}]`);
  });
};
sfx(F.pop, STEPS.map((s) => s.t0 + 0.15), 0.45, 'pop');
sfx(F.whoosh, [...CHAPTERS.map((c) => c.t0 - 0.35), SUMMARY_T0 - 0.35], 0.35, 'wh');
sfx(F.chime, [END_T0 + 0.2], 0.5, 'ch');
// synthesised blips: one sine source split to every time
const blips = (freq, dur, times, vol, tag) => {
  const i = addLavfi(`sine=frequency=${freq}:sample_rate=48000:duration=${dur}`);
  filters.push(`[${i}:a]afade=t=out:st=${(dur * 0.35).toFixed(3)}:d=${(dur * 0.6).toFixed(3)},aformat=channel_layouts=stereo,asplit=${times.length}${times.map((_, k) => `[${tag}s${k}]`).join('')}`);
  times.forEach((t, k) => { filters.push(`[${tag}s${k}]volume=${vol},adelay=${ms(t)}|${ms(t)}[${tag}${k}]`); mixLabels.push(`[${tag}${k}]`); });
};
// reader beeps: card taps and the canteen face check-in (day.js TAPS, FACE.ok)
blips(1760, 0.16, [...TAPS.map((x) => x.t), FACE.ok[0]], 0.22, 'bp');
// a very soft tick as each notice icon leaves the school office (day.js flyLaunches)
blips(2640, 0.07, STEPS.flatMap(flyLaunches).map((x) => x.t), 0.12, 'tk');

filters.push(`${mixLabels.join('')}amix=inputs=${mixLabels.length}:normalize=0,atrim=0:${DURATION},apad=whole_dur=${DURATION},aformat=sample_rates=48000:channel_layouts=stereo[mix]`);

const wav = resolve(OUT, '_audio_raw.wav');
const run = (args, label) => {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-y', ...args], { encoding: 'utf8', maxBuffer: 64 << 20 });
  if (r.status !== 0) { console.error(`${label} failed:\n${r.stderr.slice(-3000)}`); process.exit(1); }
  return r.stderr;
};
run([...inputs, '-filter_complex', filters.join(';'), '-map', '[mix]', '-c:a', 'pcm_s24le', wav], 'mix');

// two-pass loudnorm to −16 LUFS / −1 dBTP
const pass1 = run(['-i', wav, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], 'loudnorm pass 1');
const m = JSON.parse(pass1.slice(pass1.lastIndexOf('{'), pass1.lastIndexOf('}') + 1));
const norm = resolve(OUT, '_audio.wav');
run(['-i', wav, '-af', `loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true,aresample=48000`, '-t', String(DURATION), '-c:a', 'pcm_s24le', norm], 'loudnorm pass 2');
console.log(`audio: ${norm}`);

const video = resolve(OUT, '_video.mp4');
if (!existsSync(video)) { console.log('No _video.mp4 yet — run `npm run film:frames` first, then this script again to mux.'); process.exit(0); }
const final = resolve(OUT, `Liberal_A_Day_with_Quan_${DURATION}s.mp4`);
run(['-i', video, '-i', norm, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-t', String(DURATION), '-movflags', '+faststart', final], 'mux');
console.log(`film: ${final}`);
