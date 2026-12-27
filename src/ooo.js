// OooOo 的身体：读动作文件，按弹簧和重力算出每一刻的样子。只算不画，浏览器和 node 都能跑。
// 坐标：大圆点半径 = 1，站立时圆心在 (0,0)，地面 y = -1，y 向上，tilt 正数往右倒。

export const FEEL = { limp: [1.1, .9], soft: [1.9, .85], easy: [2.8, .72], quick: [5, .65], bouncy: [3, .32], stiff: [9, .95] };
export const EYES = {
  open: { x: .3, y: .16, size: .15, squash: -.22 }, wide: { x: .33, y: .2, size: .2, squash: -.18 }, happy: { x: .34, y: .16, size: .19, curve: .75 }, shut: { x: .33, y: .06, size: .17, curve: -.8 },
  sleepy: { x: .31, y: .04, size: .17, squash: .6 }, squint: { x: .32, y: .14, size: .17, squash: .72 }, sad: { x: .33, y: .02, size: .16, squash: .15, tilt: .45, curve: .15 }, angry: { x: .3, y: .12, size: .18, squash: .3, tilt: -.5 },
};
export const POSES = {
  rest: { hands: { on: 'side', x: 1.2, y: -.48, size: .24 } },
  out: { hands: { on: 'side', x: 1.6, y: .05, size: .26 } },
  up: { hands: { on: 'side', x: 1.02, y: 1.12, size: .26 } },
  tuck: { hands: { on: 'face', x: .5, y: -.52, size: .22 } },
  cover: { hands: { on: 'face', x: .33, y: -.7, size: .29 } },
  cheeks: { hands: { on: 'face', x: .86, y: -.22, size: .27 } },
};
const BODY = { x: 0, y: 0, size: 1, squash: 0, tilt: 0 }, HAND = { on: 'side', x: 1.2, y: -.48, size: .24, squash: 0, tilt: 0 }, EYE = { x: .3, y: .16, size: .15, squash: 0, tilt: 0, curve: 0 };
const TAU = Math.PI * 2, G = 22, clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const EMIT = { snow: { from: 'sky', speed: 1.3, gravity: 1.7, drag: 1.3, size: [.05, .1], life: 7, stick: true }, drop: { from: 'rim', speed: 4, gravity: 9, size: [.04, .1], life: 1.2 }, spark: { from: 'point', speed: 5, gravity: 4, drag: 1.6, size: [.05, .11], life: 1.1 }, dust: { from: 'feet', speed: 1.6, gravity: -.3, drag: 3, size: [.05, .12], life: .5 }, z: { from: 'head', speed: .6, gravity: -.35, drag: .3, size: [.16, .26], life: 2.4, shape: 'z' }, heart: { from: 'head', speed: 1, gravity: -.6, drag: .8, size: [.14, .24], life: 1.8, shape: 'heart' }, note: { from: 'head', speed: 1.1, gravity: -.5, drag: .8, size: [.18, .26], life: 1.8, shape: 'note' }, bang: { from: 'head', speed: 0, gravity: 0, size: .34, life: .9, shape: 'bang' }, ask: { from: 'head', speed: 0, gravity: 0, size: .36, life: 1.4, shape: 'ask' } };

class Spring { constructor(v = 0, hz = 2.8, z = .72) { this.v = this.t = v; this.d = 0; this.hz = hz; this.z = z; }
  step(dt, k = 1) { const w = TAU * this.hz * k; this.d += (w * w * (this.t - this.v) - 2 * this.z * w * this.d) * dt; this.v += this.d * dt; } }

