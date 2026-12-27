// 在界面里到处走：甩手、跳、直线三种走法，水滴一样粘住边，拉得动的帘子，跑腿的小人。单位是屏幕像素，y 向下。
import { Ooo } from '../src/ooo.js';
import { draw, thing } from '../src/draw.js';

const lim = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = w => w * w * (.5 * (3 - 2 * w) + .5 * w * (w * (6 * w - 15) + 10)), hyp = Math.hypot, STOP = Symbol('换了别的事');
/** 目标元素半路没了就用它最后的位置 */
const kept = f => { let v = f(); const g = () => v = f() || v || [0, 0, 0, -1]; return f.bare ? Object.assign(g, { bare: true }) : g; };

/** 一条能被拉弯的竖边。hold 是手现在把它拉到哪，rest 是松手以后该停在哪；离手越远的地方跟得越慢 */
export class Curtain {
  constructor(x, n = 18) { this.pts = Array.from({ length: n }, () => ({ v: x, d: 0 })); this.rest = x; this.hold = null; this.gy = 0; this.H = 600; }
  jump(x) { this.rest = x; this.hold = null; for (const p of this.pts) { p.v = x; p.d = 0; } }
  get still() { return this.hold == null && this.pts.every(p => Math.abs(p.v - this.rest) < .25 && Math.abs(p.d) < 6); }
  at(y) { const n = this.pts.length - 1, u = lim(y / this.H, 0, 1) * n, i = Math.min(n - 1, Math.floor(u)); return this.pts[i].v + (this.pts[i + 1].v - this.pts[i].v) * (u - i); }
  step(dt) {
    const n = this.pts.length, held = this.hold != null, goal = held ? this.hold : this.rest, m = Math.max(1, Math.ceil(dt * 480)), h = dt / m;
    for (let s = 0; s < m; s++) { const old = this.pts.map(p => p.v); this.pts.forEach((p, i) => {
      const far = Math.abs(i / (n - 1) * this.H - this.gy), w = 6.283 * (held ? 3.4 + 22 * Math.exp(-far / 60) : 3.5 - .9 * Math.min(1, far / this.H)), z = held ? .8 : .68, near = ((old[i - 1] ?? old[i]) + (old[i + 1] ?? old[i])) / 2 - old[i];
      p.d += (w * w * (goal - p.v) + 900 * near - 2 * z * w * p.d) * h; p.v += p.d * h; }); }
  }
  /** 边的曲线，从上到下 */
  line() { const q = this.pts, n = q.length - 1, y = i => +(i / n * this.H).toFixed(1); let s = ''; for (let i = 1; i < n; i++) s += `Q${q[i].v.toFixed(1)} ${y(i)} ${((q[i].v + q[i + 1].v) / 2).toFixed(1)} ${+((y(i) + y(i + 1)) / 2).toFixed(1)}`; return `${q[0].v.toFixed(1)} 0${s}L${q[n].v.toFixed(1)} ${this.H}`; }
}

/** 圆（半径 r，圆心离边 d）和一条直边之间的脖子：两侧各一个外切圆角，m 是脖子最细处的半宽 */
function neck(c, X, Y, nx, ny, r, d, m) {
  const q = r + d - m, D = q * q - (m * m - r * r + d * d); if (D < 0 || m <= 0) return; const rho = q - Math.sqrt(D), s = m + rho; if (rho <= 0) return;
  const at = (t, n) => c.lineTo(X - ny * t + nx * n, Y + nx * t + ny * n), a0 = -Math.PI / 2, a1 = Math.atan2(d - rho, s), N = 12; c.beginPath();
  for (let i = 0; i <= N; i++) { const a = a0 + (a1 - a0) * i / N; at(-s + Math.cos(a) * rho, rho + Math.sin(a) * rho); }
  for (let i = N; i >= 0; i--) { const a = a0 + (a1 - a0) * i / N; at(s - Math.cos(a) * rho, rho + Math.sin(a) * rho); }
  c.closePath(); c.fill();
}

