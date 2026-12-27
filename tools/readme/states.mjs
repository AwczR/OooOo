// Records the states reel: one continuous performance on a transparent canvas, motion after motion, ending where it began.
// node tools/readme/states.mjs [part/parts] [every]   — frames go to $OUT/reel-light and $OUT/reel-dark
import fs from 'fs'; import { chrome } from '../chrome.mjs';
const R = new URL('../../', import.meta.url), rd = f => fs.readFileSync(new URL(f, R), 'utf8'), [part = '0/1', step = 1] = process.argv.slice(2), every = +step, [me, parts] = part.split('/').map(Number), out = process.env.OUT || '/var/tmp/ooo-reel', FPS = 50;
// [motion, cut to the next one after this many seconds]. Without a number it plays to the end
const PLAN = [['wave'], ['listen', 2.2], ['think', 2.6], ['aha'], ['computer', 4], ['helpers', 4.4], ['read', 5], ['juggle'], ['snow', 5], ['shake-off'], ['rain', 5.6], ['new-year'], ['doze'], ['stretch']];
const code = ['src/ooo.js', 'src/draw.js'].map(rd).join('\n').replace(/^import .*$/gm, '').replace(/^export /gm, '');
const page = `${out}/reel-${me}.html`; for (const t of ['light', 'dark']) fs.mkdirSync(`${out}/reel-${t}`, { recursive: true });
fs.writeFileSync(page, `<meta charset="utf-8"><canvas width="960" height="612"></canvas><canvas width="960" height="612"></canvas><script>${code}
const ACTIONS = ${rd('actions/index.json')}, PLAN = ${JSON.stringify(PLAN)}, REST = { name: 'rest', steps: [{ for: 60, eyes: 'open', hands: 'rest', look: [0, 0], feel: 'soft' }] };
const o = new Ooo({ actions: ACTIONS, seed: 5, autonomy: false }), C = [...document.querySelectorAll('canvas')], INK = ['#1f2328', '#f0f6fc'];
const V = { view: [6.6, 4.2], cx: 0, cy: .85 }; o.signal('loud', 0); o.nextBlink = 3; o.play(REST, { when: 'now' });
let t = 0, i = -1, since = 0, over = false; const marks = [];
function next() { i++; since = 0; marks.push([PLAN[i]?.[0] ?? 'rest', +t.toFixed(2)]); o.play(i < PLAN.length ? PLAN[i][0] : REST); }
for (let k = 0; k < 120; k++) o.update(1 / 60);
function tick() { const dt = 1 / ${FPS}; t += dt; since += dt; o.signal('loud', .35 + .35 * Math.sin(t * 9) * Math.sin(t * 2.3)); if (i < 0 ? since > .5 : i < PLAN.length && since > .3 && (o.now.name === 'idle' || PLAN[i][1] && since > PLAN[i][1])) next(); o.update(dt); if (i >= PLAN.length && since > 1.2 && !o.parts.length) over = true; }
function shot() { return C.map((c, j) => { draw(c.getContext('2d'), c.width, c.height, o.frame(), { color: INK[j], ...V }); return c.toDataURL().split(',')[1]; }); }
</script>`);
const C = await chrome(); try { await C.open('file://' + page); let at = -1, n = me * every;
  for (; n < 4000; n += every * parts) { const r = await C.eval(`(() => { for (let k = ${at}; k < ${n} && !over; k++) tick(); return over ? null : shot(); })()`); if (!r) break; at = n; r.forEach((d, j) => fs.writeFileSync(`${out}/reel-${['light', 'dark'][j]}/${String(n / every).padStart(4, '0')}.png`, Buffer.from(d, 'base64'))); }
  if (!me) fs.writeFileSync(`${out}/marks`, await C.eval('t.toFixed(2) + " s  " + JSON.stringify(marks) + " snow left " + Math.max(...o.snow.ground, ...o.snow.head).toFixed(3)'));
} finally { await C.close(); }
