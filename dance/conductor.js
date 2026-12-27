// 听音乐的那一半：读一首歌的分析结果，实时给 OooOo 发信号，在小节线上换动作。动作本身在 moves/*.json。
// 身体听拍子，右手听主角乐器，左手听配角。
const lim = (x, a, b) => Math.min(b, Math.max(a, x)), ease = u => (u = lim(u, 0, 1), u * u * (3 - 2 * u)), mix = (a, b, u) => a + (b - a) * u;
const HZ = 100;
const find = (a, t, key = x => x) => { let lo = 0, hi = a.length; while (lo < hi) { const m = lo + hi >> 1; key(a[m]) <= t ? lo = m + 1 : hi = m; } return lo - 1; };
const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

function seek(on, n) {
  const lags = []; for (let l = 30; l <= 100; l++) lags.push(l);
  const corr = (a, b, near) => { let best = 50, top = -1; for (const l of lags) { if (near && (l < near * .75 || l > near * 1.33)) continue; let c = 0; for (let k = a; k < b - 2 * l; k++) c += on[k] * (on[k + l] + .5 * on[k + 2 * l]); c *= Math.exp(-.5 * (Math.log2(l / 50) / .9) ** 2) * (b - a) / Math.max(1, b - a - 2 * l); if (c > top) { top = c; best = l; } } return best; };
  const main = corr(0, n), W = 8 * HZ, H = 2 * HZ, loc = []; for (let c = 0; c <= n; c += H) loc.push(n > W ? corr(Math.max(0, c - W / 2), Math.min(n, c + W / 2), main) : main);
  const period = k => { const u = lim(k / H, 0, loc.length - 1.001), i = u | 0; return mix(loc[i], loc[i + 1] ?? loc[i], u - i); };
  const C = new Float32Array(n), P = new Int32Array(n).fill(-1); let end = Math.max(0, n - 150);
  for (let k = 0; k < n; k++) { const p = period(k); let best = 0, from = -1; for (let j = Math.round(p * .6); j <= p * 1.6 && j <= k; j++) { const v = C[k - j] - 60 * Math.log(j / p) ** 2; if (v > best) { best = v; from = k - j; } } C[k] = on[k] + best; P[k] = from; }
  for (let k = end; k < n; k++) if (C[k] > C[end]) end = k; const out = []; for (let k = end; k >= 0; k = P[k]) out.unshift(k / HZ); if (out.length < 3) for (let t = out.length = 0; t < n; t += main) out.push(t / HZ); return out;
}

/** 拍子：数据里带了 beats（从音频里找的，更准）就用它；没有就从音符的起音里找，先估每一段的拍长，再用动态规划连成一串 */
export function beats(song) {
  const n = Math.ceil(song.n / song.fps * HZ), on = new Float32Array(n + 1);
  for (const T of song.tracks) for (const [a, , v] of T.notes) { const w = v * (T.kind === 'hit' ? 3 : T.kind === 'sing' ? .6 : 1); for (let j = -4; j <= 4; j++) { const k = Math.round(a * HZ) + j; if (k >= 0 && k < n) on[k] += w * Math.exp(-j * j / 5); } }
  let s = 0; for (const v of on) s += v * v; s = Math.sqrt(s / n) || 1; for (let k = 0; k < n; k++) on[k] /= s;
  const out = song.beats?.length > 8 ? [...song.beats] : seek(on, n);
  while (out[0] > .25) out.unshift(out[0] - (out[1] - out[0])); while (out.at(-1) < n / HZ) out.push(out.at(-1) * 2 - out.at(-2));
  // 三拍子还是四拍子、重拍是哪一拍：都是看起音的轻重猜的
  const hit = out.map(t => { let v = 0; for (let j = -4; j <= 4; j++) v = Math.max(v, on[Math.round(t * HZ) + j] || 0); return v; }), avg = hit.reduce((a, b) => a + b, 0) / hit.length; let bar = 4, top = -1;
  for (const b of [3, 4]) { let c = 0; for (let i = b; i < hit.length; i++) c += (hit[i] - avg) * (hit[i - b] - avg); c /= hit.length - b; if (c > top * (b === 4 ? .9 : 1) || top < 0) { top = c; bar = b; } }
  const sum = Array(bar).fill(0); hit.forEach((v, i) => { sum[i % bar] += v; if (bar === 4) sum[(i + 2) % 4] += v * .35; });
  return { at: out, bar, first: sum.indexOf(Math.max(...sum)) };
}