export class Roam {
  /** o: canvas, actions, k（身体半径，像素）, ledges()（能站的边：[{el, x0, x1, y}]）, home()（家：[x, y]）；each(dt) 每帧叫一次；small 为真时画布平时只有它那么大。返回位置的函数带 bare 标记的，脚下没有看得见的边 */
  constructor(o) {
    Object.assign(this, { k: 18, style: 'swing', rate: 1, ink: '#fff', time: 0, foot: [0, 0], vel: [0, 0], job: 0, waits: [], trips: [null, null], wets: [], bumps: [], minis: [], ceil: () => 0, curtains: new Set(), old: [], view: [0, 0, 0, 0], each: () => { }, small: false, auto: true, until: 0, raf: 0 }, o);
    this.o = new Ooo({ actions: o.actions, autonomy: this.auto }); this.lean = { v: 0, d: 0 }; this.where = this.home; this.foot = [...this.home()]; this.sync(); this.o.at = [...this.o.base]; for (const h of this.o.hands) h.q = [h.q[0] + this.o.base[0], h.q[1] + this.o.base[1]];
    this.step_ = { r: () => this.o.S?.ry * this.k || this.k, c: () => this.mid(), G: 12, M: .2 }; if (!this.home.bare) this.stick(this.step_, this.floor(this.home)); this.size();
  }
  size() { this.dpr = Math.min(2, devicePixelRatio || 1); this.view = [0, 0, 0, 0]; }
  /** 画布盖住屏幕上的哪一块。歇着时只有它那么大，跑起来才铺满 */
  frameTo(v) { if (v.every((x, i) => x === this.view[i])) return; const c = this.canvas, d = this.dpr; this.view = v; c.width = Math.round(v[2] * d); c.height = Math.round(v[3] * d); c.style.cssText = `left:${v[0]}px;top:${v[1]}px;width:${v[2]}px;height:${v[3]}px`; this.old = []; }

  // —— 有事才转，没事停在最后一帧 ——
  /** 手还没回到身边：这时不能停画，不然就定在半路上 */
  get astray() { return this.o.hands.some(h => !h.pin && hyp(...h.e) > .6); }
  get busy() { return !!(this.flight || this.mode || this.waits.length || this.bumps.length || this.held || this.minis.length || Math.abs(this.lean.v) > .003 || [...this.curtains].some(c => !c.still)); }
  wake(s = .6) { this.until = Math.max(this.until, performance.now() + s * 1000 / this.rate); if (this.raf || this.dead) return; let was = 0; const step = t => { if (was && t - was < (this.busy ? 7 : 30)) { this.raf = requestAnimationFrame(step); return; } this.raf = -1; const dt = was ? Math.min(.05, (t - was) / 1000) : 1 / 120; was = t; try { this.frame(dt); this.each(dt * this.rate); } catch (e) { if (!this.broken) throw e; this.raf = 0; return this.broken(e); } this.raf = 0; if (!this.dead && (this.busy || t < this.until || this.astray)) this.raf = requestAnimationFrame(step); else if (!this.dead) this.rested?.(); }; this.raf = requestAnimationFrame(step); }
  /** 马上放下所有事，回到 home，不演 */
  settle() { this.run(async () => { }); this.flight = null; this.mode = null; this.minis = []; this.bumps = []; this.wets = []; this.lean = { v: 0, d: 0 }; this.o.lean = 0; this.o.free = false; this.where = this.home; this.foot = [...this.home()]; const [x, y] = this.o.base; this.sync(); const dx = this.o.base[0] - x, dy = this.o.base[1] - y; this.o.at = [...this.o.base]; for (const h of this.o.hands) { h.q = [h.q[0] + dx, h.q[1] + dy]; h.tq = null; h.tv = null; h.re = true; h.kick = 0; } }
  stop() { this.dead = true; cancelAnimationFrame(this.raf); this.job++; }
  sync() { this.o.base = [this.foot[0] / this.k, 1 - this.foot[1] / this.k]; }
  mid() { const S = this.o.S || this.o.shape(); return [S.x * this.k, -S.y * this.k]; }
  hand(i) { const q = this.o.hands[i].q; return [q[0] * this.k, -q[1] * this.k]; }
  floor(w) { w = kept(w); return () => { const [, y] = w(); return [this.foot[0], y, 0, -1]; }; }

