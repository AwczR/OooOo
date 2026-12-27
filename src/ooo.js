// OooOo 的身体：读动作文件，按弹簧和重力算出每一刻的样子。只算不画，浏览器和 node 都能跑。
// 坐标：大圆点半径 = 1，站立时圆心在 (0,0)，地面 y = -1，y 向上，tilt 正数往右倒。

export const FEEL = { limp: [1.1, .9], soft: [1.9, .85], easy: [2.8, .72], quick: [5, .65], bouncy: [2.7, .5], stiff: [9, .95] };
export const EYES = {
  open: { x: .3, y: .16, size: .15, squash: -.22 }, wide: { x: .33, y: .2, size: .2, squash: -.18 }, happy: { x: .34, y: .16, size: .19, curve: .75 }, shut: { x: .33, y: .06, size: .17, curve: -.8 },
  sleepy: { x: .31, y: .04, size: .17, squash: .6 }, squint: { x: .32, y: .14, size: .17, squash: .72 }, sad: { x: .33, y: .04, size: .16, squash: .6, tilt: .4, curve: .2 }, angry: { x: .3, y: .12, size: .17, squash: .55, tilt: -.45 },
};
export const POSES = {
  rest: { hands: { on: 'side', x: 1.27, y: -.5, size: .24 } },
  out: { hands: { on: 'side', x: 1.6, y: .05, size: .26 } },
  up: { hands: { on: 'side', x: 1.02, y: 1.12, size: .26 } },
  chin: { hands: { on: 'face', x: .76, y: -.66, size: .27 } },
  cheeks: { hands: { on: 'face', x: .98, y: -.16, size: .27 } },
  brow: { hands: { on: 'face', x: .76, y: .72, size: .26 } },
};
const BODY = { x: 0, y: 0, size: 1, squash: 0, tilt: 0 }, HAND = { on: 'side', x: 1.27, y: -.5, size: .24 }, EYE = { x: .3, y: .16, size: .15, squash: 0, tilt: 0, curve: 0 };
const TAU = Math.PI * 2, G = 22, clamp = (x, a, b) => x < a ? a : x > b ? b : x;
// 小东西：from 从哪出来，shape 长什么样（画法在 draw.js）
export const EMIT = {
  snow: { shape: 'flake', from: 'sky', speed: 1.5, size: [.08, .19], life: 9, spin: 1.2, sway: .4 }, firework: { from: 'launch' },
  rain: { from: 'rain', speed: 7.5, size: [.018, .03], life: 2 }, mini: { from: 'hand', size: [.3, .36] }, pop: { shape: 'streak', from: 'right', speed: 4.5, drag: 5, size: .04, life: [.28, .4], lag: .09 },
  drop: { shape: 'drop', from: 'rim', speed: 4, gravity: 9, size: [.035, .075], life: 1.4 }, gust: { shape: 'gust', from: 'mouth', speed: 1.1, drag: 2, size: [.72, .8], life: [.62, .7] },
  dust: { shape: 'cloud', from: 'feet', speed: 1.5, gravity: -.1, drag: 3.5, size: [.1, .17], life: [.4, .6] }, z: { shape: 'z', from: 'head', speed: .6, gravity: -.35, drag: .3, size: [.16, .26], life: 2.4 }, heart: { shape: 'heart', from: 'head', speed: 1, gravity: -.6, drag: .8, size: [.14, .24], life: 1.8 },
  note: { shape: 'note', from: 'head', speed: 1.1, gravity: -.5, drag: .8, size: [.18, .26], life: 1.8 }, bang: { shape: 'bang', from: 'head', speed: 0, size: .34, life: .9 }, ask: { shape: 'ask', from: 'head', speed: 0, size: .4, life: 1.5, tilt: .2 },
};
const HEAD = 45, WIDE = 1.15, FLOOR = 97, SPAN = 4.2; // 雪堆：头顶按角度分 45 格，地面按左右分 97 格

class Spring { constructor(v = 0, hz = 2.8, z = .72) { this.v = this.t = v; this.d = 0; this.hz = hz; this.z = z; }
  step(dt, k = 1) { const w = TAU * this.hz * k; this.d += (w * w * (this.t - this.v) - 2 * this.z * w * this.d) * dt; this.v += this.d * dt; } }