export class Ooo {
  /** @param {{actions?:object[], seed?:number, autonomy?:boolean, energy?:number}} o */
  constructor(o = {}) {
    this.actions = new Map(); for (const a of o.actions || []) this.add(a);
    let s = o.seed ?? (Math.random() * 2 ** 31 | 0); this.rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    this.autonomy = o.autonomy ?? true; this.energy = o.energy ?? 1; this.signals = {}; this.time = 0; this.listeners = [];
    this.body = {}; for (const k in BODY) this.body[k] = new Spring(BODY[k]);
    this.look = { x: new Spring(0, 4, .8), y: new Spring(0, 4, .8), free: true, next: 1 };
    this.hands = [-1, 1].map(side => ({ side, to: { ...HAND, mirror: true }, q: [side * 1.2, -.48], qv: [0, 0], e: [0, 0], ev: [0, 0], re: true, tq: null, tv: [0, 0], lv: [0, 0], size: new Spring(.24, 4), squash: new Spring(0, 5), tilt: new Spring(0, 4), attach: new Spring(.35, 4, .9), hz: 3, z: .72 }));
    this.eyes = [-1, 1].map(side => { const e = { side }; for (const k in EYE) e[k] = new Spring({ ...EYE, ...EYES.open }[k], 5, .75); return e; });
    this.lid = new Spring(0, 11, .8); this.nextBlink = 2; this.waves = new Map(); this.parts = []; this.props = new Map(); this.emitters = [];
    this.air = { h: 0, v: 0, on: false, wind: 0, hop: 0 }; this.crouch = new Spring(0, 3.2, .4); this.strain = new Spring(0, 7, 1); this.queue = []; this.now = null; this.recent = []; this.beat = 0;
  }

  // —— 指挥它 ——
  add(a) { this.actions.set(a.name, a); return this; }
  on(fn) { this.listeners.push(fn); return this; }
  /** 播放：名字、整个动作对象，或一段连起来的 [名字, …]。when: soon 等到能打断的地方（默认）；after 排在后面；now 立刻 */
  play(what, { when = 'soon', times = 1 } = {}) {
    const list = (Array.isArray(what) ? what : [what]).flatMap(w => Array(times).fill(w)).map(w => typeof w === 'string' ? this.actions.get(w) : w);
    const bad = list.findIndex(a => !a?.steps); if (bad >= 0) throw new Error('没有这个动作：' + [what].flat()[bad]);
    if (when === 'after') this.queue.push(...list); else { this.queue = list; this.cut = true; if (when === 'now') this.force = true; }
    return this;
  }
  /** 发生了一件事：在写了 when.events 的动作里挑一个 */
  event(name, o) { const l = [...this.actions.values()].filter(a => a.when?.events?.includes(name)); const a = this.choose(l); if (a) this.play(a, o); return a?.name; }
  signal(name, v) { this.signals[name] = v; return this; }
  /** 流式：一行一个 JSON。{"play":"wave"} {"event":"done"} {"signal":{"loud":.4}} {"step":{…}} {"action":{…}} {"energy":.6} {"stop":true} */
  feed(line) {
    const m = typeof line === 'string' ? (line.trim() ? JSON.parse(line) : {}) : line;
    if (m.action) this.add(m.action); if (m.energy != null) this.energy = m.energy; if (m.signal) Object.assign(this.signals, m.signal);
    if (m.play) this.play(m.play, { when: m.when, times: m.times }); if (m.event) this.event(m.event, { when: m.when });
    if (m.step) { if (!this.live) { this.live = { name: '(live)', steps: [], live: true }; this.play(this.live); } this.live.steps.push(m.step); }
    if (m.stop && this.live) { this.live.live = false; this.live = null; }
    return this;
  }

  // —— 数字可以写成 3、[2,4]（随机）、"$loud*0.5+0.1"（跟着信号走）——
  num(v) { if (typeof v === 'number') return v; if (Array.isArray(v)) return v[0] + (v[1] - v[0]) * this.rnd();
    const m = /^\$(\w+)(?:\*(-?[\d.]+))?(?:([+-][\d.]+))?$/.exec(v); return m ? (this.signals[m[1]] ?? 0) * +(m[2] ?? 1) + +(m[3] ?? 0) : 0; }
  bind(v, set) { if (typeof v === 'string') this.binds.push([v, set]); set(this.num(v)); }

  *walk(steps) { for (let i = 0; i < steps.length || steps === this.now?.steps && this.now.live; i++) {
    if (i >= steps.length) { i--; yield null; continue; } const s = steps[i];
    if (s.repeat) { const n = Math.round(this.num(s.repeat)); for (let k = 0; k < n; k++) yield* this.walk(s.steps); }
    else if (s.pick) yield* this.walk(s.pick[Math.floor(this.rnd() * s.pick.length)]); else yield s; } }

