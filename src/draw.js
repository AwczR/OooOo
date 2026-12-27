// 画法：全部用同一种墨，没有描边。眼睛是身体上的洞；前面的东西挡住后面的东西时，中间留一道细缝。
const SHAPES = {
  z: [[-.8, .8, .8, .8, -.8, -.8, .8, -.8]], bang: [[0, 1, 0, -.15], [0, -.85, 0, -.86]], ask: [[-.55, .5, -.45, .9, 0, 1.05, .5, .85, .55, .4, .1, .05, 0, -.25], [0, -.85, 0, -.86]],
};
let pad;
function scratch(w, h) { pad ||= typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(1, 1) : document.createElement('canvas'); if (pad.width < w || pad.height < h) { pad.width = Math.max(pad.width, w); pad.height = Math.max(pad.height, h); } const c = pad.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, h); return c; }
function blob(c, e) { c.beginPath(); c.ellipse(e.x, e.y, Math.max(0, e.rx), Math.max(0, e.ry), -e.tilt, 0, Math.PI * 2); c.fill(); }
function glyph(c, p) {
  if (!p.shape) { c.beginPath(); c.arc(p.x, p.y, Math.max(0, p.r), 0, Math.PI * 2); return c.fill(); }
  c.save(); c.translate(p.x, p.y); c.scale(p.r, p.r); c.beginPath();
  if (p.shape === 'heart') { c.moveTo(0, -.9); c.bezierCurveTo(-1.6, .2, -.9, 1.3, 0, .5); c.bezierCurveTo(.9, 1.3, 1.6, .2, 0, -.9); c.fill(); }
  else if (p.shape === 'note') { c.ellipse(-.3, -.7, .42, .32, .3, 0, 7); c.fill(); c.lineWidth = .2; c.beginPath(); c.moveTo(.06, -.65); c.lineTo(.06, .9); c.lineTo(.65, .5); c.stroke(); }
  else { c.lineWidth = .42; for (const l of SHAPES[p.shape] || []) { c.moveTo(l[0], l[1]); for (let i = 2; i < l.length; i += 2) c.lineTo(l[i], l[i + 1]); } c.stroke(); }
  c.restore();
}
function prop(c, p) {
  c.save(); c.translate(p.x, p.y); c.scale(p.grow === 'up' ? 1 : p.s, p.s);
  for (const s of p.shapes) { c.globalCompositeOperation = s.cut ? 'destination-out' : 'source-over'; c.beginPath();
    if (s.dot) { c.arc(s.dot[0], s.dot[1], s.dot[2], 0, 7); c.fill(); } else if (s.bar) { const [x, y, w, h, r = 0] = s.bar; c.roundRect(x, y, w, h, r); c.fill(); }
    else if (s.poly) { s.poly.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.closePath(); c.fill(); } else if (s.line) { s.line.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.lineWidth = s.w || .1; c.stroke(); } else if (s.ring) { c.arc(s.ring[0], s.ring[1], s.ring[2], 0, 7); c.lineWidth = s.w || .1; c.stroke(); } }
  c.restore();
}
/** ctx 是已经按设备像素铺好的画布（没有变换）；view 决定世界怎么放进去；gap 是前后之间那道缝的宽度 */
export function draw(ctx, W, H, f, { color = '#111', view = [6.6, 5], cx = 0, cy = .55, gap = .075 } = {}) {
  const k = Math.min(W / view[0], H / view[1]), g = Math.max(gap, 1.2 / k), set = c => { c.setTransform(k, 0, 0, -k, W / 2 - cx * k, H / 2 + cy * k); c.fillStyle = c.strokeStyle = color; c.lineCap = c.lineJoin = 'round'; };
  const grow = e => ({ ...e, rx: e.rx + g, ry: e.ry + g }), cut = fn => { ctx.globalCompositeOperation = 'destination-out'; fn(); ctx.globalCompositeOperation = 'source-over'; };
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; set(ctx);
  for (const p of f.parts) glyph(ctx, p);
  cut(() => blob(ctx, { ...f.body, rx: f.body.rx + g * .5, ry: f.body.ry + g * .5 })); blob(ctx, f.body);
  // 眼睛：一个洞；curve 把洞盖掉一块，成了弯弯的笑眼或闭着的眼
  const c = scratch(W, H); set(c); for (const e of f.eyes) { blob(c, e); if (Math.abs(e.curve) > .03) { const a = Math.abs(e.curve), d = Math.sign(e.curve) * e.ry * (2.1 - 1.55 * a), m = { x: e.x - Math.sin(e.tilt) * d, y: e.y - Math.cos(e.tilt) * d, rx: e.rx * (1 + .12 * a), ry: e.ry * 1.05, tilt: e.tilt }; c.globalCompositeOperation = 'destination-out'; blob(c, m); c.globalCompositeOperation = 'source-over'; } }
  ctx.setTransform(1, 0, 0, 1, 0, 0); cut(() => ctx.drawImage(c.canvas, 0, 0, W, H, 0, 0, W, H)); set(ctx);
  for (const p of f.props) if (p.s > .01) { const c = scratch(W, H); set(c); prop(c, p); ctx.setTransform(1, 0, 0, 1, 0, 0); cut(() => { for (let i = 0; i < 8; i++) ctx.drawImage(c.canvas, 0, 0, W, H, Math.cos(i * .785) * g * k, Math.sin(i * .785) * g * k, W, H); }); ctx.drawImage(c.canvas, 0, 0, W, H, 0, 0, W, H); set(ctx); }
  for (const h of f.hands) { cut(() => blob(ctx, grow(h))); blob(ctx, h); }
  ctx.restore();
}
