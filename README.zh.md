<div align="center">

  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/logo-dark.svg">
    <img src="docs/readme/logo-light.svg" width="112" alt="OooOo">
  </picture>

  <h1>OooOo</h1>

  一个以 agent 为主体的界面，这个 agent 你看得见。一个大圆点，两个小圆点，一种墨。

  [在浏览器里玩](https://aiz.ink/pub/KZahqoH7Xg5_pO6IMPykqskb/) · [English](README.md)

  <picture>
    <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="docs/readme/states-dark.png">
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/states-light.png">
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/states-dark.gif">
    <img src="docs/readme/states-light.gif" width="600" alt="OooOo 招手、听、想、想到了、敲键盘、派出帮手、看书、抛自己的手、被雪落了一身、抖掉、撑伞、看烟花、打瞌睡、伸懒腰。">
  </picture>

  <sub>一镜到底，十四个动作文件。没有剪接和淡入淡出，每个动作都从上一个停下的地方接着走。</sub>

</div>

## 想法

在大多数 agent 应用里，界面是一个聊天窗口，agent 是窗口里的文字。OooOo 从 agent 出发：它有身体，在屏幕上有自己的位置，你打交道的对象就是它。聊天区还在，是它给你显示信息的地方。

所以屏幕上有事要发生时，由 agent 来做。带你去另一个对话时，它走到那一行，点一下，把新的页面拖进来。给你看预览时，它抓住屏幕的边往外拉。需要你同意时，它走到那个对话上敲门。你也可以戳它，或者把它拎起来扔出去。

它已经在我们自己的 agent 应用里运行，这个想法能走多远还在摸索。

## 用例

### 它带你过去

一个对话做完了。OooOo 荡过去，把那一页拉过来，再抓住屏幕的边把预览拉开。看完以后，它把一切放回原处。

<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="docs/readme/case-guide-dark.png">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/case-guide-light.png">
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/case-guide-dark.gif">
  <img src="docs/readme/case-guide-light.gif" alt="在一个聊天应用里，OooOo 荡到刚做完的那个对话上，把它的页面拉过来，再抓住右边缘把预览拉开。">
</picture>

这是引擎在一个小的假界面里真实运行的画面，不是剪出来的视频。[`demo/ui.html`](demo/ui.html) 是一个更大的、可以自己点着玩的版本，单个文件，直接打开即可。

## 开始用

把它放到一块画布上：

```js
const o = new Ooo({ actions: await (await fetch('./actions/index.json')).json() });
o.play('wave');
setInterval(() => { o.update(1 / 60); draw(ctx, 660, 500, o.frame()); }, 1000 / 60);
```

`Ooo` 来自 `src/ooo.js`，`draw` 来自 `src/draw.js`。它们是普通的 ES 模块，没有依赖，也不用构建。现在还没有 npm 包，克隆仓库或者直接复制文件就行。

## 它长什么样

- 所有东西都是同一种颜色的剪影，没有描边、渐变和明暗。
- 两个形状重叠的地方反色。眼睛是身体上的两个洞。
- 身体和手始终是圆的。用力靠大小、倾斜和手的位置来表现。
- 道具用尽量少的实心形状。沙漏就是两个圆角三角和一股沙子。

因为只有一种颜色，把你页面的文字颜色传给它（`draw(…, { color })`），浅色深色都合适。

## 动作文件

一个动作是一个小的 JSON 文件，写的是身体、手和眼睛要往哪去，以及动起来是什么手感。其余的由弹簧和重力在播放时算出来，所以没有关键帧，任何动作在任何时刻都能被另一个动作打断。

除了名称说明这类标注，[`nod`](actions/nod.json)（点头）的全部内容就是：

```json
{
  "ooo": 1,
  "name": "nod",
  "when": { "events": ["ok"] },
  "steps": [
    { "repeat": 2, "steps": [
      { "for": 0.17, "body": { "squash": 0.16 }, "eyes": "open", "look": [0, -0.8], "feel": "quick" },
      { "for": 0.19, "body": { "squash": -0.03 }, "look": [0, 0.25], "feel": "quick" }
    ] },
    { "for": 0.45, "eyes": "happy", "look": [0, 0] }
  ]
}
```

`when` 写这个动作回应哪些事件，所以你的应用只要说发生了什么，由它自己挑动作：

```js
o.event('done');                       // 挑一个回应 "done" 的动作
o.play(['computer', 'aha', 'cheer']);  // 连着放
o.signal('loud', 0.4);                 // 实时的数值，动作里用 $loud 读
o.feed('{"play":"wave"}');             // 一次一行 JSON，用来流式触发
```

[`actions/`](actions) 里有 33 个动作。有些会留下东西：雪会堆在它头上，直到它抖掉。完整格式见 [`docs/format.md`](docs/format.md)。

## 加一个动作

1. 找一个相近的动作，复制成 `actions/<名字>.json`，改里面的步骤。
2. 运行 `node tools/check.mjs <名字>`。它先检查格式，再真的播放一遍，看动作有没有出画面、能不能停下来、和别的动作互相打断时会不会跳。
3. 运行 `node tools/build.mjs && node tools/strip.mjs out.png <名字>`，看生成的图。只看剪影认不出它在做什么，就继续改。这一步需要 Chrome。

编程 agent 也能照着做。[`AGENTS.md`](AGENTS.md) 里有步骤和画法的规矩，所以这样一句话就够了：

> 读 AGENTS.md，加一个 OooOo 吹蜡烛的动作。

## 让它操作你的界面

[`ui/roam.js`](ui/roam.js) 负责让它在页面里走动。你给它一块铺满屏幕的画布和一个站的地方，它给你几个动词：

```js
const roam = new Roam({ canvas, actions, home: () => [60, 80], ledges: () => [] });
roam.wake();

roam.run(async () => {
  await roam.go(() => { const r = row.getBoundingClientRect(); return [r.right - 40, r.top]; });
  await roam.reach(1, () => { const r = row.getBoundingClientRect(); return [r.right - 12, r.top + 8]; });
  row.click();
  await roam.go(roam.home);
});
```

位置都写成函数，所以版面变了它也跟得上。再调用一次 `run`，它会放下手上的事，从当时的位置开始做新的。能拖的边是 `Curtain` 对象；怎么接到页面上，可以看演示页的源文件 [`ui/template.html`](ui/template.html)。

这一层比其他部分新，接口可能还会变。

## 许可证

本项目采用 [MIT 许可证](LICENSE)。