  begin(a) {
    this.now = a; this.iter = this.walk(a.steps); this.binds = []; this.step = null; this.left = 0; this.recent = [a.name, ...this.recent].slice(0, 6);
    for (const k in BODY) this.body[k].t = BODY[k]; this.look.free = true; this.look.next = .4;
    this.wave({}); this.emitters = []; this.pose({ hands: 'rest' }, FEEL.easy); this.gaze('open', FEEL.easy);
    for (const [n, p] of this.props) if (!(a.props?.[n])) p.show.t = 0;
    for (const n in a.props || {}) { const old = this.props.get(n), d = a.props[n]; this.props.set(n, { def: d, show: old?.show || new Spring(0, 3, .55), x: d.at?.[0] ?? 0, y: d.at?.[1] ?? -1 }); this.props.get(n).show.t = 1; }
    for (const f of this.listeners) f({ type: 'action', name: a.name, title: a.title });
  }
  pose(s, feel) {
    const spec = [{}, {}], put = (v, sides) => { if (v == null) return; if (typeof v === 'string') { const p = POSES[v]; if (!p) throw new Error('没有这个手势：' + v); return put(p.hands, sides); }
      const base = v.pose ? POSES[v.pose].hands : {}; for (const i of sides) Object.assign(spec[i], { ...HAND, ...base, ...v }, { mirror: sides.length > 1 || !v.on || v.on === 'face' || v.on === 'side' }); };
    put(s.hands, [0, 1]); put(s.left, [0]); put(s.right, [1]);
    this.hands.forEach((h, i) => { const n = spec[i]; if (!n.on) return; const from = h.to.on, to = { ...n }; h.to = to; h.re = true; [h.hz, h.z] = feel;
      for (const k of ['x', 'y', 'size', 'squash', 'tilt']) this.bind(n[k], v => { to[k] = v; });
      for (const k of ['size', 'squash', 'tilt']) { h[k].hz = Math.max(3, feel[0]); h[k].z = Math.max(.6, feel[1]); }
      h.attach.t = n.on === 'side' ? .35 : 1; h.kick = from !== n.on ? 1 : .35; });
  }
  /** 眼睛：表情名，或 {pose, x, y, size, squash, tilt, curve, left: {…}, right: {…}} */
  gaze(v, feel) {
    if (v == null) return; const o = typeof v === 'string' ? { pose: v } : v; if (o.pose && !EYES[o.pose]) throw new Error('没有这个眼神：' + o.pose); const { left, right, pose, ...rest } = o;
    this.eyes.forEach((e, i) => { const own = [left, right][i], t = { ...EYE, ...EYES[pose || 'open'], ...rest, ...(own?.pose ? EYES[own.pose] : {}), ...own }; for (const k in EYE) { e[k].hz = Math.max(4, feel[0]); e[k].z = Math.max(.62, feel[1]); this.bind(t[k], v => { e[k].t = v; }); } });
  }
  wave(w) {
    for (const v of this.waves.values()) v.amp.t = 0;
    for (const k in w || {}) for (const key of k.startsWith('hands.') ? ['left' + k.slice(5), 'right' + k.slice(5)] : [k]) {
      const d = w[k], old = this.waves.get(key), v = old || { amp: new Spring(0, 3.2, .9), ph: 0, jit: 1 };
      Object.assign(v, { shape: d.shape || 'sine', sign: key.startsWith('left.x') || key.startsWith('left.tilt') ? -1 : 1, off: (d.phase || 0) + (d.alt && key.startsWith('right') ? .5 : 0), sync: d.sync });
      this.bind(d.amp, a => { v.amp.t = a * (.6 + .4 * this.energy); }); this.bind(d.hz ?? 1, h => { v.hz = h * (.8 + .2 * this.energy); }); this.waves.set(key, v);
    }
  }
  enter(s) {
    this.step = s; this.binds = []; this.left = s.for != null ? this.num(s.for) / (.75 + .25 * this.energy) : s.until ? 6 : 0; const f = typeof s.feel === 'string' ? FEEL[s.feel] : s.feel || FEEL.easy;
    for (const k in this.body) { this.body[k].hz = f[0]; this.body[k].z = f[1]; if (s.body && s.body[k] != null) this.bind(s.body[k], v => { this.body[k].t = v; }); }
    this.pose(s, f); this.gaze(s.eyes, f); this.wave(s.wave);
    if (s.look === 'free') this.look.free = true; else if (s.look) { this.look.free = false; if (s.look === '$pointer') this.binds.push(['$', () => { this.look.x.t = clamp(this.signals.px ?? 0, -1, 1); this.look.y.t = clamp(this.signals.py ?? 0, -1, 1); }]); else { this.bind(s.look[0], v => { this.look.x.t = v; }); this.bind(s.look[1], v => { this.look.y.t = v; }); } }
    this.emitters = []; for (const k in s.emit || {}) { const e = { ...EMIT[s.emit[k].like || k], ...s.emit[k], acc: 0 }; if (e.burst) for (let i = 0, n = Math.round(this.num(e.burst)); i < n; i++) this.spawn(e); if (e.rate) this.emitters.push(e); }
    for (const n of s.hide || []) { const p = this.props.get(n); if (p) p.show.t = 0; }
    if (s.hop) { this.air.hop = this.num(s.hop); this.air.wind = .15; }
    if (s.shed) for (const p of this.parts) if (p.stuck != null) this.fling(p, this.num(s.shed));
    if (s.blink) this.lid.v = 1;
  }
  choose(l) { if (!l.length) return null; const w = l.map(a => (a.weight ?? 1) * (this.recent.includes(a.name) ? .15 : 1)); let r = this.rnd() * w.reduce((a, b) => a + b, 0); return l[w.findIndex(x => (r -= x) <= 0)] || l[0]; }
  /** 没人指挥时自己找事做：平时发呆，偶尔来个小动作；到了节日或某个钟点，对应的动作更容易出现 */
  suggest(date = new Date()) {
    const md = String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0'), h = date.getHours(), all = [...this.actions.values()];
    const today = all.filter(a => a.when?.dates?.some(d => { const [x, y = x] = d.split('..'); return x <= y ? md >= x && md <= y : md >= x || md <= y; })), hour = all.filter(a => a.when?.hours && (([x, y]) => x <= y ? h >= x && h < y : h >= x || h < y)(a.when.hours));
    const r = this.rnd(); if (today.length && r < .18) return this.choose(today); if (hour.length && r < .35) return this.choose(hour); if (r < .42) return this.choose(all.filter(a => a.tags?.includes('fidget')));
    return null;
  }
  advance() {
    const s = this.step, busy = this.now && s && this.left > 0;
    if (this.cut && (this.force || !busy || !s.hold)) { this.cut = this.force = false; return this.begin(this.queue.shift()); }
    if (busy) { if (s.until === 'landed' && !this.air.on && !this.air.wind) this.left = 0; else if (s.until === 'settled' && this.still()) this.left = 0; else if (s.until?.startsWith('$') && this.signals[s.until.slice(1)]) this.left = 0; else return; }
    if (this.now) { const n = this.iter.next(); if (!n.done) { if (n.value) this.enter(n.value); return; } }
    const idle = this.actions.get('idle'), a = this.queue.shift() || (this.autonomy && this.now === idle && this.suggest()) || idle; if (a) this.begin(a);
  }
  still() { return Math.abs(this.body.y.d) + Math.abs(this.body.x.d) + Math.abs(this.body.tilt.d) + this.hands.reduce((s, h) => s + Math.hypot(...h.ev), 0) < .25; }

