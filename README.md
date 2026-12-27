# OooOo

一个大圆点，两个小圆点，一种墨。它是 me 的化身。

- **全是剪影。** 没有描边和颜色。两样东西重叠的地方反色，眼睛是身体上的两个洞。身体和手始终是圆的。
- **没有关键帧。** 动作文件只写“想去哪、什么手感”，位置、速度、大小由弹簧和重力当场算出来。所以任何动作在任何时刻都能被打断，接上下一个。
- **动作会留下后果。** 雪落在头上会堆成一顶帽子，等它抖身体时才一块一块甩掉。

```js
import { Ooo } from './src/ooo.js'; import { draw } from './src/draw.js';
const o = new Ooo({ actions: await (await fetch('./actions/index.json')).json() });
o.play('wave');                       // 放一个
o.play(['computer', 'aha', 'cheer']); // 连着放
o.event('done');                      // 告诉它发生了什么，它自己挑动作
o.poke(x, y);                         // 用户点了它（世界坐标，用 toWorld 换算）
o.signal('loud', .4);                 // 实时信号，动作里用 $loud 读
o.feed('{"play":"wave"}');            // 流式：一行一个 JSON
// 每帧：o.update(秒); draw(ctx, 宽, 高, o.frame(), { color })
```

| 文件 | 内容 |
|---|---|
| `actions/*.json` | 动作，一个文件一个 |
| `src/ooo.js` | 身体：只算不画，浏览器和 node 都能跑，没有依赖 |
| `src/draw.js` | 画法 |
| `docs/format.md` | 动作文件格式 |
| `AGENTS.md` | agent 怎么加一个新动作 |
| `demo/index.html` | 预览页（`node tools/build.mjs` 生成，单个文件，不联网） |

## 给别人玩的网站

地址 `https://aiz.ink/pub/<site/.token 里的串>/`，单个静态页，源文件在 `site/`。Caddy 直接读 `site/dist/`，所以 `node tools/site.mjs` 跑完，线上就是新的。
加了新动作：在 `site/actions.json` 补一行英文名和按钮剪影取哪一刻（不补也能用），再跑上面那句。改完用 `node tools/site-check.mjs [网址]` 真开浏览器玩一遍，约 45 秒。

## 在界面里（样板）

`demo/ui.html` 是一个仿 me 的假界面，看它怎么在里面走动、替人做事。`ui/roam.js` 管走路（甩手、跳、直线）、粘边的水滴、拉得动的边和跑腿的小人；`ui/template.html` 是界面和编排。改完 `node tools/ui.mjs` 合出页面，`node tools/ui-check.mjs` 乱点 180 次查打断。 `node tools/me-app.mjs <me-app 目录>` 把引擎、走路和动作拷进 me-app 的 `public/ooo-*.js`，那四个文件只在这边改。
