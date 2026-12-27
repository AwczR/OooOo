// 画法：全部用同一种墨，没有描边。前后两样东西重叠的地方反色；眼睛是身体上的洞。
const TURN = Math.PI * 2, mix = (a, b, k) => a + (b - a) * k, ease = (x, a = 0, b = 1) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, frac = x => x - Math.floor(x);
let pad;
function scratch(w, h) { pad ||= typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(1, 1) : document.createElement('canvas'); if (pad.width < w || pad.height < h) { pad.width = Math.max(pad.width, w); pad.height = Math.max(pad.height, h); } const c = pad.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, h); return c; }
function blob(c, e) { c.beginPath(); c.ellipse(e.x, e.y, Math.max(0, e.rx), Math.max(0, e.ry), -e.tilt, 0, TURN); c.fill(); }

/** 眼睛是一笔：睁着是椭圆；笑和闭眼是一道两头圆的弧线。中间状态沿着这一笔连续变过去 */
function eye(c, e) {
  const bend = ease(Math.abs(e.curve), 0, .6), bar = Math.max(bend, ease(1 - e.ry / e.rx, .25, .7)), L = mix(e.rx, e.size, bend), T = mix(e.ry, e.size * .25, bend), R = Math.min(L, T), b = e.curve * L * .8, N = 22, up = [], dn = [];
  for (let i = 0; i <= N; i++) { const u = -Math.cos(Math.PI * i / N), x = u * L, in_ = Math.max(0, Math.abs(x) - (L - R)), t = mix(T * Math.sqrt(1 - u * u), Math.sqrt(Math.max(0, R * R - in_ * in_)), bar), y = b * (.5 - u * u), s = -2 * b * u / L, n = Math.hypot(1, s); up.push([x - s / n * t, y + t / n]); dn.unshift([x + s / n * t, y - t / n]); }
  c.save(); c.translate(e.x, e.y); c.rotate(-e.tilt); c.beginPath(); for (const p of up.concat(dn)) c.lineTo(...p); c.closePath(); c.fill(); c.restore();
}
const GUST = Array.from({ length: 41 }, (_, i) => { const s = i / 40; if (s < .55) return [s / .55 * 1.5, .06 * Math.sin(s * 9)]; const q = (s - .55) / .45, a = -Math.PI / 2 + q * 4.6, r = .34 * (1 - .5 * q); return [1.5 + Math.cos(a) * r, .34 + Math.sin(a) * r]; });
/** 小东西。px 是一个像素有多宽 */
function thing(c, p, px) {
  const pop = Math.min(1, p.age * 12 + .2, p.left * 5);
  if (p.shape === 'streak') { if (!p.trail) return; const [mx, my, tx, ty] = p.trail, w = Math.max(px * .7, p.r * (1 - .6 * p.t * p.t)) * Math.min(1, p.left * 8), dx = p.x - tx, dy = p.y - ty, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w, ny = dx / l * w; c.beginPath(); c.arc(p.x, p.y, w, 0, TURN); c.fill(); c.beginPath(); c.moveTo(p.x + nx, p.y + ny); c.quadraticCurveTo(mx + nx * .6, my + ny * .6, tx, ty); c.quadraticCurveTo(mx - nx * .6, my - ny * .6, p.x - nx, p.y - ny); c.fill(); return; }
  if (p.shape === 'cloud') { const g = p.r * (.35 + .65 * (1 - (1 - Math.min(1, p.t * 1.6)) ** 3)); for (let i = 0; i < 7; i++) { const s = frac(p.seed * 7.3 + i * .618), a = i / 6 * TURN, far = i === 6 ? 0 : 1, q = (.5 + .28 * s) * (1 - ease(p.t, .25 + .4 * s, .7 + .3 * s)); if (q > .02) { c.beginPath(); c.arc(p.x + Math.cos(a) * g * .85 * far, p.y + Math.sin(a) * g * .5 * far + g * .12 * s, g * q, 0, TURN); c.fill(); } } return; }
  if (p.shape === 'mini') { const r = p.r * Math.min(1, p.age * 6 + .1), d = Math.sign(p.vx), dot = (x, y, q) => { c.beginPath(); c.arc(p.x + x * r, p.y + y * r, q * r, 0, TURN); c.fill(); }; dot(0, 0, 1); for (const s of [-1, 1]) dot(s * 1.3, -.4 - p.vy * .07, .26); c.globalCompositeOperation = 'destination-out'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(p.x + (s * .28 + d * .25) * r, p.y + .2 * r, .13 * r, .18 * r, 0, 0, TURN); c.fill(); } c.globalCompositeOperation = 'source-over'; return; }
  if (p.shape === 'splash') { const w = p.r * (1 + 2.5 * p.t); c.beginPath(); c.ellipse(p.x, p.y + p.r * .2, w, p.r * .5 * (1 - p.t), 0, 0, TURN); c.fill(); return; }
  c.save(); c.translate(p.x, p.y); c.rotate(p.shape === 'drop' ? Math.atan2(p.vy, p.vx) : p.a); const z = p.r * (p.shape === 'flake' || p.shape === 'gust' ? 1 : pop); c.scale(z, z); px /= z || 1; c.beginPath();
  if (p.shape === 'flake') { const rich = p.r > .11; c.lineWidth = Math.max(rich ? .15 : .24, px * 1.1); for (let i = 0; i < 6; i++) { const C = Math.cos(i * TURN / 6), S = Math.sin(i * TURN / 6), at = (x, y) => [x * C - y * S, x * S + y * C]; c.moveTo(0, 0); c.lineTo(...at(1, 0)); if (rich) for (const [o, l] of p.seed < .5 ? [[.5, .34]] : [[.38, .26], [.66, .24]]) { c.moveTo(...at(o + l * .6, l * .8)); c.lineTo(...at(o, 0)); c.lineTo(...at(o + l * .6, -l * .8)); } } c.stroke(); }
  else if (p.shape === 'clump') { for (let i = 0; i < 9; i++) { const a = i / 9 * TURN, q = .72 + .5 * frac(p.seed * 91 + i * .414 * 3); c.lineTo(Math.cos(a) * q * 1.15, Math.sin(a) * q * .85); } c.closePath(); c.fill(); c.lineWidth = .25; c.stroke(); }
  else if (p.shape === 'drop') { c.arc(0, 0, 1, -Math.PI * .6, Math.PI * .6); c.quadraticCurveTo(-1.2, .5, -3, 0); c.quadraticCurveTo(-1.2, -.5, Math.cos(Math.PI * .6), -Math.sin(Math.PI * .6)); c.fill(); }
  else if (p.shape === 'star') { const q = .6 + .4 * Math.sin(p.age * 45 + p.seed * 9); for (let i = 0; i < 8; i++) { const a = i * TURN / 8, l = i % 2 ? .2 : i % 4 ? 1.1 * q : q; c.lineTo(Math.cos(a) * l, Math.sin(a) * l); } c.closePath(); c.fill(); }
  else if (p.shape === 'gust') { const a = Math.floor(ease(p.t, .35, 1) * 40), b = Math.ceil(ease(p.t, 0, .5) * 40), up = p.kind === 2 ? -1 : 1; c.lineWidth = Math.max(.1 * (1 - .4 * p.t), px); for (let i = a; i <= b; i++) p.kind === 1 ? c.lineTo(i / 40 * 2.1, .05 * Math.sin(i / 7)) : c.lineTo(GUST[i][0], GUST[i][1] * up); if (b > a) c.stroke(); }
  else if (p.shape === 'heart') { c.moveTo(0, -.9); c.bezierCurveTo(-1.6, .2, -.9, 1.3, 0, .5); c.bezierCurveTo(.9, 1.3, 1.6, .2, 0, -.9); c.fill(); }
  else if (p.shape === 'note') { c.ellipse(-.3, -.7, .42, .32, .3, 0, 7); c.fill(); c.lineWidth = .2; c.beginPath(); c.moveTo(.06, -.65); c.lineTo(.06, .9); c.bezierCurveTo(.12, .5, .75, .45, .5, -.1); c.stroke(); }
  else if (p.shape === 'ask') { c.lineWidth = .29; c.arc(0, .47, .46, 2.95, -.85, true); c.bezierCurveTo(.19, .02, 0, -.06, 0, -.3); c.stroke(); c.beginPath(); c.arc(0, -.8, .19, 0, TURN); c.fill(); }
  else if (p.shape === 'bang') { c.arc(0, .78, .21, -.09, Math.PI + .09); c.lineTo(-.11, -.24); c.arc(0, -.24, .11, Math.PI + .09, -.09); c.closePath(); c.fill(); c.beginPath(); c.arc(0, -.78, .2, 0, TURN); c.fill(); }
  else if (p.shape === 'z') { c.lineWidth = .32; c.moveTo(-.62, .7); c.lineTo(.62, .7); c.lineTo(-.62, -.7); c.lineTo(.62, -.7); c.stroke(); }
  c.restore();
}
/** 积雪：贴着头顶或地面的一道厚薄不匀的边；gap 让头上的雪和身体分得开 */
function mound(c, pts, gap) {
  const h = p => Math.max(0, p[4] - .012), top = Math.max(...pts.map(h)); if (top <= 0) return; const g = Math.min(gap, top); c.beginPath();
  for (const p of pts) c.lineTo(p[0] + p[2] * (g + h(p)), p[1] + p[3] * (g + h(p))); for (const p of [...pts].reverse()) c.lineTo(p[0] + p[2] * g, p[1] + p[3] * g); c.closePath(); c.fill();
}
const PATHS = new Map(), path = d => PATHS.get(d) || (PATHS.set(d, new Path2D(d)), PATHS.get(d));
function prop(c, p) {
  c.save(); c.translate(p.x, p.y); c.rotate(-p.a);
  for (const s of p.shapes) { c.save(); c.scale(p.s * p.sx || 1e-4, p.s); c.globalCompositeOperation = s.cut ? 'destination-out' : 'source-over'; c.beginPath(); let line = false;
    if (s.dot) c.arc(s.dot[0], s.dot[1], s.dot[2], 0, 7); else if (s.bar) { const [x, y, w, h, r = 0] = s.bar; c.roundRect(x, y, w, h, r); }
    else if (s.path) { if (s.w) { c.lineWidth = s.w; c.stroke(path(s.path)); } else c.fill(path(s.path)); c.restore(); continue; } else if (s.sand) { sand(c, p.v); c.restore(); continue; }
    else if (s.poly) { s.poly.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.closePath(); } else if (s.line) { s.line.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); line = true; } else if (s.ring) { c.arc(s.ring[0], s.ring[1], s.ring[2], 0, 7); line = true; }
    c.restore(); c.globalCompositeOperation = s.cut ? 'destination-out' : 'source-over'; if (line) { c.lineWidth = (s.w || .1) * p.s; c.stroke(); } else c.fill(); c.globalCompositeOperation = 'source-over'; }
  c.restore();
}
/** 沙漏，中心在原点，高约 1.2；v 从 0 到 1 是上面的沙漏到下面 */
function sand(c, v) {
  const bulb = k => { c.moveTo(-.29, .5 * k); c.bezierCurveTo(-.29, .2 * k, -.035, .14 * k, -.035, 0); c.lineTo(.035, 0); c.bezierCurveTo(.035, .14 * k, .29, .2 * k, .29, .5 * k); c.closePath(); }, top = .42 * Math.sqrt(Math.max(0, 1 - v)), low = .4 * (1 - Math.sqrt(Math.max(0, 1 - v * .92)));
  c.beginPath(); c.roundRect(-.4, .5, .8, .11, .04); c.roundRect(-.4, -.61, .8, .11, .04); c.fill(); c.lineWidth = .045; c.beginPath(); bulb(1); bulb(-1); c.stroke();
  c.save(); c.beginPath(); bulb(1); c.clip(); c.beginPath(); c.moveTo(-.4, 0); c.lineTo(-.4, top + .02); c.quadraticCurveTo(0, top - .07 * Math.min(1, v * 8), .4, top + .02); c.lineTo(.4, 0); c.fill(); c.restore();
  c.save(); c.beginPath(); bulb(-1); c.clip(); c.beginPath(); c.moveTo(-.4, -.55); c.lineTo(-.4, -.5 + low * .75); c.quadraticCurveTo(0, -.5 + low * 1.5, .4, -.5 + low * .75); c.lineTo(.4, -.55); c.fill(); c.restore();
  if (v > .005 && v < .995) { c.lineWidth = .03; c.beginPath(); c.moveTo(0, .05); c.lineTo(0, -.48); c.stroke(); }
}
/** 画布上的点（像素）对应世界里的哪里；参数要和 draw 一样 */
export function toWorld(W, H, x, y, { view = [6.6, 5], cx = 0, cy = .55 } = {}) { const k = Math.min(W / view[0], H / view[1]); return [(x - W / 2) / k + cx, (H / 2 - y) / k + cy]; }
/** ctx 是已经按设备像素铺好的画布（没有变换）；view 决定世界怎么放进去 */
export function draw(ctx, W, H, f, { color = '#111', view = [6.6, 5], cx = 0, cy = .55 } = {}) {
  const k = Math.min(W / view[0], H / view[1]), set = c => { c.setTransform(k, 0, 0, -k, W / 2 - cx * k, H / 2 + cy * k); c.fillStyle = c.strokeStyle = color; c.lineCap = c.lineJoin = 'round'; };
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; set(ctx);
  // 每一层先各自连成一片，再和已经画好的反色叠起来；同一层里的东西互相不反色
  const layer = fn => { const c = scratch(W, H); set(c); fn(c); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'xor'; ctx.drawImage(c.canvas, 0, 0, W, H, 0, 0, W, H); set(ctx); };
  blob(ctx, f.body); ctx.globalCompositeOperation = 'destination-out'; for (const e of f.eyes) eye(ctx, e); if (f.mouth.rx > .01) blob(ctx, f.mouth);
  if (f.parts.length || f.snow.head.some(p => p[4] > .012) || f.snow.ground.some(p => p[4] > .012)) layer(c => { for (const p of f.parts) thing(c, p, 1 / k); mound(c, f.snow.ground, 0); mound(c, f.snow.head, Math.max(.045, 1.2 / k)); });
  if (f.props.some(p => p.s > .01)) layer(c => { for (const p of f.props) if (p.s > .01) prop(c, p); });
  ctx.globalCompositeOperation = 'xor'; ctx.beginPath(); for (const h of f.hands) { ctx.moveTo(h.x + h.rx, h.y); ctx.arc(h.x, h.y, h.rx, 0, TURN); } ctx.fill(); ctx.globalCompositeOperation = 'source-over';
  if (f.dark.v > .002) { ctx.globalCompositeOperation = 'xor'; ctx.beginPath(); ctx.arc(f.dark.x, f.dark.y, f.dark.v * (W + H) / k, 0, TURN); ctx.fill(); } // 关灯：黑白对调，从灯那里漫开
  ctx.restore();
}
