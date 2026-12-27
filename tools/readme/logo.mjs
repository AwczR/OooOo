// Writes logo-light.svg and logo-dark.svg: the character at rest, straight from the engine's own numbers
import fs from 'fs'; import { Ooo } from '../../src/ooo.js';
const o = new Ooo({ seed: 1, autonomy: false, actions: [{ name: 'idle', steps: [{ for: 60, eyes: 'open', hands: 'rest', look: [0, 0] }] }] }); o.nextBlink = 99; for (let i = 0; i < 240; i++) o.update(1 / 60);
const f = o.frame(), K = 100, n = v => +(v * K).toFixed(1), pad = .06, xs = f.hands.map(h => Math.abs(h.x) + h.rx), w = Math.max(...xs) + pad, H = 2 + pad * 2, cx = w, cy = 1 + pad;
const ell = (x, y, a, b) => `M${n(cx + x - a)} ${n(cy - y)}a${n(a)} ${n(b)} 0 1 0 ${n(2 * a)} 0a${n(a)} ${n(b)} 0 1 0 ${n(-2 * a)} 0z`, side = Math.abs(f.hands[1].x), hy = f.hands[1].y, ex = Math.abs(f.eyes[1].x), e = f.eyes[1];
const d = ell(0, 0, 1, 1) + [-1, 1].map(s => ell(s * ex, e.y, e.rx, e.ry)).join('') + [-1, 1].map(s => ell(s * side, hy, f.hands[1].rx, f.hands[1].ry)).join('');
for (const [t, ink] of [['light', '#1f2328'], ['dark', '#f0f6fc']]) fs.writeFileSync((process.env.DEST ? process.env.DEST + '/' : new URL('../../docs/readme/', import.meta.url).pathname) + `logo-${t}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(w * 2)} ${n(H)}" role="img" aria-label="OooOo"><path fill="${ink}" fill-rule="evenodd" d="${d}"/></svg>\n`);