  // —— 编排：同一时间只做一件事，来了新的就放下旧的 ——
  /** fn 里照顺序 await；被打断时停在那一步，手松开，拉着的帘子自己滑到该去的地方 */
  async run(fn) {
    const id = ++this.job; this.wake(); this.flight?.done(STOP); for (const w of this.waits) w.done(STOP); this.waits = []; this.loose(); this.o.free = !!this.flight;
    try { await fn(); return true; } catch (e) { if (e !== STOP) throw e; return false; } finally { if (id === this.job) this.loose(); }
  }
  loose() { for (const i of [0, 1]) this.drop(i); if (this.held) { this.held.curtain.hold = null; this.held = null; } }
  drop(i) { const t = this.trips[i]; if (t) { t.done(STOP); this.trips[i] = null; } this.o.hands[i].pin = null; }
  promise(o) { this.wake(); const id = this.job; return new Promise((ok, bad) => { o.done = v => { o.done = () => { }; v === STOP || id !== this.job ? bad(STOP) : ok(v); }; }); }
  wait(s) { const w = { t: s }; this.waits.push(w); return this.promise(w); }
  act(a) { this.o.play(a, { when: 'now' }); }
  /** 把一只手送到 to()，到了就留在那里，直到 drop */
  reach(i, to, T = .12, arc = .16) { to = kept(to); const old = this.trips[i]; if (old) old.done(STOP); const t = this.trips[i] = { from: this.hand(i), to, t: 0, T, arc }; return this.promise(t); }
  /** 让一样东西能粘住一条边：thing 是 {r, c, G, M}，edge() 给 [x, y, 法线 x, 法线 y] */
  stick(thing, edge) { this.wets = this.wets.filter(w => w.thing !== thing || w.on); this.wets.push({ thing, edge, on: false, k: 0 }); }
  palm(i) { return this['palm' + i] ||= { r: () => Math.max(2, this.o.hands[i].size.v * this.k), c: () => this.hand(i), G: 13, M: .8, free: () => !this.o.hands[i].pin }; }

  /** 去 to()。grip 是先出去的那只手抓哪：{at() → [x, y, nx, ny], keep}；hold 是一路拉着的帘子：{hand, curtain, dx, until, x0, y0} */
  go(to, { style = this.style, grip, hold, T } = {}) {
    const raw = to; to = kept(to); const a = [...this.foot], b = to(), dx = b[0] - a[0], dy = b[1] - a[1], dist = hyp(dx, dy), air = !!this.flight || this.mode === 'fall' || this.mode === 'drag'; if (dist < 3 && !air && !grip) { this.where = raw; return this.wait(0); }
    if (this.flight) this.flight.done(STOP); if (!grip && style === 'swing' && dist < 110 && !hold) style = 'jump'; this.mode = null;
    const f = this.flight = { a, v0: air ? [...this.vel] : [0, 0], to, raw, t: 0, style, T0: air ? .02 : .07, lead: dx >= 0 ? 1 : 0, hold };
    if (hold) { f.style = 'pull'; f.T0 = .05; f.T = T || lim(.26 + .0003 * dist, .3, .55); this.held = hold; hold.t = 0; hold.from = this.hand(hold.hand); this.trips[hold.hand] = null; }
    else if (style === 'swing') { const Th = lim(.085 + .00006 * dist, .09, .16), i = f.lead; f.T = T || lim(.24 + .00027 * dist, .28, .58); f.T0 += Th * .5; const want = Math.min(80, 20 + .1 * Math.abs(dx)), room = Math.min(a[1], b[1]) - this.ceil() - this.k * 2.1; f.lift = Math.min(want, Math.max(6, room)); f.dip = want - f.lift > 24 ? Math.min(96, .13 * Math.abs(dx)) : 0; f.keep = grip?.keep; // 头顶没地方就从下面荡过去
      const g = grip?.at ? kept(grip.at) : (() => { const [x, y] = to(); return [x + (i ? 1 : -1) * this.k * 1.25, y, 0, -1]; }), r = () => this.palm(i).r() * .75; this.stick(this.palm(i), g); this.reach(i, () => { const [x, y, nx, ny] = g(); return [x + nx * r(), y + ny * r()]; }, Th).catch(() => { }); f.thread = i; }
    else if (style === 'jump') { f.T0 += .03; f.lift = 26 + .2 * Math.abs(dx) + .08 * Math.abs(dy); f.lift = Math.min(f.lift, Math.max(this.k * .7, Math.min(a[1], b[1]) - this.ceil() - this.k * 1.4)); f.T = T || lim(.26 + .00042 * dist, .28, .62); }
    else { f.T = T || lim(.24 + .0003 * dist, .26, .55); f.lift = 0; }
    const s = Math.max(1, dist); this.act({ name: '赶路', title: '赶路', steps: [{ until: '$there', hands: style === 'swing' ? { on: 'side', x: 1.3, y: -.35, size: .27 } : style === 'jump' ? 'out' : 'rest', eyes: 'open', look: [lim(dx / s, -.95, .95), lim(-dy / s, -.7, .7)], feel: 'quick' }, { for: .25, hands: 'rest', eyes: 'open', look: [0, 0], feel: 'bouncy' }] }); this.o.signals.there = 0;
    if (!air && !hold) this.o.crouch.d += 3.2; return this.promise(f);
  }
  /** 拎起来、放手 */
  grab() { this.run(async () => { }); this.flight = null; this.mode = 'drag'; this.o.free = true; this.act({ name: '被拎着', title: '被拎着', steps: [{ for: 60, hands: { on: 'side', x: 1.25, y: .5, size: .25 }, eyes: 'wide', look: 'free', wave: { 'hands.y': { amp: .12, hz: 2.2, alt: true } }, feel: 'quick' }] }); }
  release() { this.mode = 'fall'; const s = hyp(...this.vel), m = 2200 / Math.max(2200, s); this.vel = this.vel.map(v => v * m); }