  // —— 身体在这一刻的几何 ——
  w(key) { const v = this.waves.get(key); return v ? v.val : 0; }
  shape() {
    const b = this.body, tilt = b.tilt.v + this.w('body.tilt'), size = Math.max(.2, b.size.v + this.w('body.size')), breath = .014 * Math.sin(this.time * 1.7);
    const sq = clamp(b.squash.v + this.w('body.squash') + this.crouch.v + breath - this.strain.v, -.45, .6), sy = 1 - sq, sx = sy ** -.72;
    return { x: b.x.v + this.w('body.x') + tilt * .4, y: b.y.v + this.w('body.y') + this.air.h - 1 + size * sy, rx: size * sx, ry: size * sy, tilt, size };
  }
  goal(h, S) {
    const t = h.to, n = h.side < 0 ? 'left' : 'right', m = t.mirror ? h.side : 1, x = t.x * m + this.w(n + '.x'), y = t.y + this.w(n + '.y');
    if (t.on === 'world') return [x, y]; if (t.on !== 'side' && t.on !== 'face') { const p = this.props.get(t.on); if (p) return [p.x + x, p.y + y]; }
    let u = x, v = y; u *= S.rx; v *= S.ry; const c = Math.cos(S.tilt), s = Math.sin(S.tilt); return [S.x + u * c + v * s, S.y - u * s + v * c];
  }