/** 一首歌里要用到的全部东西：拍子、力度曲线、每一刻谁是主角谁是配角、什么时候没声音 */
export function score(song) {
  const { fps, n } = song, Tr = song.tracks, B = beats(song), dur = n / fps, avg = (a, r) => { const o = new Float32Array(n); let s = 0; for (let k = -r; k < n; k++) { s += (a[k + r] ?? 0) - (a[k - r - 1] ?? 0); if (k >= 0) o[k] = s / (Math.min(n - 1, k + r) - Math.max(0, k - r) + 1); } return o; };
  const all = new Float32Array(n), dense = new Float32Array(n); for (const T of Tr) { for (let k = 0; k < n; k++) all[k] = Math.max(all[k], T.loud[k]); for (const q of T.notes) dense[Math.min(n - 1, Math.round(q[0] * fps))] += q[2]; }
  const rank = a => { const s = [...a].sort((x, y) => x - y), lo = s[n * .05 | 0], hi = s[n * .95 | 0]; return a.map(v => lim((v - lo) / (hi - lo || 1), 0, 1)); };
  const L = rank(avg(all, fps * 1.2 | 0)), D = rank(avg(dense, fps * 1.5 | 0)), power = L.map((v, k) => .6 * v + .4 * D[k]), quiet = avg(all, 6);
  // 主角：谁的分高；要稳稳高过一秒才换，免得手忙脚乱
  const sal = Tr.map(T => avg(T.sal, fps * .5 | 0)), lead = new Uint8Array(n), side = new Uint8Array(n); let cur = 0, wait = 0;
  for (let k = 0; k < n; k++) { let b = 0; for (let i = 1; i < Tr.length; i++) if (sal[i][k] > sal[b][k]) b = i; if (b !== cur && ++wait > fps * .3) { cur = b; wait = 0; } else if (b === cur) wait = 0; lead[k] = cur; let q = cur, v = -1; for (let i = 0; i < Tr.length; i++) if (i !== cur && Tr[i].loud[k] > .03) { const w = sal[i][k] + .4 * Tr[i].loud[k]; if (w > v) { v = w; q = i; } } side[k] = q; }
  for (const s of [side]) for (let k = 1, hold = 0; k < n; k++) if (s[k] !== s[k - 1] && lead[k] === lead[k - 1] && s[k] !== lead[k] && ++hold < fps * .8) s[k] = s[k - 1]; else hold = 0;
  const at = t => lim(Math.round(t * fps), 0, n - 1);
  return { song, dur, beat: B.at, first: B.first, bar: B.bar, at, power, quiet, lead, side };
}

/** 一只手跟一件乐器：给出 [横, 竖, 大小]，横竖大约 -1 到 1。pick 只要这件乐器的一部分音（两只手分着弹时用） */
function hand(T, t, song, pick = 0) {
  const N = T.parts?.[pick] || T.notes, j = find(N, t, q => q[0]), k = lim(Math.round(t * song.fps), 0, song.n - 1), loud = T.loud[k], pit = lim(T.pitch[k], -1, 1), a = N[j], b = N[j + 1], age = a ? t - a[0] : 9, gap = b ? b[0] - (a?.[0] ?? b[0] - 2) : 9, hit = a ? a[2] * Math.exp(-age / .12) : 0;
  if (!a && !b) return [0, 0, 0];
  if (T.kind === 'bow') { const d = lim(Math.min(gap, a ? a[1] + .25 - a[0] : 1), .1, 1.6); return [mix(T.ends[j - 1] || 0, T.ends[j] || 0, ease(age / d)), pit, .5 * loud]; }
  if (T.kind === 'sing') return [.8 * Math.sin(t * 1.3), pit, loud];
  const at = (q, i) => q[3] != null && T.mid != null ? lim((q[3] - T.mid) / 9, -1, 1) : i % 2 ? .7 : -.7, x0 = a ? at(a, j) : 0, x1 = b ? at(b, j + 1) : x0;
  if (T.kind === 'pluck') return [mix(x0, x1, ease(1 - (b ? b[0] - t : 9) / .25)), .5 * pit - (age < 1 ? .9 * (a?.[2] || 0) * Math.cos(age * 20) * Math.exp(-age / .16) : 0) - (b ? .9 * b[2] * ease(1 - (b[0] - t) / .1) : 0), hit];
  // 敲和弹：两下之间是一次抛起，落点正好在起音上；隔得久就先停在低处，快到了再抬手
  const g = Math.min(gap, .5), u = b ? 1 - (b[0] - t) / g : 1, up = b && u > 0 ? 4 * u * (1 - u) * lim(.5 + 1.6 * g, .5, 1.3) * (.6 + .5 * b[2]) : 0; return [mix(x0, x1, ease(u)), up - .75, hit];
}