  // —— 每一帧 ——
  frame(dt) {
    const h = Math.min(.05, dt) * this.rate, n = Math.max(1, Math.ceil(h * 120)); for (let i = 0; i < n; i++) this.tick(h / n); this.render();
  }
  tick(dt) {
    this.time += dt; for (const w of [...this.waits]) if ((w.t -= dt) <= 0) { this.waits.splice(this.waits.indexOf(w), 1); w.done(); }
    const [px, py] = this.foot, f = this.flight, o = this.o; let landed = null;
    if (f) { f.t += dt; const b = f.to(), s = f.t - f.T0, u = lim(s / f.T, 0, 1), e = Math.exp(-f.t / .07) * f.t, up = b[1] < f.a[1];
      let x, y; if (f.style === 'swing') { const w = 1 - (1 - u) ** 1.4; x = smooth(w); y = smooth(up ? w ** .86 : w ** 1.12); const q = smooth(w), arch = Math.sin(Math.PI * q); y = f.a[1] + (b[1] - f.a[1]) * y - arch * (f.dip ? f.lift * 2 * q ** 2 - f.dip * 1.5 * (1 - q) : f.lift); }
      else if (f.style === 'jump') { const w = u; x = w; const H = f.lift + Math.max(0, f.a[1] - b[1]), d = b[1] - f.a[1], r = Math.sqrt(H) / (Math.sqrt(H) + Math.sqrt(Math.max(1, H + d))); y = f.a[1] - H + H * ((w - r) / r) ** 2 * (w < r ? 1 : 0) + (w < r ? 0 : (H + d) * ((w - r) / (1 - r)) ** 2); }
      else { x = smooth(u); y = f.a[1] + (b[1] - f.a[1]) * x - (f.hold ? 14 * Math.sin(Math.PI * x) : 0); }
      this.foot = [f.a[0] + (b[0] - f.a[0]) * x + f.v0[0] * e, y + f.v0[1] * e]; if (s > 0) o.free = true;
      if (u >= 1) { landed = f; this.foot = [...b]; } }
    else if (this.mode === 'drag') { const [tx, ty] = this.pull, w = 6.283 * 5; for (const [i, t] of [[0, tx], [1, ty]]) { this.vel[i] += (w * w * (t - this.foot[i]) - 1.5 * w * this.vel[i]) * dt; this.foot[i] += this.vel[i] * dt; } }
    else if (this.mode === 'fall') { this.vel[1] += 2600 * dt; this.foot = [px + this.vel[0] * dt, py + this.vel[1] * dt]; const r = this.k * 1.1; if (this.foot[0] < r || this.foot[0] > innerWidth - r) { this.foot[0] = lim(this.foot[0], r, innerWidth - r); this.vel[0] *= -.5; }
      const l = this.vel[1] > 0 && this.ledges().filter(l => py <= l.y + 1 && this.foot[1] >= l.y && this.foot[0] > l.x0 && this.foot[0] < l.x1).sort((a, b) => a.y - b.y)[0]; if (l || this.foot[1] > innerHeight) { this.mode = null; const spot = l ? this.spot(l, this.foot[0]) : (x => () => [x, innerHeight - 1])(this.foot[0]); this.foot = [...spot()]; landed = { to: spot, fall: true }; } }
    else { const p = this.where(); if (p) this.foot = [...p]; else { this.where = this.home; this.foot = [...this.home()]; } }
    if (!landed && this.mode !== 'fall' && this.mode !== 'drag') this.vel = [(this.foot[0] - px) / dt, (this.foot[1] - py) / dt];
    const L = this.lean, moving = f || this.mode, want = moving ? lim(this.vel[0] * .00022, -.3, .3) : 0, w = 6.283 * 4.5; L.d += (w * w * (want - L.v) - 1.2 * w * L.d) * dt; L.v += L.d * dt; o.lean = L.v;
    if (f?.hold && this.held === f.hold) { const H = f.hold; H.t += dt; const m = smooth(lim(H.t / .14, 0, 1)), x = H.from[0] + (this.foot[0] + H.dx - H.from[0]) * m, y = H.from[1] + (this.foot[1] + (H.dy ?? 7) - H.from[1]) * m; H.at = [x, y]; o.hands[H.hand].pin = [x / this.k, -y / this.k]; const c = H.curtain; c.hold = Math.max(H.min ?? 0, x - H.x0); c.gy = Math.max(0, y - H.y0); if ((f.t - f.T0) / f.T > (H.until ?? .62)) { c.hold = null; this.held = null; this.drop(H.hand); } }
    for (const i of [0, 1]) { const t = this.trips[i]; if (!t) continue; t.t += dt; const u = lim(t.t / t.T, 0, 1), e = 1 - (1 - u) ** 2.4, b = t.to(), d = [b[0] - t.from[0], b[1] - t.from[1]], q = 4 * e * (1 - e) * t.arc; const p = [t.from[0] + d[0] * e + Math.sign(d[0] || 1) * d[1] * q * .5, t.from[1] + d[1] * e - Math.abs(d[0]) * q]; o.hands[i].pin = [p[0] / this.k, -p[1] / this.k]; if (u >= 1) t.done(); }
    if (landed) { this.flight = null; o.signals.there = 1; o.free = false; const v = landed.fall ? 7 : f.style === 'jump' ? 6 : 3.6; o.crouch.d += v; this.where = landed.raw || landed.to; this.vel = [0, 0]; if (!this.where.bare) this.stick(this.step_, this.floor(this.where)); if (landed.fall) { this.act({ name: '落地', steps: [{ for: .5, hands: 'rest', eyes: 'shut', feel: 'bouncy' }, { for: .5, eyes: 'open' }] }); this.dropped?.(); } else { if (f.thread != null && !f.keep) this.drop(f.thread); f.done(); } }
    this.sync(); o.update(dt); for (const c of this.curtains) c.step(dt); for (const m of this.minis) this.jog(m, dt); this.minis = this.minis.filter(m => !m.gone); this.wet(dt);
  }
  /** 边 l 上离 x 最近的地方，跟着那个元素走 */
  spot(l, x) { const r = this.k * 1.3, u = lim(x, l.x0 + r, Math.max(l.x0 + r, l.x1 - r)) - l.x0; return () => { const n = l.now ? l.now() : l; if (!n) return null; return [lim(n.x0 + u, n.x0 + r, Math.max(n.x0 + r, n.x1 - r)), n.y]; }; }
  wet(dt) {
    this.wets = this.wets.filter(w => { const { r, c, G } = w.thing, [X, Y, nx, ny] = w.edge(), [cx, cy] = c(), R = r(), d = (cx - X) * nx + (cy - Y) * ny, t = (cx - X) * -ny + (cy - Y) * nx; w.at = [X - ny * t, Y + nx * t, nx, ny, R, d];
      if (!w.on) { if (d < R + 1.5 && d > -R && Math.abs(t) < R + 3) w.on = true; else return (w.age = (w.age || 0) + dt) < 2; }
      const off = w.thing.free?.(); w.k += ((off ? 0 : 1) - w.k) * (1 - Math.exp(-dt / .05)); const g = Math.max(0, d - R); if (g > (off ? Math.max(2, G * w.k) : G) || off && w.k < .1 || d < -R || Math.abs(t) > 60) { this.bumps.push({ at: w.at, h: Math.min(5, G * .4), w: R * w.thing.M * 1.3 + 2, t: 0 }); return false; }
      w.m = Math.sqrt(Math.max(0, R * R - d * d)) + R * w.thing.M * w.k * (1 - .8 * g / G); return true; });
    this.bumps = this.bumps.filter(b => (b.t += dt) < .3);
  }