  // —— 推进时间 ——
  update(dt) { dt = Math.min(dt, .1); const n = Math.ceil(dt * 240); for (let i = 0; i < n; i++) this.tick(dt / n); return this; }
  tick(dt) {
    this.time += dt; this.left -= dt; this.advance(); const k = .75 + .25 * this.energy;
    for (const [v, set] of this.binds || []) set(this.num(v)); this.beat += dt * (this.signals.bpm || 110) / 60;
    for (const [key, v] of this.waves) { v.amp.step(dt); const p0 = v.ph; v.ph += v.hz * dt; const p = (v.sync ? this.beat * v.hz : v.ph) + v.off; if (Math.floor(p0) !== Math.floor(v.ph)) v.jit = .5 + .8 * this.rnd();
      v.val = v.amp.v * v.sign * (v.shape === 'tap' ? -(Math.max(0, Math.sin(TAU * p)) ** 2) * v.jit : v.shape === 'bob' ? Math.abs(Math.sin(Math.PI * p)) : v.shape === 'noise' ? (Math.sin(TAU * p) + Math.sin(TAU * p * 1.73 + 1) + Math.sin(TAU * p * .61 + 4)) / 2.2 : Math.sin(TAU * p));
      if (v.amp.t === 0 && Math.abs(v.amp.v) < .002 && Math.abs(v.amp.d) < .02) this.waves.delete(key); }
    for (const s of Object.values(this.body)) s.step(dt, k);
    // 跳：先蹲、再起、受重力落下、落地压扁；换了动作也照样落地
    const A = this.air; if (A.wind > 0) { this.crouch.t = .3; A.wind -= dt; if (A.wind <= 0) { A.wind = 0; this.crouch.t = 0; if (!A.on) { A.on = true; A.v = Math.sqrt(2 * G * A.hop); } } }
    if (A.on) { A.v -= G * dt; A.h += A.v * dt; if (A.h <= 0 && A.v < 0) { A.h = 0; A.on = false; this.crouch.d += Math.min(9, -A.v * 1.1); for (const f of this.listeners) f({ type: 'land' }); } } this.crouch.step(dt); this.strain.t = A.on ? Math.min(.22, Math.abs(A.v) * .03) : 0; this.strain.step(dt);
    // 眼神：没人管时自己东张西望，隔一会儿眨眼
    const L = this.look; if (L.free && (L.next -= dt) < 0) { const c = this.rnd() < .45; L.x.t = c ? 0 : (this.rnd() * 2 - 1) * .8; L.y.t = c ? 0 : (this.rnd() * 2 - 1) * .5; L.next = .7 + this.rnd() * 2.6; } L.x.step(dt); L.y.step(dt); for (const e of this.eyes) for (const n in EYE) e[n].step(dt, k);
    if ((this.nextBlink -= dt) < 0) { this.lid.t = 1; if (this.nextBlink < -.09) { this.lid.t = 0; this.nextBlink = this.rnd() < .2 ? .22 : 1.8 + this.rnd() * 3.5; } } this.lid.step(dt);
    const S = this.S = this.shape();
    for (const h of this.hands) { for (const s of [h.size, h.squash, h.tilt]) s.step(dt, k); h.attach.step(dt); h.size.t = h.to.size; h.squash.t = h.to.squash; h.tilt.t = h.to.tilt * (h.to.mirror ? h.side : 1);
      const g = this.goal(h, S); if (h.re || !h.tq) { // 换了目标：位置和速度都接着现在的，路上走一道弧
        h.e = [h.q[0] - g[0], h.q[1] - g[1]]; const d = Math.hypot(...h.e), c = h.kick * h.hz * k * 1.5; h.ev = [h.qv[0], h.qv[1]]; if (d > .5) { h.ev[0] += h.side * Math.abs(h.e[1]) * c * .5; h.ev[1] += Math.abs(h.e[0]) * c * .5; } h.tq = g; h.tv = null; h.lv = [0, 0]; h.re = false; h.kick = 0; }
      const tv = [(g[0] - h.tq[0]) / dt, (g[1] - h.tq[1]) / dt], w = TAU * h.hz * k, lag = clamp(1 - h.attach.v, 0, 1);
      if (h.tv && h.fresh) { h.ev[0] -= tv[0]; h.ev[1] -= tv[1]; h.lv = [...tv]; } h.fresh = !h.tv; // 刚换目标：目标自己的速度不重复算
      for (let i = 0; i < 2; i++) { const a = (tv[i] - h.lv[i]) / .025; h.lv[i] += a * dt; // 手被身体带着走：身体猛地一动，手会慢半拍
        h.ev[i] += (-w * w * h.e[i] - 2 * h.z * w * h.ev[i] - lag * a) * dt; h.e[i] += h.ev[i] * dt; const q = g[i] + h.e[i]; h.qv[i] = tv[i] + h.ev[i]; h.q[i] = q; } h.tv = tv; h.tq = g; }
    for (const [n, p] of this.props) { p.show.step(dt); if (p.show.t === 0 && p.show.v < .01) this.props.delete(n); }
    this.particles(dt, S);
  }