const MOVES = { bow: ['fiddle', 'reach'], sing: ['croon', 'reach'], pluck: ['strum', 'reach'], hop: ['keys', 'reach'], hit: ['drum', 'groove'] };

export class Dancer {
  /** o 是一个 Ooo，已经放进了 moves 里的动作；song 是分析结果 */
  constructor(o, song, seed = 7) {
    this.o = o; this.song = song; const S = this.S = score(song); this.on = false; this.last = null; this.hands = [null, null];
    for (const T of song.tracks) { const p = T.notes.map(q => q[3]).filter(v => v != null).sort((a, b) => a - b); T.mid = p.length > 4 ? p[p.length >> 1] : null; const low = T.kind === 'hop' && T.mid != null ? T.notes.map(q => (q[3] ?? T.mid) < T.mid) : T.notes.map((q, i) => i % 2 === 1); T.ends = T.notes.map((q, i) => (i % 2 ? 1 : -1) * q[2] * (.35 + .65 * ease(((T.notes[i + 1]?.[0] ?? q[1]) - q[0]) / .7))); T.parts = [T.notes, T.notes.filter((q, i) => !low[i]), T.notes.filter((q, i) => low[i])]; }
    this.plan = this.compose(seeded(seed)); this.jumps = this.leaps();
  }
  /** 排舞：每一段从小节线开始，约 2.5 到 5 秒；安静时摇，热闹时跳，中间在“演乐器”和“跳舞”之间换 */
  compose(rnd) {
    const S = this.S, B = S.beat, out = [], recent = []; let i = S.first; out.push({ t: 0, move: 'listen-in' });
    const pick = l => { const w = l.map(([m, v]) => v * (recent.at(-1) === m ? .08 : recent.includes(m) ? .5 : 1)); let r = rnd() * w.reduce((a, b) => a + b, 0); return l[lim(w.findIndex(x => (r -= x) <= 0), 0, l.length - 1)][0]; };
    while (i < B.length - 2) {
      let e = i + S.bar; while (e < B.length - 1 && B[e] - B[i] < 2.4) e += S.bar; e = Math.min(e, B.length - 1); let p = 0, q = 0, c = 0; const vote = {}; for (let t = B[i]; t < B[e]; t += .1) { const k = S.at(t); p += S.power[k]; q += S.quiet[k]; c++; vote[S.lead[k]] = (vote[S.lead[k]] || 0) + 1; } p /= c; q /= c;
      const T = this.song.tracks[Object.keys(vote).sort((a, b) => vote[b] - vote[a])[0]], [own, more] = T.kind === 'sing' && T.name !== 'vocals' ? ['reach', 'groove'] : MOVES[T.kind] || MOVES.sing; // 没人唱就别张嘴唱
      const move = q < .06 ? 'hush' : p < .3 ? pick([['sway', 3], [own === 'drum' ? 'groove' : own, 2]]) : p < .68 ? pick([[own, 3], [more, 1], ['groove', 2], ['point', 1]]) : pick([[own, 1.6], ['leap', 2.4], ['wheel', 1.4], ['point', 1]]);
      recent.push(move); if (recent.length > 3) recent.shift(); out.push({ t: B[i], end: B[e], move, power: p }); i = e;
    }
    let z = S.dur; for (let k = S.quiet.length - 1; k > 0 && S.quiet[k] < .06; k--) z = k / this.song.fps; z = Math.min(z, S.dur - 1.2); while (out.length > 1 && out.at(-1).t > z - .3) out.pop(); out.push({ t: z, move: 'curtsy' }); return out;
  }
  /** 每一跳什么时候起、跳多高：落地正好踩在重拍上 */
  leaps() {
    const S = this.S, B = S.beat, out = []; for (const p of this.plan) if (p.move === 'leap') { const i0 = B.findIndex(t => t >= p.t - .01), gap = (B[i0 + 1] - B[i0]) || .5, by = S.bar === 3 ? 3 : gap < .42 ? 4 : 2; for (let i = i0 + by; i < B.length && B[i] < p.end + .02; i += by) { const room = B[i] - B[i - by], air = lim(Math.min(room - .25, .36 + .22 * p.power), .25, .62); out.push({ go: B[i] - air - .15, land: B[i], h: 22 * air * air / 8 }); } }
    return out;
  }
  move(t) { return this.plan[Math.max(0, find(this.plan, t, p => p.t))]; }
  beatAt(t) { const B = this.S.beat, i = lim(find(B, t), 0, B.length - 2); return i - this.S.first + (t - B[i]) / (B[i + 1] - B[i]); }