  // —— 跑腿的小人：一只手变的 ——
  /** 右手变成小人，to() 是它要去站的地方；返回这个小人 */
  send(i, to) { const h = this.o.hands[i], [x, y] = this.hand(i), m = { x, y: y + h.size.v * this.k, r0: h.size.v * this.k, r: this.k * .36, side: i ? 1 : -1, age: 0, vy: 0, to, rest: .85, seed: Math.random() }; h.gone = .95; this.minis.push(m); this.wake(); return m; }
  /** 一个已经在外面的小人从 (x, y) 跑回来，跑到了就变回一只手 */
  recall(x, y) { const m = { x, y, r0: this.k * .3, r: this.k * .36, side: -1, age: 2, vy: 0, rest: 0, seed: Math.random(), to: () => [this.mid()[0] + this.k * .8, this.foot[1]], then: m => { m.gone = true; const h = this.o.hands[1]; h.size.v = .5; h.size.d = 3; this.o.crouch.d += 2.5; } }; this.minis.push(m); this.wake(); return m; }
  jog(m, dt) {
    m.age += dt; if (m.rest > 0) { m.rest -= dt; return; } const [tx, ty] = m.to(), dx = tx - m.x, dy = ty - m.y, D = hyp(dx, dy);
    if (!m.hop) { m.vy = 0; if (D < 2) { m.x = tx; m.y = ty; if (m.then) { m.then(m); m.then = null; } if (m.idle && (m.nap = (m.nap ?? 1 + m.seed) - dt) < 0) { m.nap = .5 + Math.random() * 2.2; m.hop = { x: m.x, y: m.y, t: 0, T: .24, H: 7, n: 1 }; } return; }
      const n = Math.ceil(D / 84), T = lim(1.1 / n, .16, .27); if (Math.abs(dx) > 4) m.side = Math.sign(dx); m.hop = { x: m.x, y: m.y, t: 0, T, H: lim(D / n * .34, 8, 28), n }; }
    const h = m.hop; h.t += dt; const u = Math.min(1, h.t / h.T), q = 1 / h.n, gx = h.x + (tx - h.x) * q, gy = h.y + (ty - h.y) * q; m.x = h.x + (gx - h.x) * u; m.y = h.y + (gy - h.y) * u - 4 * h.H * u * (1 - u); m.vy = (1 - 2 * u) * 4; if (u >= 1) m.hop = null;
  }

