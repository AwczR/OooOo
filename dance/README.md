# 跟着音乐跳舞（原型）

给它一首歌的分析结果，它就能跳：身体踩拍子，右手跟主角乐器，左手跟配角。不是逐帧录好的，动作和 `actions/` 里的一样是目标加弹簧，随时能打断、能接别的动作。

```js
import { Ooo } from '../src/ooo.js'; import { Dancer } from './conductor.js';
const o = new Ooo({ actions: [...actions, ...moves], autonomy: false }), d = new Dancer(o, song);
d.step(歌放到第几秒, 过了多久); draw(ctx, w, h, o.frame()); // 每一帧
```

- `conductor.js` 听音乐：把引擎的拍号对到歌的拍子上，每一帧发信号，在小节线上换动作。安静时摇，热闹时跳，没声音就停下来看你，结尾鞠躬。
- `moves/*.json` 是动作，格式见 `docs/format.md`。多用了这些信号：`rx ry rs` `lx ly ls`（右手、左手的横、竖、大小，约 -1 到 1）、`open`（嘴，只跟人声）、`bob`（颠多高）、`jump` `high`（起跳、跳多高）。
- 歌的数据：`{fps, n, beats?: [秒…], tracks: [{name, kind, loud[], pitch[], sal[], notes: [[起, 止, 力度, 音高, 亮度]…]}]}`。`kind` 是 `bow` 弓弦、`pluck` 拨弦、`hop` 键盘和吉他、`hit` 鼓、`sing` 人声和其他；`sal` 是谁当主角的权重。没有 `beats` 就从音符里找拍子，不如从音频里找得准。
- `node dance/check.mjs 歌.json…` 从头跳到尾，量落地、颠、落手离拍子和音符多远，有没有瞬移、出画面。

拍子是几拍一小节、哪一拍是重拍，都是按起音轻重猜的，会猜错。