  /** 每一帧叫一次：t 是歌放到第几秒，dt 是过了多久。跳着听也行 */
  step(t, dt) {
    const { o, S, song } = this, sig = o.signals, seek = this.last == null || t < this.last - .02 || t - this.last > .4; this.last = t;
    // 拍子：把引擎里的拍号慢慢拉到歌的拍号上
    const want = this.beatAt(t), B = S.beat, i = lim(find(B, t), 0, B.length - 2), rate = 1 / (B[i + 1] - B[i]); if (seek || Math.abs(want - o.beat) > .8) o.beat = want - rate * dt; sig.bpm = 60 * Math.max(0, rate + lim(want - o.beat, -.5, .5) * 5);
    const k = S.at(t), A = song.tracks[S.lead[k]], C = song.tracks[S.side[k]], solo = A === C, both = A.kind === 'hit' || A.kind === 'hop' || solo;
    const R = this.glide(1, hand(A, t, song, both ? 1 : 0), dt, seek), Q = this.glide(0, both ? hand(A, t, song, 2) : hand(C, t, song), dt, seek); this.hands = [both ? A : C, A];
    [sig.rx, sig.ry, sig.rs] = R; [sig.lx, sig.ly, sig.ls] = Q; sig.loud = S.quiet[k]; sig.power = S.power[k]; const V = song.tracks.find(T => T.name === 'vocals'), v = V && V.loud[k] > .25 ? V.notes[find(V.notes, t + .03, q => q[0])] : null; sig.open = v && t < v[1] + .05 ? lim(V.loud[k] * .3 - .03, 0, .26) : 0;
    sig.bob = .1 + .2 * S.power[k]; const J = this.jumps[find(this.jumps, t, j => j.go)]; sig.jump = J && J !== this.jumped && t - J.go < .06 ? 1 : 0; if (sig.jump) { this.jumped = J; sig.high = J.h; }
    const m = this.move(t); if (m !== this.now || seek) { this.now = m; o.play(m.move, { when: 'now' }); }
    for (let r = dt; r > 0; r -= .1) o.update(Math.min(.1, r)); sig.jump = 0;
  }
  /** 换乐器、跳着听的时候手不能瞬移：把突然的差距记下来，用 0.1 秒左右化掉 */
  glide(i, v, dt, seek) { const g = this.gl ||= [], q = g[i] ||= { was: v, off: [0, 0] }; for (const c of [0, 1]) { q.off[c] *= Math.exp(-dt / .09); const now = v[c] + q.off[c], d = now - q.was[c]; if (seek || Math.abs(d) > .3) q.off[c] -= d; v[c] += q.off[c]; } q.was = [...v]; return v; }
  /** 停下来：不听了，回到平时的样子 */
  rest() { this.last = null; this.now = null; }
}
