# 动作文件格式（ooo: 1）

一个动作一个 JSON，文件名就是 `name`。

```json
{
  "ooo": 1,
  "name": "nod",
  "title": "点头",
  "about": "好的",
  "when": { "events": ["ok"] },
  "tags": ["social"],
  "steps": [
    { "repeat": 2, "steps": [
      { "for": 0.17, "body": { "squash": 0.16 }, "eyes": "open", "look": [0, -0.8], "feel": "quick" },
      { "for": 0.19, "body": { "squash": -0.03 }, "look": [0, 0.25], "feel": "quick" }
    ] },
    { "for": 0.45, "eyes": "happy", "look": [0, 0] }
  ]
}
```

## 坐标
大圆点半径是 1，站着时圆心在 (0,0)，地面 y = -1，y 向上。画面大约横 ±3.3、高到 3。`tilt` 是弧度，正数往右倒。

## 一步（step）
写的是**目标**，不是位置。身体会用 `feel` 的手感赶过去，不一定在这一步里到达。没写的 `body`、手、眼睛和视线保持上一步的目标；`wave`、`emit` 不写就停。动作开头，一切目标先回到“站好、手垂在两边、眼睛睁开”。

| 字段 | 意思 |
|---|---|
| `for` | 停留几秒 |
| `until` | 等到 `landed`（落地）、`settled`（停稳）或 `$信号` 为真，最多 6 秒 |
| `feel` | `limp` 瘫、`soft` 软、`easy` 平常（默认）、`quick` 利落、`bouncy` 弹、`stiff` 硬；或 `[每秒几次, 阻尼]` |
| `body` | `x` `y` `size` `squash`（正压扁、负拉长）`tilt`。身体始终接近圆，`squash` 写多大都只会微微变形；要表现用力，用 `size`、`tilt` 和手 |
| `hands` / `left` / `right` | 手势名，或 `{pose, on, x, y, size}`。手永远是圆的 |
| `eyes` | 眼神名，或 `{pose, x, y, size, squash, tilt, curve, left: {…}, right: {…}}`，见下面 |
| `look` | 看哪：`[x, y]`（-1 到 1）、`"free"` 自己东张西望、`"$pointer"` 跟指针 |
| `wave` | 在目标上叠加来回动：`{"right.x": {amp, hz, shape, phase, alt, sync}}`。`shape` 有 `sine` `tap`（敲）`bob` `noise` `scan`（慢慢扫过去、快速回头，像读一行字）；能动的有 `body.*`、`hands/left/right` 的 `x` `y` `size`、`look.x` `look.y`；`fade: true` 在这一步里越晃越小；`sync: "beat"` 跟拍子，`hz` 变成每拍几次 |
| `hop` | 跳多高。蹲、起、落、压扁都自动 |
| `emit` | 放出小东西，见下面。`burst` 一次几个，`rate` 每秒几个 |
| `shed` | 把头上堆着的雪全甩掉，数字是力度 |
| `props` | 动道具，见“道具” |
| `mouth` | 张嘴，0 是闭上，打哈欠约 0.27 |
| `dark` | `[x, y]` 关灯：黑白对调，从这一点漫开；`false` 开灯。动作结束自动开灯 |
| `hide` | 收起哪些道具 |
| `blink` | 眨一下眼 |
| `hold` | 这一步里不许被打断 |

另有三种组合：`{"repeat": 3, "steps": […]}`；`{"pick": [[…], […]]}` 每次随机走一条；`{"if": "$tap", "steps": […], "else": […]}` 看信号走哪条。

`for` 和 `until` 可以一起写：等到条件成立，最多等 `for` 秒。

## 眼睛（eyes）
现成眼神：`open` 睁着、`wide` 睁大、`happy` 笑、`shut` 闭上、`sleepy` 困、`squint` 眯、`sad` 难过、`angry` 生气。
`squash` 越大眼睛越扁；`curve` 正数是笑眼，负数是闭着的眼；`x` 往外为正。眨眼是自动的。两只眼可以不一样：`{"pose": "open", "left": {"size": 0.2}, "right": {"size": 0.13}}`。