  // —— 小颗粒：雪会落在身上堆着，抖得够狠才掉 ——
  spawn(e) {
    const r = this.rnd, S = this.S || this.shape(), size = this.num(e.size), sp = this.num(e.speed) * (.6 + .8 * r()); let x, y, a = r() * TAU, vx, vy;
    if (e.from === 'sky') { x = (r() * 2 - 1) * 3.4; y = 3.2; vx = (r() - .5) * .5; vy = -sp; } else if (e.from === 'head') { x = S.x + S.rx * (e.x ?? .55) + (r() - .5) * .2; y = S.y + S.ry * (e.y ?? 1.25); vx = sp * (.3 + r() * .4); vy = sp; }
    else if (e.from === 'feet') { const s = r() < .5 ? -1 : 1; x = S.x + s * .5; y = -1; vx = s * sp * (.5 + r()); vy = sp * r() * .5; } else if (e.from === 'point') { x = this.num(e.at?.[0] ?? 0); y = this.num(e.at?.[1] ?? 1.5); if (e.group) { e.gx ??= [x, y]; [x, y] = e.gx; } vx = Math.cos(a) * sp; vy = Math.sin(a) * sp; }
    else if (e.from === 'mouth') { x = S.x + S.rx * .5; y = S.y - S.ry * .15; vx = sp * (1 + r()); vy = (r() - .4) * sp * .7; } else { x = S.x + Math.cos(a) * S.rx; y = S.y + Math.sin(a) * S.ry; vx = Math.cos(a) * sp; vy = Math.sin(a) * sp + 1.5; }
    if (this.parts.length < 260) this.parts.push({ x, y, vx, vy, r: size, g: this.num(e.gravity), drag: e.drag || 0, life: this.num(e.life), age: 0, shape: e.shape, stick: e.stick, stuck: null, sway: r() * TAU });
  }
  fling(p, k = 1) { const n = p.stuck + this.S.tilt, r = this.rnd; p.stuck = null; p.stick = false; p.vx = Math.sin(n) * (2.5 + 3 * r()) * k + (this.wt || 0) * Math.cos(n) * .5; p.vy = Math.cos(n) * (2 + 2.5 * r()) * k; p.g = 9; p.drag = .3; p.age = 0; p.life = 1.3; }
  particles(dt, S) {
    for (const e of this.emitters) { e.acc += this.num(e.rate) * dt; while (e.acc > 1) { e.acc--; this.spawn(e); } }
    const wt = this.tl == null ? 0 : (S.tilt - this.tl) / dt; this.tl = S.tilt; this.wt = wt;
    this.parts = this.parts.filter(p => {
      if (p.stuck != null) { const a = p.stuck + S.tilt; p.x = S.x + Math.sin(a) * (S.rx + p.r * .8); p.y = S.y + Math.cos(a) * (S.ry + p.r * .8); if (Math.abs(wt) > 5 && this.rnd() < dt * 9 || this.air.on && this.rnd() < dt * 3) this.fling(p); return true; }
      p.age += dt; p.vy -= p.g * dt; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; p.x += (p.vx + (p.stick ? .35 * Math.sin(p.age * 1.6 + p.sway) : 0)) * dt; p.y += p.vy * dt;
      if (p.stick) { const u = (p.x - S.x) / (S.rx + p.r * .8), v = (p.y - S.y) / (S.ry + p.r * .8); if (u * u + v * v < 1 && v > .25 && this.parts.filter(q => q.stuck != null).length < 46) { p.stuck = Math.atan2(u, v) - S.tilt; return true; } }
      if (p.y < -1 + p.r && p.vy < 0 && p.g > 0) { p.y = -1 + p.r; p.vy = 0; p.vx *= .9; p.life = Math.min(p.life, p.age + .35); }
      return p.age < p.life; });
  }
  /** 这一刻要画的东西。从后往前：颗粒、身体（挖出眼睛）、道具、手 */
  frame() {
    const S = this.S || this.shape(), c = Math.cos(S.tilt), n = Math.sin(S.tilt), lx = this.look.x.v + this.w('look.x'), ly = this.look.y.v + this.w('look.y'), lid = clamp(this.lid.v, 0, 1) * .9;
    return { body: { x: S.x, y: S.y, rx: S.rx, ry: S.ry, tilt: S.tilt },
      eyes: this.eyes.map(e => { let u = e.x.v * e.side + lx * .34, v = e.y.v + ly * .3; const r = Math.hypot(u, v); if (r > .7) { u *= .7 / r; v *= .7 / r; } const far = 1 - .28 * clamp(Math.abs(u) / .7, 0, 1) ** 3, q = clamp(e.squash.v, -.5, .9), z = Math.max(.01, e.size.v) * S.size;
        u *= S.rx; v *= S.ry; return { x: S.x + u * c + v * n, y: S.y - u * n + v * c, rx: z * far * (q > 0 ? 1 + q * .2 : 1 + q * .3), ry: z * (1 - q) * (1 - lid * (1 - Math.min(1, Math.abs(e.curve.v)))), tilt: e.tilt.v * e.side + S.tilt, curve: clamp(e.curve.v, -1, 1) }; }),
      hands: this.hands.map(h => { const q = clamp(h.squash.v, -.5, .8), r = Math.max(.02, h.size.v + this.w((h.side < 0 ? 'left' : 'right') + '.size')), v = Math.hypot(...h.qv), st = h.to.on === 'side' ? Math.min(.35, v * .025) : 0;
        return { x: h.q[0], y: Math.max(h.q[1], -1 + r * .8), rx: r * (1 + Math.max(0, q) * .25) * (1 + st), ry: r * (1 - q) * (1 - st * .7), tilt: st > .04 ? -Math.atan2(h.qv[1], h.qv[0]) : h.tilt.v }; }),
      props: [...this.props.values()].map(p => ({ x: p.x, y: p.y, s: Math.max(0, p.show.v), shapes: p.def.shapes, grow: p.def.grow })), parts: this.parts.map(p => ({ x: p.x, y: p.y, r: p.stuck != null ? p.r : p.r * Math.min(1, (p.life - p.age) * 5, p.age * 12 + .2), shape: p.shape })) };
  }
}
