// Records the "takes you there" use case with the real engine: node tools/readme/case-guide.mjs [light|dark] [part/parts] [every]
// Steps the stage 1/50 s at a time in headless Chrome, one PNG per frame. encode-case-guide.sh turns them into GIFs.
import fs from 'fs'; import { chrome } from '../chrome.mjs';
const R = new URL('../../', import.meta.url), rd = f => fs.readFileSync(new URL(f, R), 'utf8'), [tone = 'light', part = '0/1', step = 1] = process.argv.slice(2), every = +step, out = process.env.OUT || '/var/tmp/ooo-hero', dir = `${out}/${tone}`, FPS = 50, [me, parts] = part.split('/').map(Number);
// The take is seeded, so several Chromes can each run all of it and shoot only their share of the frames
fs.mkdirSync(dir, { recursive: true });
const code = ['src/ooo.js', 'src/draw.js', 'ui/roam.js'].map(rd).join('\n').replace(/^import .*$/gm, '').replace(/^export /gm, '');
const page = `${out}/stage-${tone}-${me}.html`; fs.writeFileSync(page, rd('tools/readme/stage.html').replace('/*CODE*/', () => code).replace('/*ACTIONS*/[]', () => rd('actions/index.json')));
const C = await chrome(), errs = []; C.on(m => { if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception?.description); });
/** captureScreenshot sometimes waits for a repaint that never comes; the page is standing still, so just ask again */
const shot = async () => { let got; const all = []; while (!got) { all.push(C.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true }).then(r => { got ||= r.data; })); await Promise.race([...all, new Promise(r => setTimeout(r, 500))]); } return got; };
try {
  await C.send('Runtime.enable'); await C.send('Emulation.setDeviceMetricsOverride', { width: 720, height: 420, deviceScaleFactor: 2, mobile: false }); await C.open(`file://${page}#${tone}`);
  // An open screencast keeps Chrome painting. Without it captureScreenshot now and then waits forever for a repaint
  C.on(m => { if (m.method === 'Page.screencastFrame') C.send('Page.screencastFrameAck', { sessionId: m.params.sessionId }).catch(() => { }); }); await C.send('Page.startScreencast', { format: 'jpeg', quality: 10, maxWidth: 90 });
  await C.eval(`(async () => { await document.fonts.ready; for (let i = 0; i < 130; i++) await tick(1 / ${FPS}); take().then(() => over = true); })()`);
  // Skipped frames are stepped inside the page in one go. CSS animations (the row's tap) run on the wall clock, so set their time by hand
  let n = me * every, at = -1; for (; n < 900; n += every * parts) {
    const done = await C.eval(`(async () => { for (let i = ${at}; i < ${n} && !over; i++) { await tick(1 / ${FPS}); for (const a of document.getAnimations()) { a.pause(); a.t = (a.t ?? -20) + 20; a.currentTime = a.t; if (a.t > 340) a.finish(); } } return over; })()`); if (done) break; at = n;
    const data = await shot(); fs.writeFileSync(`${dir}/${String(n).padStart(4, '0')}.png`, Buffer.from(data, 'base64'));
  }
  console.log(tone, n, 'frames', (n / FPS).toFixed(2), 's'); if (errs.length) throw new Error(errs.join('\n'));
} finally { await C.close(); }
