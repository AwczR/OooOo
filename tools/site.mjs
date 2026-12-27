// 公开网页：从 src/、actions/ 和 site/ 合出 site/dist/（线上直接读这个目录，跑完就更新了）。
// 用法: node tools/site.mjs           合出网页
//       node tools/site.mjs images    先用 Chrome 重画分享图 site/og.png 和图标 site/icon.png，再合
import fs from 'fs'; import { chrome } from './chrome.mjs';
const R = new URL('..', import.meta.url), at = f => new URL(f, R), rd = f => fs.readFileSync(at(f), 'utf8');
const { Ooo } = await import(at('src/ooo.js'));
const acts = fs.readdirSync(at('actions/')).filter(f => f.endsWith('.json') && f !== 'index.json').sort().map(f => JSON.parse(rd('actions/' + f))), meta = JSON.parse(rd('site/actions.json'));
for (const n in meta) if (!acts.some(a => a.name === n)) { console.warn('site/actions.json 里的', n, '已经没有这个动作，跳过'); delete meta[n]; }
for (const a of acts) if (a.name !== 'idle' && !meta[a.name]) { console.warn('新动作', a.name, '还没有英文名和剪影时刻，先用默认的；写进 site/actions.json'); meta[a.name] = {}; }

/** 按钮上的剪影：把动作真的演到那一刻，存下要画的东西。跨出画框的碎点不要；默认的 cy 让所有按钮的地面在同一条线上 */
function pose(name, t = 1, { w = 3.7, cx = 0, cy = w / 2 - 1.4, skip = [] } = {}, edge = 1.85) {
  const o = new Ooo({ actions: acts, seed: 3, autonomy: false }); o.signal('pokex', .9).signal('edge', edge).signal('px', .9).signal('py', .8); for (let i = 0; i < 30; i++) o.update(1 / 60);
  o.play(name); for (let i = 0; i < Math.round(t * 120); i++) o.update(1 / 120);
  const f = o.frame(); for (const k of ['head', 'ground']) if (!f.snow[k].some(p => p[4] > .012)) f.snow[k] = []; f.parts = f.parts.filter(p => !skip.includes(p.shape) && Math.abs(p.x - cx) + p.r * 1.2 < w / 2 && Math.abs(p.y - cy) + p.r * 1.2 < w / 2); f.dark.v = 0;
  return JSON.parse(JSON.stringify(f, (k, v) => typeof v === 'number' ? +v.toFixed(3) : v));
}
const thumbs = {}, en = {}; for (const n in meta) { const { en: e, at: t, cx = 0, w = 3.7, cy = w / 2 - 1.4, skip } = meta[n]; if (e) en[n] = e; thumbs[n] = { w, cx, cy, f: pose(n, t, { w, cx, cy, skip }) }; }

const code = (rd('src/ooo.js') + rd('src/draw.js')).replace(/^export /gm, ''); new Function(code);
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1.65 -1.65 3.3 3.3"><style>path{fill:#161514}@media(prefers-color-scheme:dark){path{fill:#f3f0ea}}</style><path fill-rule="evenodd" d="M-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0M-.46-.16a.15.2 0 1 0 .3 0a.15.2 0 1 0-.3 0M.16-.16a.15.2 0 1 0 .3 0a.15.2 0 1 0-.3 0M-1.54.5a.25.25 0 1 0 .5 0a.25.25 0 1 0-.5 0M1.04.5a.25.25 0 1 0 .5 0a.25.25 0 1 0-.5 0"/></svg>`;
const token = fs.existsSync(at('site/.token')) ? rd('site/.token').trim() : '', url = token && `https://aiz.ink/pub/${token}/`; if (!url) console.warn('没有 site/.token，分享图的地址先空着');
const js = v => JSON.stringify(v).replace(/</g, '\\u003c');
const html = rd('site/template.html').replace('/*CODE*/', () => code).replace('/*ACTIONS*/[]', () => js(acts.map(({ about, ...a }) => a))).replace('/*THUMBS*/{}', () => js(thumbs)).replace('/*EN*/{}', () => js(en)).replace('/*FAVICON*/', () => encodeURIComponent(icon))
  .replace('<!--OG-->', () => url ? `<meta property="og:url" content="${url}"><meta property="og:image" content="${url}og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">` : '');
fs.mkdirSync(at('site/dist/'), { recursive: true });

if (process.argv[2] === 'images') {
  const c = await chrome(); fs.writeFileSync(at('site/dist/.tmp.html'), `<script>${code}</script>`); await c.open(at('site/dist/.tmp.html').href);
  const shot = async (file, w, h, f, view) => { fs.writeFileSync(at(file), Buffer.from(await c.eval(`(()=>{const c=document.createElement('canvas'),t=document.createElement('canvas');c.width=t.width=${w};c.height=t.height=${h};draw(t.getContext('2d'),${w},${h},${js(f)},${js({ color: '#161514', ...view })});const g=c.getContext('2d');g.fillStyle='#f6f4ef';g.fillRect(0,0,${w},${h});g.drawImage(t,0,0);return c.toDataURL().split(',')[1]})()`), 'base64')); console.log(file); };
  await shot('site/og.png', 1200, 630, pose('wave', .68, { w: 9 }), { view: [6, 3.15], cx: .1, cy: .05 }); await shot('site/icon.png', 180, 180, pose('idle', .2), { view: [3.7, 3.7], cy: 0 });
  fs.rmSync(at('site/dist/.tmp.html')); await c.close();
}
for (const f of ['og.png', 'icon.png']) if (fs.existsSync(at('site/' + f))) fs.copyFileSync(at('site/' + f), at('site/dist/' + f));
fs.writeFileSync(at('site/dist/index.new'), html); fs.renameSync(at('site/dist/index.new'), at('site/dist/index.html')); // 换名字：线上不会读到写了一半的
console.log(Object.keys(thumbs).length, '个动作，site/dist/index.html', Math.round(html.length / 1024) + ' KB', url);