  // —— 画：只擦、只画有东西的那几块 ——
  render() {
    const c = this.ctx ||= this.canvas.getContext('2d'), d = this.dpr, k = this.k, [mx, my] = this.mid(), f = this.o.frame(), boxes = [];
    const calm = this.small && !this.flight && !this.mode && !this.minis.length && !this.waits.length && !this.wets.some(w => w.thing !== this.step_) && Math.abs(this.lean.v) < .02 && !this.o.parts.length;
    this.frameTo(calm ? [Math.round(mx - k * 4), Math.round(my - k * 4), Math.round(k * 8), Math.round(k * 6.4)] : [0, 0, innerWidth, innerHeight]); const [vx, vy] = this.view, W = this.canvas.width, H = this.canvas.height;
    const box = (x0, y0, x1, y1) => { x0 -= vx; x1 -= vx; y0 -= vy; y1 -= vy; const X = Math.max(0, Math.floor(x0 * d)), Y = Math.max(0, Math.floor(y0 * d)); return [X, Y, Math.max(1, Math.min(W, Math.ceil(x1 * d)) - X), Math.max(1, Math.min(H, Math.ceil(y1 * d)) - Y)]; };
    let x0 = mx - 3.6 * k, x1 = mx + 3.6 * k, y0 = my - 3.6 * k, y1 = my + 2.2 * k; for (const h of f.hands) { x0 = Math.min(x0, (h.x - 1) * k); x1 = Math.max(x1, (h.x + 1) * k); y0 = Math.min(y0, (-h.y - 1) * k); y1 = Math.max(y1, (-h.y + 1) * k); }
    const near = m => Math.abs(m.x - mx) < k * 3.4 && Math.abs(m.y - my) < k * 3.4, one = m => ({ shape: 'mini', x: m.x / k, y: -(m.y - m.r * (m.age < .6 ? .6 + .4 * m.age / .6 : 1)) / k, r: m.r / k, r0: m.r0 / k, side: m.side, age: m.age, left: 9, vy: m.vy, seed: m.seed, t: 0 }), far = [];
    for (const m of this.minis) near(m) ? (f.parts.push(one(m)), x0 = Math.min(x0, m.x - 22), x1 = Math.max(x1, m.x + 22), y0 = Math.min(y0, m.y - 30), y1 = Math.max(y1, m.y + 12)) : far.push(m);
    c.setTransform(1, 0, 0, 1, 0, 0); for (const b of this.old) c.clearRect(...b);
    const main = box(x0, y0, x1, y1), kd = k * d; boxes.push(main); draw(c, W, H, f, { color: this.ink, view: [W / kd, H / kd], cx: W / 2 / kd + vx / k, cy: -H / 2 / kd - vy / k, box: main });
    c.save(); c.setTransform(d, 0, 0, d, -vx * d, -vy * d); c.fillStyle = c.strokeStyle = this.ink; c.lineCap = c.lineJoin = 'round';
    for (const m of far) { const b = box(m.x - 24, m.y - 40, m.x + 24, m.y + 12); boxes.push(b); c.save(); c.setTransform(kd, 0, 0, -kd, -vx * d, -vy * d); thing(c, one(m), 1 / kd); c.restore(); }
    const F = this.flight; if (F?.thread != null) this.thread(c, F.thread, mx, my);
    for (const w of this.wets) if (w.on && w.at) { const [X, Y, nx, ny, R, D] = w.at; neck(c, X, Y, nx, ny, R, Math.max(D, -R * .2), w.m); boxes.push(box(X - 40, Y - 40, X + 40, Y + 40)); }
    for (const b of this.bumps) { const [X, Y, nx, ny] = b.at, h = b.h * Math.exp(-b.t / .05) * Math.cos(b.t * 22), g = b.w * (1 + b.t * 3); c.beginPath(); const at = (t, n) => [X - ny * t + nx * n, Y + nx * t + ny * n]; c.moveTo(...at(-g, 0)); c.bezierCurveTo(...at(-g * .4, 0), ...at(-g * .4, h), ...at(0, h)); c.bezierCurveTo(...at(g * .4, h), ...at(g * .4, 0), ...at(g, 0)); c.closePath(); if (h > .15) c.fill(); boxes.push(box(X - 40, Y - 40, X + 40, Y + 40)); }
    c.restore(); this.old = boxes;
  }
  /** 甩出去的手和身体之间：近的时候连着一条脖子，拉远了断成两截，各自拖着尾巴 */
  thread(c, i, mx, my) {
    const [hx, hy] = this.hand(i), k = this.k, dx = hx - mx, dy = hy - my, D = hyp(dx, dy) - k * .9, r = this.palm(i).r(); if (D < r * .5) return; const L = D + k * .9, ux = dx / L, uy = dy / L, sag = lim(D * .05, 0, 14), N = 40, thin = 2.4 - D / (k * 2.6), near = lim(1 + thin / 2.5, 0, 1), fly = this.trips[i]?.t < this.trips[i]?.T ? 1 : near, up = [], dn = [];
    const flush = () => { if (up.length > 1) { c.beginPath(); for (const p of up.concat(dn.reverse())) c.lineTo(...p); c.closePath(); c.fill(); } up.length = 0; dn.length = 0; };
    for (let j = 0; j <= N; j++) { const s = j / N, t = s < .5 ? 2 * s * s : 1 - 2 * (1 - s) ** 2, l = t * D, w = Math.min(k * .4 * (1 - t) + r * .85 * t, near * k * .4 * Math.exp(-((l / (k * .55)) ** 1.3)) + fly * r * .85 * Math.exp(-(((D - l) / (k * 1.1)) ** 1.15)) + thin), x = mx + ux * (k * .9 + l), y = my + uy * (k * .9 + l) + sag * 4 * t * (1 - t); if (w < .25) { flush(); continue; } up.push([x - uy * w, y + ux * w]); dn.push([x + uy * w, y - ux * w]); }
    flush();
  }
}