## 手放在哪（on）
- `face`：贴在身体上，跟着歪头、压扁走。手和身体重叠的地方反色。手尽量压着身体的轮廓放，露出半个来；整只手落在身体里面会像多了一只眼睛。
- `side`：身体旁边，会被身体甩得慢半拍。
- `world`：固定在地面坐标里。
- 道具名：固定在道具上，比如键盘。

`face` 和 `side` 的 `x` 往外为正，左右自动镜像。现成手势：`rest` 垂着、`out` 张开、`up` 举起、`tuck` 收在身前、`chin` 托下巴（配单手用）、`cheeks` 捧脸、`brow` 搭额头（配单手用）。

## 小东西（emit）
每种都有自己的样子和物理，不要用圆点代替。
- `snow` 雪花：飘下来，落在头上堆成雪帽子，落在地上积起来。身体拧得够快才会一块一块甩掉。
- `firework` 烟花：`{"burst": 1, "at": [x, y]}`，从地面拖着尾巴升到那里再炸开，前后约 1.5 秒。
- `rain` 雨：打在伞、身体和地面上会溅开。`mini` 帮手：`{"burst": 1, "hand": "right"}`，那只手睁开眼睛、变成一个小的它，约 0.8 秒后跳下来跑出画面，身体边上再长出一只新手。`pop` 手上迸出的短线，击掌用。
- `gust` 气流：从嘴边吹出去，`burst` 用 3。`drop` 水滴：落地溅开。`dust` 跳起时脚边的尘土，`burst` 用 2。
- `z` `heart` `note` `bang` `ask`：睡着、爱心、音符、感叹号、问号。

## 数字
任何数字都可以写成 `[2, 4]`（每次随机取）或 `"$loud*0.5+0.1"`（跟着实时信号走）。

现成的信号：`edge` 画面右边缘的 x（要出画面的动作用它，并写上 `"offstage": true`）；`pokex` `pokey` 用户点在身体的哪里；`tap` 等击掌时点中了手；`px` `py` 指针；`loud` 音量；`bpm` 拍速。

## 道具
`"props": {"laptop": {"at": [1.35, -1], "shapes": [{"line": [[-0.55, 0.05], [0.5, 0.05]], "w": 0.1}]}}`

- `on` 是放在哪：不写是固定在世界里；`face` 贴着身体；`head` 戴在头顶；`left` `right` 拿在手里，跟着手走。`at` 是相对那里的位置。
- 还可以写 `tilt` `size` `sx`（左右压扁，伞收着是 0.13）`v`，以及 `"hidden": true`（一开始不出现）。
- 形状有 `dot [x,y,r]`、`bar [x,y,宽,高,圆角]`、`line`、`poly`、`ring [x,y,r]`、`path`（SVG 路径，y 向上）、`sand`（沙漏，`v` 是漏了多少），加 `"cut": true` 是挖掉。道具之间连成一片，和身体、手重叠的地方反色。
- `roof: {x, y, r, h}` 能挡雨，雨水从两边滴下来。
- 步骤里用 `"props": {"glass": {"v": 0.5, "tilt": 3.14}}` 去动它，也有手感；`v` 在这一步里匀速走到；`"show": 1` 出现、`0` 收起；`"now": true` 立刻到位。

## 什么时候出现（when）
- `events`：系统里发生的事。现有 `greet` `ok` `done` `fail` `think` `idea` `working` `search` `notify` `listen` `confused` `praise` `music` `wake` `sleep` `snow` `clear` `festival` `pointer` `reading` `waiting` `delegate` `rain` `bedtime` `high-five` `poked` `poked-lots`。同一个事件可以有很多动作，每次挑一个，刚放过的少挑。
- `dates`：`"12-31..01-02"` 或 `"10-01"`。到了日子，它发呆时会自己演。
- `hours`：`[0, 6]`。

`tags` 里有 `fidget` 的是平时的小动作。`weight` 调出现的机会。

## 流式
`feed()` 一次吃一行 JSON，可以边生成边演：

```
{"event":"think"}
{"step":{"for":0.4,"eyes":"wide","look":[1,0]}}
{"step":{"until":"landed","hop":0.6,"hands":"up"}}
{"stop":true}
{"signal":{"loud":0.4}}
{"play":["aha","cheer"],"when":"after"}
```
`when`：`soon`（默认，等到能打断的地方）、`after`（排队）、`now`（立刻）。