export class Ooo {
  /** @param {{actions?:object[], seed?:number, autonomy?:boolean, energy?:number}} o */
  constructor(o = {}) {
    this.actions = new Map(); for (const a of o.actions || []) this.add(a);
    let s = o.seed ?? (Math.random() * 2 ** 31 | 0); this.rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    this.autonomy = o.autonomy ?? true; this.energy = o.energy ?? 1; this.signals = { edge: 3.3, pokex: .8 }; this.base = [0, 0]; this.at = [0, 0]; this.lean = 0; this.pokes = []; this.mouth = new Spring(0, 4, .7); this.dark = { v: new Spring(0, 2.4, 1), x: 0, y: 1 }; this.time = 0; this.listeners = [];
    this.body = {}; for (const k in BODY) this.body[k] = new Spring(BODY[k]);
    this.look = { x: new Spring(0, 4, .8), y: new Spring(0, 4, .8), free: true, next: 1 };
    this.hands = [-1, 1].map(side => ({ side, to: { ...HAND, mirror: true }, q: [side * 1.27, -.5], qv: [0, 0], e: [0, 0], ev: [0, 0], re: true, tq: null, tv: [0, 0], lv: [0, 0], size: new Spring(.24, 4), attach: new Spring(.35, 4, .9), hz: 3, z: .72 }));
    this.eyes = [-1, 1].map(side => { const e = { side }; for (const k in EYE) e[k] = new Spring({ ...EYE, ...EYES.open }[k], 5, .75); return e; });
    this.lid = new Spring(0, 11, .8); this.nextBlink = 2; this.waves = new Map(); this.parts = []; this.born = []; this.snow = { head: new Float32Array(HEAD), ground: new Float32Array(FLOOR) }; this.props = new Map(); this.emitters = [];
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
  /** 用户点了 (x, y)（世界坐标）。点到它就有反应，返回 true；连着点太多次它会躲开 */
  poke(x, y) {
    const S = this.S || this.shape(), hand = this.hands.some(h => Math.hypot(x - h.q[0], y - h.q[1]) < h.size.v + .3); if (this.step?.until === '$tap') { const h = this.hands.reduce((a, b) => b.size.v > a.size.v ? b : a); if (Math.hypot(x - h.q[0], y - h.q[1]) < h.size.v + .2) this.signals.tap = 1; return true; } // 等击掌时只认伸出来的那只手
    const u = (x - S.x) / S.rx, v = (y - S.y) / S.ry; if (!hand && Math.hypot(u, v) > 1.1) return false; this.pokes = [...this.pokes.filter(t => this.time - t < 3), this.time];
    this.signals.pokex = Math.sign(u || 1) * clamp(Math.abs(u), .35, 1); this.signals.pokey = clamp(v, -1, 1); const lots = this.pokes.length > 3; if (lots) this.pokes = []; this.event(lots ? 'poked-lots' : 'poked'); return true;
  }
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
    else if (s.if) yield* this.walk((this.num(s.if) ? s.steps : s.else) || []);
    else if (s.pick) yield* this.walk(s.pick[Math.floor(this.rnd() * s.pick.length)]); else yield s; } }

  begin(a) {
    this.now = a; this.iter = this.walk(a.steps); this.binds = []; this.step = null; this.left = 0; this.recent = [a.name, ...this.recent].slice(0, 6);
    for (const k in BODY) this.body[k].t = BODY[k]; this.look.free = true; this.look.next = .4; this.mouth.t = 0; this.dark.v.t = 0; this.signals.tap = 0;
    this.wave({}); this.emitters = []; this.pose({ hands: 'rest' }, FEEL.easy); this.gaze('open', FEEL.easy);
    for (const [n, p] of this.props) if (!(a.props?.[n])) p.show.t = 0;
    for (const n in a.props || {}) { const d = a.props[n], p = this.props.get(n) || { show: new Spring(0, 3.4, .6) }, init = { x: d.at?.[0] ?? 0, y: d.at?.[1] ?? (d.on ? 0 : -1), tilt: d.tilt || 0, size: d.size ?? 1, sx: d.sx ?? 1 }; p.def = d; p.v = d.v || 0; p.rate = 0; p.show.t = d.hidden ? 0 : 1; for (const k in init) { p[k] ||= new Spring(init[k]); p[k].t = init[k]; p[k].hz = 2.8; p[k].z = .72; } this.props.set(n, p); this.place(p, this.S || this.shape()); }
    for (const f of this.listeners) f({ type: 'action', name: a.name, title: a.title });
  }
  /** 道具在这一刻放在哪：on 不写是世界坐标，face 贴着身体，head 戴在头顶，left/right 拿在手里 */
  place(p, S) {
    const x = p.x.v, y = p.y.v, on = p.def.on, c = Math.cos(S.tilt), s = Math.sin(S.tilt); p.A = p.tilt.v; if (!on) { p.X = x + this.at[0]; p.Y = y + this.at[1]; return; }
    if (on === 'left' || on === 'right') { const h = this.hands[on === 'left' ? 0 : 1]; p.X = h.q[0] + x; p.Y = h.q[1] + y; p.A += S.tilt * .5; return; }
    const u = on === 'head' ? x * S.size : x * S.rx, v = on === 'head' ? y * S.size + S.ry : y * S.ry; p.X = S.x + u * c + v * s; p.Y = S.y - u * s + v * c; p.A += S.tilt;
  }
  /** 动道具：{名字: {x, y, tilt, size, sx, v, show, now}}；v 在这一步里匀速走到；now 立刻到位 */
  move(o, feel) {
    for (const n in o || {}) { const p = this.props.get(n), m = o[n]; if (!p) throw new Error('没有这个道具：' + n); if (m.show != null) p.show.t = m.show;
      for (const k of ['x', 'y', 'tilt', 'size', 'sx']) if (m[k] != null) { p[k].hz = feel[0]; p[k].z = feel[1]; this.bind(m[k], v => { p[k].t = v; if (m.now) { p[k].v = v; p[k].d = 0; } }); }
      if (m.v != null) { const v = this.num(m.v); if (m.now) { p.v = v; p.rate = 0; } else { p.goal = v; p.rate = (v - p.v) / Math.max(.05, this.left); } } }
  }
  pose(s, feel) {
    const spec = [{}, {}], put = (v, sides) => { if (v == null) return; if (typeof v === 'string') { const p = POSES[v]; if (!p) throw new Error('没有这个手势：' + v); return put(p.hands, sides); }
      const base = v.pose ? POSES[v.pose].hands : {}; for (const i of sides) Object.assign(spec[i], { ...HAND, ...base, ...v }, { mirror: sides.length > 1 || !v.on || v.on === 'face' || v.on === 'side' }); };
    put(s.hands, [0, 1]); put(s.left, [0]); put(s.right, [1]);
    this.hands.forEach((h, i) => { const n = spec[i]; if (!n.on) return; const from = h.to.on, to = { ...n }; h.to = to; h.re = true; [h.hz, h.z] = feel;
      for (const k of ['x', 'y', 'size']) this.bind(n[k], v => { to[k] = v; });
      h.size.hz = Math.max(3, feel[0]); h.size.z = Math.max(.6, feel[1]);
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
      Object.assign(v, { shape: d.shape || 'sine', sign: key.startsWith('left.x') || key.startsWith('left.tilt') ? -1 : 1, off: (d.phase || 0) + (d.alt && key.startsWith('right') ? .5 : 0), sync: d.sync, fade: d.fade ? this.left : 0, age: 0 });
      this.bind(d.amp, a => { v.amp.t = a * (.6 + .4 * this.energy); }); if (d.fade && !old) v.amp.v = v.amp.t; this.bind(d.hz ?? 1, h => { v.hz = h * (.8 + .2 * this.energy); }); this.waves.set(key, v);
    }
  }
  enter(s) {
    this.step = s; this.binds = []; this.left = s.for != null ? this.num(s.for) / (.75 + .25 * this.energy) : s.until ? 6 : 0; const f = typeof s.feel === 'string' ? FEEL[s.feel] : s.feel || FEEL.easy;
    for (const k in this.body) { this.body[k].hz = f[0]; this.body[k].z = f[1]; if (s.body && s.body[k] != null) this.bind(s.body[k], v => { this.body[k].t = v; }); }
    this.move(s.props, f); this.pose(s, f); this.gaze(s.eyes, f); this.wave(s.wave); if (s.mouth != null) this.bind(s.mouth, v => { this.mouth.t = v; }); if (s.dark != null) { this.dark.v.t = s.dark ? 1 : 0; if (s.dark) [this.dark.x, this.dark.y] = s.dark; }
    if (s.look === 'free') this.look.free = true; else if (s.look) { this.look.free = false; if (s.look === '$pointer') this.binds.push(['$', () => { this.look.x.t = clamp(this.signals.px ?? 0, -1, 1); this.look.y.t = clamp(this.signals.py ?? 0, -1, 1); }]); else { this.bind(s.look[0], v => { this.look.x.t = v; }); this.bind(s.look[1], v => { this.look.y.t = v; }); } }
    this.emitters = []; for (const k in s.emit || {}) { const e = { ...EMIT[s.emit[k].like || k], ...s.emit[k], acc: 0 }; if (e.burst) for (let i = 0, n = Math.round(this.num(e.burst)); i < n; i++) this.spawn(e, i); if (e.rate) this.emitters.push(e); }
    for (const n of s.hide || []) { const p = this.props.get(n); if (p) p.show.t = 0; }
    if (s.hop) { this.air.hop = this.num(s.hop); this.air.wind = .15; }
    if (s.shed) { const k = this.num(s.shed); for (let i = 0; i < 16; i++) this.chuck(k); this.snow.head.fill(0); }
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
    const b = this.body, tilt = b.tilt.v + this.w('body.tilt') + this.lean, size = Math.max(.2, b.size.v + this.w('body.size') + .008 * Math.sin(this.time * 1.7));
    // 身体始终接近圆：写多大的压扁，看上去最多也就 4%
    const sq = .04 * Math.tanh((b.squash.v + this.w('body.squash') + this.crouch.v - this.strain.v) / .2), sy = 1 - sq, sx = sy ** -.72;
    return { x: this.at[0] + b.x.v + this.w('body.x') + tilt * .4, y: this.at[1] + b.y.v + this.w('body.y') + this.air.h - 1 + size * sy, rx: size * sx, ry: size * sy, tilt, size };
  }
  goal(h, S) {
    const t = h.to, n = h.side < 0 ? 'left' : 'right', m = t.mirror ? h.side : 1, x = t.x * m + this.w(n + '.x'), y = t.y + this.w(n + '.y');
    if (t.on === 'world') return [x + this.at[0], y + this.at[1]]; if (t.on !== 'side' && t.on !== 'face') { const p = this.props.get(t.on); if (p) return [p.X + x, p.Y + y]; }
    let u = x, v = y; u *= S.rx; v *= S.ry; const c = Math.cos(S.tilt), s = Math.sin(S.tilt); return [S.x + u * c + v * s, S.y - u * s + v * c];
  }

  // —— 推进时间 ——
  /** base 是它在世界里站的地方（脚下是 base.y - 1），界面里到处走时改它；hands[i].pin 把一只手钉在世界里的某处 */
  update(dt) { dt = Math.min(dt, .1); const n = Math.ceil(dt * 240), [x, y] = this.at; this.gait = n ? [(this.base[0] - x) / n, (this.base[1] - y) / n] : [0, 0]; for (let i = 1; i <= n; i++) { this.at = [x + (this.base[0] - x) * i / n, y + (this.base[1] - y) * i / n]; this.tick(dt / n); } return this; }
  tick(dt) {
    this.time += dt; this.left -= dt; this.advance(); const k = .75 + .25 * this.energy;
    for (const [v, set] of this.binds || []) set(this.num(v)); this.beat += dt * (this.signals.bpm || 110) / 60;
    for (const [key, v] of this.waves) { v.amp.step(dt); const p0 = v.ph; v.ph += v.hz * dt; const p = (v.sync ? this.beat * v.hz : v.ph) + v.off; if (Math.floor(p0) !== Math.floor(v.ph)) v.jit = .5 + .8 * this.rnd();
      v.age += dt; v.val = v.amp.v * v.sign * (v.fade ? clamp(1 - v.age / v.fade, 0, 1) : 1) * (v.shape === 'tap' ? -(Math.max(0, Math.sin(TAU * p)) ** 2) * v.jit : v.shape === 'bob' ? Math.abs(Math.sin(Math.PI * p)) : v.shape === 'scan' ? (q => q < .82 ? q / .41 - 1 : 1 - (q - .82) / .09)(p - Math.floor(p)) : v.shape === 'noise' ? (Math.sin(TAU * p) + Math.sin(TAU * p * 1.73 + 1) + Math.sin(TAU * p * .61 + 4)) / 2.2 : Math.sin(TAU * p));
      if (v.amp.t === 0 && Math.abs(v.amp.v) < .002 && Math.abs(v.amp.d) < .02) this.waves.delete(key); }
    for (const n in this.body) { const s = this.body[n]; s.step(dt, n === 'x' ? k * Math.min(1, 6 / (s.hz * Math.abs(s.t - s.v) || 1)) : k); } // 离得很远时走过去，不是一下弹过去
    // 跳：先蹲、再起、受重力落下、落地压扁；换了动作也照样落地
    const A = this.air; if (A.wind > 0) { this.crouch.t = .3; A.wind -= dt; if (A.wind <= 0) { A.wind = 0; this.crouch.t = 0; if (!A.on) { A.on = true; A.v = Math.sqrt(2 * G * A.hop); } } }
    if (A.on) { A.v -= G * dt; A.h += A.v * dt; if (A.h <= 0 && A.v < 0) { A.h = 0; A.on = false; this.crouch.d += Math.min(9, -A.v * 1.1); for (const f of this.listeners) f({ type: 'land' }); } } this.crouch.step(dt); this.strain.t = A.on ? Math.min(.22, Math.abs(A.v) * .03) : 0; this.strain.step(dt);
    // 眼神：没人管时自己东张西望，隔一会儿眨眼
    const L = this.look; if (L.free && (L.next -= dt) < 0) { const c = this.rnd() < .45; L.x.t = c ? 0 : (this.rnd() * 2 - 1) * .8; L.y.t = c ? 0 : (this.rnd() * 2 - 1) * .5; L.next = .7 + this.rnd() * 2.6; } L.x.step(dt); L.y.step(dt); for (const e of this.eyes) for (const n in EYE) e[n].step(dt, k);
    if ((this.nextBlink -= dt) < 0) { this.lid.t = 1; if (this.nextBlink < -.09) { this.lid.t = 0; this.nextBlink = this.rnd() < .2 ? .22 : 1.8 + this.rnd() * 3.5; } } this.lid.step(dt);
    this.mouth.step(dt, k); this.dark.v.step(dt); const S = this.S = this.shape(), held = p => p.def.on === 'left' || p.def.on === 'right';
    for (const [n, p] of this.props) { p.show.step(dt); for (const q of ['x', 'y', 'tilt', 'size', 'sx']) p[q].step(dt, k); if (p.rate) { p.v += p.rate * dt; if ((p.goal - p.v) * p.rate <= 0) { p.v = p.goal; p.rate = 0; } } if (p.show.t === 0 && p.show.v < .01 && !this.now?.props?.[n]) this.props.delete(n); else if (!held(p)) this.place(p, S); }
    for (const h of this.hands) { h.size.t = h.to.size; if (h.gone > 0) { h.gone -= dt; h.size.v = h.size.d = 0; if (h.gone <= 0) { h.q = [S.x + h.side * S.rx * .8, S.y - S.ry * .3]; h.qv = [0, 0]; h.re = true; h.tv = null; } } h.size.step(dt, k); h.attach.step(dt);
      if (h.pin) { h.qv = [(h.pin[0] - h.q[0]) * 20, (h.pin[1] - h.q[1]) * 20]; h.q = [...h.pin]; h.re = true; h.kick = 0; h.tv = null; continue; }
      const g = this.goal(h, S); if (h.re || !h.tq) { // 换了目标：位置和速度都接着现在的，路上走一道弧
        const [mx, my] = h.tv && this.gait || [0, 0]; h.e = [h.q[0] + mx - g[0], h.q[1] + my - g[1]]; const d = Math.hypot(...h.e), c = h.kick * Math.min(h.hz * k * 1.5, 10 / (d || 1)); if (!h.tv) { h.ev = [h.qv[0], h.qv[1]]; h.lv = [0, 0]; } if (d > .5) { h.ev[0] += h.side * Math.abs(h.e[1]) * c * .5; h.ev[1] += Math.abs(h.e[0]) * c * .5; } h.tq = [g[0] - mx, g[1] - my]; h.re = false; h.kick = 0; }
      const tv = [(g[0] - h.tq[0]) / dt, (g[1] - h.tq[1]) / dt], far = Math.hypot(...h.e), w = TAU * h.hz * k * Math.min(1, Math.max(6 / (far || 1), 1.5) / h.hz), lag = clamp(1 - h.attach.v, 0, 1), cap = Math.min(1, 200 / (Math.hypot(...tv) || 1)); // 离得很远也要 0.5 秒左右拉回来；身体瞬移时手跟着走，不按那个速度甩
      if (h.tv && h.fresh) { h.lv = tv.map(v => v * cap); h.ev[0] -= h.lv[0]; h.ev[1] -= h.lv[1]; } h.fresh = !h.tv; // 刚换目标：目标自己的速度不重复算
      for (let i = 0; i < 2; i++) { const a = (tv[i] * cap - h.lv[i]) / .025; h.lv[i] += a * dt; // 手被身体带着走：身体猛地一动，手会慢半拍
        h.ev[i] += (-w * w * h.e[i] - 2 * h.z * w * h.ev[i] - lag * a) * dt; h.e[i] += h.ev[i] * dt; const q = g[i] + h.e[i]; h.qv[i] = tv[i] * cap + h.ev[i]; h.q[i] = q; } h.tv = tv; h.tq = g; }
    for (const p of this.props.values()) if (held(p)) this.place(p, S);
    this.particles(dt, S);
  }

  // —— 小东西 ——
  put(p) { if (this.parts.length + this.born.length < 420) this.born.push({ vx: 0, vy: 0, g: 0, drag: 0, age: 0, a: 0, spin: 0, seed: this.rnd(), ...p }); }
  spawn(e, i = 0) {
    const r = this.rnd, S = this.S || this.shape(); const [bx, by] = this.at; if (e.from === 'launch') return this.launch(bx + this.num(e.at?.[0] ?? [-2, 2]), by + this.num(e.at?.[1] ?? [1.8, 2.4]));
    const size = this.num(e.size); if (e.from === 'rain') return this.put({ shape: 'streak', x: ((this.flakes = ((this.flakes ?? r()) + .618) % 1) * 2 - 1) * (this.signals.edge + .6) + .5 + bx, y: 3.4 + by, vx: -.9, vy: -this.num(e.speed) * (.9 + .2 * r()), r: size, lag: .075, life: 2, rain: true });
    if (e.from === 'hand') { const h = this.hands[e.hand === 'left' ? 0 : 1]; if (h.gone > 0) return; this.put({ shape: 'mini', x: h.q[0], y: h.q[1], r: size, r0: h.size.v, side: h.side, wake: .8, life: 8, hopper: true }); h.gone = .95; return; } // 手自己变成一个小的它；过一会儿身体边上再长出一只新手
    const sp = this.num(e.speed) * (.6 + .8 * r()), a = r() * TAU; let x, y, vx, vy;
    if (e.from === 'sky') { this.flakes = ((this.flakes ?? r()) + .618) % 1; x = (this.flakes * 2 - 1 + (r() - .5) * .12) * 3.6 + bx; y = 3.3 + by; vx = (r() - .5) * .3; vy = -this.num(e.speed) * (.55 + size * 3); } else if (e.from === 'head') { x = S.x + S.rx * (e.x ?? .55) + (r() - .5) * .2; y = S.y + S.ry * (e.y ?? 1.25); vx = sp * (.3 + r() * .4); vy = sp; }
    else if (e.from === 'feet') { const s = i % 2 ? -1 : 1; x = S.x + s * .55; y = by - 1 + size * .5; vx = s * sp * (.8 + r() * .5); vy = 0; } else if (e.from === 'mouth') { x = S.x + S.rx * .9; y = S.y - S.ry * .2 + (i % 3 - 1) * .16; vx = sp * (1 + r() * .6); vy = ((i % 3 - 1) * .22 - S.tilt * .3) * sp; if (e.shape === 'gust') { vx = this.num(e.speed); vy = 0; x += i % 3 === 1 ? .12 : 0; y = S.y - S.ry * .22 + (1 - i % 3) * .2; } }
    else if (e.from === 'right' || e.from === 'left') { const h = this.hands[e.from === 'left' ? 0 : 1], t = (i + r() * .5) / Math.max(1, this.num(e.burst || 1)) * TAU; x = h.q[0] + Math.cos(t) * h.size.v; y = h.q[1] + Math.sin(t) * h.size.v; vx = Math.cos(t) * sp; vy = Math.sin(t) * sp; }
    else if (e.from === 'point') { x = bx + this.num(e.at?.[0] ?? 0); y = by + this.num(e.at?.[1] ?? 1.5); vx = Math.cos(a) * sp; vy = Math.sin(a) * sp; } else { x = S.x + Math.cos(a) * S.rx; y = S.y + Math.sin(a) * S.ry; vx = Math.cos(a) * sp; vy = Math.sin(a) * sp + 1.5; }
    this.put({ shape: e.shape, x, y, vx, vy, r: size, g: this.num(e.gravity ?? 0), drag: e.drag || 0, life: this.num(e.life), sway: e.sway, lag: e.lag, kind: i % 3, spin: (r() - .5) * 2 * (e.spin || 0), a: e.spin ? a : e.tilt || 0 });
  }
  /** 烟花：一颗弹拖着尾巴升到 (x, y)，炸开成一个球，火星拖着尾巴往下坠 */
  launch(x, y) { const [bx, by] = this.at, T = .55 + .1 * this.rnd(), x0 = bx + (x - bx) * .75, h = y - by + 1.4; this.put({ shape: 'streak', x: x0, y: by - 1.4, vx: (x - x0) / T, vy: 2 * h / T, g: 2 * h / T / T, r: .05, lag: .09, life: T, shell: true }); }
  burst(x, y) {
    const r = this.rnd, willow = r() < .3, n = willow ? 34 : 46, ph = r() * TAU, v = willow ? 2.9 : 3.9, tl = r() * .6;
    for (let i = 0; i < n; i++) { const z = 1 - 2 * (i + .5) / n, q = Math.sqrt(1 - z * z), t = i * 2.39996 + ph, dx = q * Math.cos(t), k = v * (.92 + .16 * r()); this.put({ shape: 'streak', x, y, vx: (dx * Math.cos(tl) + z * Math.sin(tl)) * k, vy: (z * Math.cos(tl) - dx * Math.sin(tl)) * k + .5, g: willow ? 2.6 : 1.8, drag: willow ? 2 : 3.1, r: .038, lag: willow ? .24 : .13, life: (willow ? 1.35 : .95) * (.8 + .4 * r()), twinkle: r() < .4 }); }
  }
  /** 雪落下来就堆在那儿；pos 是第几格（可以是小数） */
  pile(f, pos, amount, wide, max) { for (let i = Math.max(0, Math.ceil(pos - 3 * wide)); i <= Math.min(f.length - 1, pos + 3 * wide); i++) { const top = max(i); f[i] += amount * Math.exp(-(((i - pos) / wide) ** 2)) * Math.max(0, 1 - f[i] / top); } }
  drift(x, amount) { this.pile(this.snow.ground, ((x - this.at[0]) / SPAN + 1) / 2 * (FLOOR - 1), amount, 3, () => .16); }
  /** 从头顶甩下来一块雪 */
  chuck(k = 1) {
    const f = this.snow.head, S = this.S, r = this.rnd; let i = -1; for (let t = 0; t < 12 && i < 0; t++) { const j = Math.floor(r() * HEAD); if (f[j] > .02) i = j; } if (i < 0) return;
    let sum = 0; for (let j = Math.max(0, i - 6); j <= Math.min(HEAD - 1, i + 6); j++) { const d = f[j] * .85 * Math.exp(-(((j - i) / 3) ** 2)); f[j] -= d; sum += d; }
    const a = (i / (HEAD - 1) * 2 - 1) * WIDE + S.tilt, x = S.x + Math.sin(a) * (S.rx + .1), y = S.y + Math.cos(a) * (S.ry + .1), go = () => ({ x, y, vx: (Math.sin(a) * (2.2 + 2.5 * r()) + (r() - .5) * 1.5) * k + (this.wt || 0) * Math.cos(a) * .3, vy: Math.cos(a) * (1.8 + 2.2 * r()) * k, g: 9, drag: .4, life: 2, spin: (r() - .5) * 14, a: r() * TAU });
    this.put({ ...go(), shape: 'clump', r: clamp(Math.sqrt(sum) * .17, .05, .15) }); for (let j = 0; j < 2; j++) this.put({ ...go(), shape: 'flake', r: .05 + .04 * r(), g: 5, drag: 1.5 });
  }
  /** 雨滴打到伞、身体或地面 */
  wet(p, S) {
    const r = this.rnd, splash = (x, y, n) => { for (let i = 0; i < n; i++) this.put({ shape: 'drop', x, y, vx: (r() - .5) * 2.4, vy: 1 + r() * 1.3, g: 9, r: .022 + .014 * r(), life: .28 }); };
    for (const q of this.props.values()) { const f = q.def.roof; if (!f || q.show.v < .5 || q.sx.v < .5) continue; const dx = p.x - q.X, dy = p.y - q.Y, c = Math.cos(q.A), s = Math.sin(q.A), u = (dx * c - dy * s - f.x) / f.r / q.sx.v, v = (dx * s + dy * c - f.y) / f.h; if (v < -.1 || u * u + v * v > 1) continue;
      splash(p.x, p.y, r() < .6 ? 1 : 0); if (r() < .4) { const lx = f.x + Math.sign(u) * f.r * q.sx.v, ly = f.y - .04; this.put({ shape: 'drop', x: q.X + lx * c + ly * s, y: q.Y - lx * s + ly * c, g: 9, vy: -.2 - r(), r: .045 + .02 * r(), life: 2 }); } return true; }
    if (Math.hypot((p.x - S.x) / S.rx, (p.y - S.y) / S.ry) < 1) { splash(p.x, p.y, 2); return true; }
    const low = this.at[1] - 1; if (p.y < low) { this.put({ shape: 'splash', x: p.x, y: low, r: .05, life: .22 }); return true; } return false;
  }
  particles(dt, S) {
    for (const e of this.emitters) { e.acc += this.num(e.rate) * dt; while (e.acc > 1) { e.acc--; this.spawn(e); } }
    const wt = this.tl == null ? 0 : (S.tilt - this.tl) / dt, H = this.snow.head; this.tl = S.tilt; this.wt = wt;
    if (Math.abs(wt) > 5 ? this.rnd() < dt * 22 : this.air.on && this.rnd() < dt * 4) this.chuck(.8);
    if (!this.emitters.some(e => e.from === 'sky')) { const m = Math.exp(-dt / 3.5); for (let i = 0; i < FLOOR; i++) this.snow.ground[i] *= m; } // 雪停了，地上的慢慢化
    const low = this.at[1] - 1; this.parts = this.parts.filter(p => {
      p.age += dt; p.a += p.spin * dt; p.vy -= p.g * dt; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; p.x += (p.vx + (p.sway ? p.sway * Math.sin(p.age * 1.7 + p.seed * TAU) : 0)) * dt; p.y += p.vy * dt;
      if (p.lag) { p.trail ||= [p.x, p.y, p.x, p.y]; const q = p.trail, c = dt / (p.lag * .5); q[0] += (p.x - q[0]) * c; q[1] += (p.y - q[1]) * c; q[2] += (q[0] - q[2]) * c; q[3] += (q[1] - q[3]) * c; }
      if (p.sway) { const u = p.x - S.x, v = p.y - S.y, a = Math.atan2(u / S.rx, v / S.ry) - S.tilt, i = (a / WIDE + 1) / 2 * (HEAD - 1); if (i > 0 && i < HEAD - 1 && Math.hypot(u / S.rx, v / S.ry) < 1 + H[Math.round(i)] + p.r * .4) { this.pile(H, i, p.r * .45, 5, j => .02 + .3 * Math.cos((j / (HEAD - 1) * 2 - 1) * 1.55) ** 1.4); return false; } }
      if (p.wake > 0) { p.x -= p.vx * dt; p.y -= p.vy * dt; p.vx = p.vy = 0; if ((p.wake -= dt) <= 0) { p.vx = p.side * (1.9 + .7 * this.rnd()); p.vy = 3.4; p.g = 15; } return true; }
      if (p.hopper) { if (p.y < low + p.r && p.vy < 0) { p.y = low + p.r; p.vy = 2.7 + 1.1 * this.rnd(); } return p.age < p.life && Math.abs(p.x - this.at[0]) < this.signals.edge + 1; }
      if (p.rain && this.wet(p, S)) return false;
      if (p.y < low + p.r * .5 && p.vy < 0 && p.g >= 0 && p.shape !== 'streak') { if (p.shape === 'flake' || p.shape === 'clump') { this.drift(p.x, p.r * (p.shape === 'clump' ? .5 : .3)); return false; } if (p.shape === 'drop') { p.shape = 'splash'; p.y = low; p.vx = p.vy = p.g = 0; p.age = 0; p.life = .28; } else p.vy = 0; }
      if (p.age < p.life) return true; if (p.shell) this.burst(p.x, p.y); else if (p.twinkle) this.put({ shape: 'star', x: p.x, y: p.y, vy: -.25, r: .06 + .05 * this.rnd(), life: .3 + .3 * this.rnd() }); return false; });
    if (this.born.length) { this.parts.push(...this.born); this.born = []; }
  }
  /** 这一刻要画的东西。从后往前：小东西、积雪、身体（挖出眼睛）、道具、手 */
  frame() {
    const S = this.S || this.shape(), c = Math.cos(S.tilt), n = Math.sin(S.tilt), lx = this.look.x.v + this.w('look.x'), ly = this.look.y.v + this.w('look.y'), lid = clamp(this.lid.v, 0, 1) * .9;
    return { body: { x: S.x, y: S.y, rx: S.rx, ry: S.ry, tilt: S.tilt },
      eyes: this.eyes.map(e => { let u = e.x.v * e.side + lx * .34, v = e.y.v + ly * .3; const r = Math.hypot(u, v); if (r > .7) { u *= .7 / r; v *= .7 / r; } const far = 1 - .28 * clamp(Math.abs(u) / .7, 0, 1) ** 3, q = clamp(e.squash.v, -.5, .9), z = Math.max(.01, e.size.v) * S.size;
        u *= S.rx; v *= S.ry; return { x: S.x + u * c + v * n, y: S.y - u * n + v * c, size: z * far, rx: z * far * (q > 0 ? 1 + q * .2 : 1 + q * .3), ry: z * (1 - q) * (1 - lid * (1 - Math.min(1, Math.abs(e.curve.v)))), tilt: e.tilt.v * e.side + S.tilt, curve: clamp(e.curve.v, -1, 1) }; }),
      hands: this.hands.map(h => { const r = h.gone > 0 ? 0 : Math.max(.02, h.size.v + this.w((h.side < 0 ? 'left' : 'right') + '.size')); return { x: h.q[0], y: h.pin || this.free ? h.q[1] : Math.max(h.q[1], this.at[1] - 1 + r), rx: r, ry: r, tilt: 0 }; }),
      mouth: (m => { const u = lx * .3 * S.rx, v = (-.24 + ly * .26) * S.ry; return { x: S.x + u * c + v * n, y: S.y - u * n + v * c, rx: m * .85 * S.size, ry: m * S.size, tilt: S.tilt }; })(Math.max(0, this.mouth.v)), dark: { x: this.dark.x, y: this.dark.y, v: clamp(this.dark.v.v, 0, 1) },
      props: [...this.props.values()].map(p => ({ x: p.X, y: p.Y, a: p.A, s: Math.max(0, p.show.v * p.size.v), sx: p.sx.v, v: p.v, shapes: p.def.shapes })), parts: this.parts.map(({ shape, x, y, r, a, seed, kind, age, life, vx, vy, trail, r0, side, wake }) => ({ shape, x, y, r, a, seed, kind, t: age / life, left: life - age, age, vx, vy, trail, r0, side, wake })),
      snow: { head: Array.from(this.snow.head, (h, i) => { const a = (i / (HEAD - 1) * 2 - 1) * WIDE, u = S.rx * Math.sin(a), v = S.ry * Math.cos(a), l = Math.hypot(u, v); return [S.x + u * c + v * n, S.y - u * n + v * c, (u * c + v * n) / l, (v * c - u * n) / l, h]; }), ground: Array.from(this.snow.ground, (h, i) => [this.at[0] + (i / (FLOOR - 1) * 2 - 1) * SPAN, this.at[1] - 1, 0, 1, h]) } };
  }
}
