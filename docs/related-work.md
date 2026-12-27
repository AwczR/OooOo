# OooOo 相关工作调研（Related Works）

> 调研时间：2026-12-27（GitHub 星数、许可证与更新时间均通过 `gh api` 于当日实时核验）

## 结论

1. **按整套方案查重，目前没有找到已公开发布的同方案项目。** 市面上已有大量 AI Agent 状态桌宠、程序化机器人眼睛库和面向 Agent 的动画脚本引擎，但还没有看到把**“单墨剪影反色设计语言 + 无关键帧弹簧物理动作引擎 + 面向 LLM 的声明式/流式 JSON 动作格式与自检闭环 + 角色亲自执行宿主 UI 交互与转场”**合为一体的开源项目或产品。
2. **局部维度已经非常拥挤，定位必须精准避坑。** “给 AI Agent 配一个实时演状态的小角色”在 2026 年已是热门赛道（`pixel-agents` 过万星、`clawd-on-desk` 近七千星、`busy-clawd` 已做到站在对话框上派小帮手）；“给 Agent 写动画 Skill/CLI”也已有 `Rive CLI`、`LottieFiles/motion-design-skill`、`CharAI`、`Ajian-Motion`。
3. **OooOo 真正站得住脚的差异化在于“角色即 UI 交互执行器”与“设计语言级极简物理引擎”。** 现有 AI 桌宠几乎都是不碰宿主界面的旁观挂件，而 OooOo 试图让极简剪影角色自己去拉侧栏、带路切对话，并用零依赖的 JSON 目标手感格式让 Agent 可安全扩展动作。
4. **开源与命名可行，但 npm 包名需换写法。** GitHub 公开仓库中没有高星同名项目（`AwczR/OooOo` 无冲突，仅存在 2011 年注册、含 1 个公开仓库的个人账号 `github.com/ooooo`）；但 npm 的 `ooooo` 已被 2023 年的 `0.0.0` 空包占用，建议发布时使用 `ooooo-js` / `ooooo-ui` 或 scoped 包名。许可证首选 **MIT**。

---

## 一、整套方案查重（按模块拆解）

OooOo 的完整方案由五块耦合组成：① 极简单墨剪影 + 重叠处反色的产品设计语言；② 基于弹簧与重力的无关键帧实时物理动作（随时可打断、带积雪/甩掉等物理后果）；③ 面向意图与手感的声明式 JSON 格式（`ooo: 1`）与行级流式 `feed()`；④ Agent 自主新增动作的完整闭环（`AGENTS.md` + 静态/打断检查器 + 连环画自检）；⑤ 深入聊天界面、代替传统 UI 动效执行界面操作（甩手粘边荡过去、拉侧栏帘子、手变小人派 subagent）。

按整套方案在 GitHub 与公开网络检索，**未发现已做过同一整套方案的项目**。现有相关工作各自只覆盖其中一到两块：

| 方向类别 | 代表项目 / 产品 | 覆盖了 OooOo 的哪部分 | 缺失了 OooOo 的哪部分 |
|---|---|---|---|
| **AI 编程 Agent 状态桌宠 / 虚拟办公室** | `clawd-on-desk`、`busy-clawd`、`pixel-agents`、`CrossPet`、`Star-Office-UI`、`HachimoDock` | 实时响应 Agent 状态（思考、读写、派 subagent、等确认）、贴边探头、节日/时段动作 | 几乎全是预制像素帧/GIF/立绘，不做无关键帧弹簧物理；定位为“旁观挂件”，不代替宿主 UI 动效去拉面板、切页面；无面向 Agent 的动作 DSL |
| **极简圆球 / 语音球 UI 组件** | `orbling`、`voiceorbs`、`AI-Orb`、OpenAI Voice Orb | 极简几何圆球形象、实时状态切换与音频响应、`orbling` 带弹簧物理与简单表情 | 固定在组件框内不漫游、不操作周围 UI；表情与动作写死在代码里，无 JSON 动作格式、无流式动作脚本和 Agent 扩展闭环 |
| **桌面机器人程序化眼睛 / 极简脸** | `RoboEyes`、`m5stack-avatar`、`stack-chan`、`groki-bot`、Anki Vector/Cozmo、EMO、Eilik | 极简几何面部、参数插值平滑打断、自动眨眼与闲置微动作 | 面向硬件 OLED/嵌入式屏幕，大多只有眼睛或静态脸、无手部和道具物理；通过 C++/JS 命令调用，不涉及桌面/网页 UI 布局交互 |
| **声明式动作格式 + Agent 扩展** | `CharAI`、`Ajian-Motion`、`Rive`（State Machine + Rive CLI）、`LottieFiles/motion-design-skill`、ECA 标准 BML/SAIBA（`AsapRealizer`） | 声明式脚本/状态机、Agent 通过 Skill/CLI 编写或生成动画、参数化程序动作 | `CharAI` 是面向视频导出的纯时间函数 `seek(t)` 而非实时可打断弹簧 UI 化身；`Ajian-Motion` 是 3D 骨骼；`Rive` 依赖专有 `.riv` 编辑器/账号；BML/SAIBA 面向 3D 拟真语音虚拟人且生态陈旧 |
| **经典桌面/网页宠物与通用动画库** | `clippy.js`、`felixrieseberg/clippy`、`oneko.js`、`VPet`、`BongoCat`、Desktop Goose、Shimeji-ee、`Motion`、`GSAP`、`Lottie`、`Spine`、`Theatre.js` | 屏幕/网页内移动与点击互动，或底层弹簧/补间动画能力 | 传统桌宠靠雪碧图/Live2D 驱动且与 AI 工作流脱节；底层动画库只提供通用动效原语，不包含人格化设计语言和角色行为协议 |

---

## 二、最接近的 11 个开源项目（主证据表）

以下 11 个仓库从 30+ 候选项目中筛选出与 OooOo 最接近的代表，星数、许可证和最后推送时间均通过 `gh api` 于 2026-12-27 核验。

| # | 项目与链接 | 它是什么 | 和 OooOo 重合在哪 | 和 OooOo 不同在哪 | 星数 | 许可证 | 最近更新（pushed） |
|---|---|---|---|---|---|---|---|
| 1 | [samyin999/busy-clawd](https://github.com/samyin999/busy-clawd) | 站在 Claude Code 桌面端和终端输入框上的像素小螃蟹，实时演练 Agent 的每一步工具调用 | 嵌在聊天界面核心位置；**每个 subagent 派出一个 mini 帮手（和 OooOo“手变成小 subagent”的想法重合，后者不能当作独特之处）**；用纸飞机/信件表示跨对话传消息；有 26 种闲置小动作和点击互动 | 明确“不改动 Claude Code 任何界面交互”（纯旁观装饰）；使用像素风角色与硬编码 TypeScript 行为，没有通用 JSON 动作格式，也不做无关键帧弹簧物理 | 451 | MIT | 2026-12-27 |
| 2 | [rullerzhou-afk/clawd-on-desk](https://github.com/rullerzhou-afk/clawd-on-desk) | 跨平台 AI 编程 Agent 桌面宠物，支持 Claude Code、Codex、Cursor 等 20+ 工具 | 12 种 Agent 状态映射、眼神跟鼠标、戳一戳反应、拖到屏边进入探头模式、待确认时弹卡片提醒、多 subagent 表现 | 独立 Electron 桌宠而非聊天界面内生组件；动画基于预制素材/图集（支持导入主题包），不能操作宿主 UI 布局，也没有 Agent 自写新动作的格式 | 6,980 | AGPL-3.0 | 2026-12-27 |
| 3 | [kochjar/orbling](https://github.com/kochjar/orbling) | 面向 AI 助手的 React 动效圆球头像组件，带眼睛和 14 种 mood（Fourteen moods） | 极简圆球 + 表情的 AI 化身形态；内部有自研 `spring.ts`/`puppet.ts` 程序化物理和 14 种 mood（thinking/working/reading/asking 等，外加默认 idle） | 固定尺寸的局部组件，不会离开位置去操作 UI；14 种 mood 写死在 TS 代码中，没有 JSON 动作文件、无流式 `feed()`、无手部和道具交互 | 20 | MIT | 2026-12-26 |
| 4 | [riponcm/CharAI](https://github.com/riponcm/CharAI) | 零依赖 2D 角色程序化动画引擎与 AI Agent Skill，用 `.char` 文本脚本导演角色动作 | 零依赖 JS 引擎 + 极轻声明式文本格式 + 专门的 `SKILL.md` 和校验脚本让 Agent 自主编写与扩展角色动作 | 面向短片/视频导出的确定性纯时间引擎 `seek(t)`（适合 Remotion/MP4），不支持实时任意打断的弹簧物理，画的是拟人卡通角色，不用于 UI 交互 | 34 | Apache-2.0（角色 CC BY 4.0） | 2026-12-27 |
| 5 | [rive-app/rive-wasm](https://github.com/rive-app/rive-wasm) / [rive-runtime](https://github.com/rive-app/rive-runtime) | 交互式 2D/3D 矢量动画引擎与运行库，带 State Machine，2026 年已推出面向 coding agent 的 Rive CLI | 状态机驱动实时混合与随时打断；支持指针跟随、数值信号输入；已支持让 AI Agent 通过 CLI 创建和迭代交互角色 | `.riv` 为专有二进制格式，导出依赖 Rive 账号（免费导出带启动水印）；偏向通用美术资产管线而非极简零依赖文本格式，也不自带 UI 漫游/帘子交互 | 1,085 / 1,305 | MIT（运行库） | 2026-12-26 |
| 6 | [pixel-agents-hq/pixel-agents](https://github.com/pixel-agents-hq/pixel-agents) | 把终端里的 AI 编程 Agent 可视化为在像素办公室里工位干活的小人（VS Code 扩展 + 独立 Web） | 把多 Agent 与 subagent 的状态可视化，且提供 Pixel Office MCP 允许 Agent 自己重排办公室、召唤帮手和互发消息 | 形态是“像素风俯视角虚拟办公室”面板，不是极简单一化身，也没有代替聊天界面本身的切换、拉栏等 UI 动效 | 10,798 | MIT | 2026-12-14 |
| 7 | [lokicorvus/crosspet](https://github.com/lokicorvus/crosspet) | 跨 AI 桌宠，随当前使用的模型（Claude/GPT/Gemini/DeepSeek 等）切换形象并同步动作 | 贴边探头、按时段打招呼、按节日自动换装（类似 OooOo 的 `when.dates`/`hours`）、迷你帮手、戳/甩互动 | 二次元角色立绘 + 固定状态配图，非程序化物理与反色剪影；定位为独立桌面挂件，不介入宿主界面操控 | 902 | 代码 MIT；立绘 CC BY-NC-SA 4.0 | 2026-12-27 |
| 8 | [FluxGarage/RoboEyes](https://github.com/FluxGarage/RoboEyes) | Arduino/OLED 屏幕上的平滑程序化机器人眼睛库（同生态还有 [stack-chan/m5stack-avatar](https://github.com/stack-chan/m5stack-avatar) ★247 MIT） | 极简纯几何单色眼睛、所有表情/视线变化都靠实时插值平滑过渡可打断、带自动眨眼和闲置漫游眼神 | 面向嵌入式 C++/OLED 硬件；只有眼睛（无身体、无手、无道具和物理后果），靠函数调用控制而非声明式 JSON 文件，不涉及 Web/桌面 UI | 1,018 | GPL-3.0 | 2026-11-17 |
| 9 | [Ajian-Motion/ajian-motion](https://github.com/Ajian-Motion/ajian-motion) | 开源程序化人体动作引擎，带离线预览器、JSON/BVH 导出和 Codex Skill / `AGENTS.md` | 程序化生成动作而非纯关键帧手 K；明确把 `AGENTS.md` 和 Skill 作为一等入口，让 Agent 自主编排动作并导出 JSON | 面向 3D 51 关节人形骨骼（Blender/WebGL 场景），偏向离线动作生成与重定向，而非轻量化 Web 2D 极简 UI 化身 | 347 | MIT（模型素材非商用） | 2026-12-26 |
| 10 | [clippyjs/clippy.js](https://github.com/clippyjs/clippy.js) / [felixrieseberg/clippy](https://github.com/felixrieseberg/clippy) | 经典网页版 Clippy 助手库（`clippy.js`）及 2025 年带本地 LLM 的桌面复刻版（`felixrieseberg/clippy`） | 把助手人格化直接放进网页/桌面界面，提供按名字播放动作、动作队列和自动随机闲置动作的 API | 完全依赖微软原始预渲染雪碧图帧，无法任意时刻物理打断衔接、无法扩展新动作，也只是漂浮提示而非界面交互执行器 | 2,879 / 1,421 | MIT | 2022-12-01 / 2025-11-15 |
| 11 | [adryd325/oneko.js](https://github.com/adryd325/oneko.js) | 极简零依赖单文件 JS 脚本，在任意网页上放一只追着鼠标跑的像素小猫 | 极轻、零依赖、可直接嵌进任何网页并满屏自由移动（与 `demo/ui.html` 的网页满屏活动有精神传承） | 经典像素精灵帧循环，只追鼠标和发呆，没有语义事件、物理动作格式、Agent 扩展或 UI 元素操控 | 1,373 | MIT | 2026-12-02 |

### 补充参照（其余高星生态、商业产品与学术标准）

以下项目或产品虽不在“最接近的 11 个”之内，但在对外叙事和查重时经常被拿来对照：

- **AI 伴侣 / 硬件桌宠 / 像素看板**：[moeru-ai/airi](https://github.com/moeru-ai/airi)（★52,628，MIT，pushed 2026-12-27，Live2D/VRM AI 虚拟主播容器）、[Open-LLM-VTuber/Open-LLM-VTuber](https://github.com/Open-LLM-VTuber/Open-LLM-VTuber)（★15,467，MIT，pushed 2026-05-15，语音+Live2D）、[ringhyacinth/Star-Office-UI](https://github.com/ringhyacinth/Star-Office-UI)（★7,634，代码 MIT，pushed 2026-03-11，像素风 AI 办公室看板）、[ai-maker-lab/HachimoDock](https://github.com/ai-maker-lab/HachimoDock)（★1,188，非商用源码可见，pushed 2026-12-24，ESP32-P4 桌面小屏+Agent 状态宠物）、[JosssphZhou/groki-bot](https://github.com/JosssphZhou/groki-bot)（★249，BSL-1.0，pushed 2026-11-24，M5Stack 桌面机器人，15 种程序化表情）、[stack-chan/stack-chan](https://github.com/stack-chan/stack-chan)（★1,980，Apache-2.0，pushed 2026-12-27，开源桌面小机器人）。
- **传统桌面宠物**：[ayangweb/BongoCat](https://github.com/ayangweb/BongoCat)（★25,374，Apache-2.0，pushed 2026-10-28，跟随键鼠敲击的跨平台桌宠）、[LorisYounger/VPet](https://github.com/LorisYounger/VPet)（★7,413，Apache-2.0，pushed 2026-12-26，WPF 开源桌宠与创意工坊）、[Adrianotiger/desktopPet](https://github.com/Adrianotiger/desktopPet)（★1,190，MIT，pushed 2026-12-08，经典 eSheep 复刻）、[Desktop Goose](https://samperson.itch.io/desktop-goose)（闭源，会抢鼠标、拖出窗口的桌面鹅，是“角色直接干涉桌面 UI”的经典先例，但偏恶搞且无格式/无 Agent 集成）、[Shimeji-ee](https://kilkakon.com/shimeji/)（经典桌面爬窗宠物，靠 XML 行为树 + 静态 PNG 帧驱动，社区维护多分支如 [gil/shimeji-ee](https://github.com/gil/shimeji-ee) ★64）。
- **通用 Web 动画引擎与 Agent 技能**：[motiondivision/motion](https://github.com/motiondivision/motion)（★37,494，MIT，pushed 2026-12-27）、[airbnb/lottie-web](https://github.com/airbnb/lottie-web)（★33,454，MIT，pushed 2025-09-01）、[greensock/GSAP](https://github.com/greensock/GSAP)（★33,146，Standard "no charge" license，pushed 2026-11-04）、[theatre-js/theatre](https://github.com/theatre-js/theatre)（★13,451，Apache-2.0，pushed 2024-08-14）、[EsotericSoftware/spine-runtimes](https://github.com/EsotericSoftware/spine-runtimes)（★5,423，Spine Runtimes License，pushed 2026-12-24）、[LottieFiles/motion-design-skill](https://github.com/LottieFiles/motion-design-skill)（★5,152，MIT，pushed 2026-11-23，教编码 Agent 动效原则并配 MCP 导出 Lottie）、[Harriszed/mascot-studio](https://github.com/Harriszed/mascot-studio)（★28，无许可证，pushed 2026-10-14，62 个 SVG/GIF 状态 + Agent 创作 skill）、[amunozdev/voiceorbs](https://github.com/amunozdev/voiceorbs)（★81，MIT，pushed 2026-09-28）与 [weeeha/AI-Orb](https://github.com/weeeha/AI-Orb)（★12，MIT，pushed 2026-12-23，语音球组件）。
- **商业硬件/产品与学术标准**：**Anki Vector / Cozmo**、**[EMO](https://living.ai/emo/)**、**[Eilik](https://energizelab.com/eilik)** 是程序化参数眼睛的商业标杆（可平滑混合表情和视线）；**OpenAI ChatGPT Voice Mode Orb** 与 **xAI Grok Companions（Ani / Rudi）** 分别代表了“极简抽象语音球”和“重美术 3D/二次元伴侣”两个极端；学术界具身对话代理（ECA）的 **SAIBA / BML（Behavior Markup Language）** 标准（开源实现如 [ArticulatedSocialAgentsPlatform/AsapRealizer](https://github.com/ArticulatedSocialAgentsPlatform/AsapRealizer) ★6 LGPL-3.0、[saiba/OpenBMLParser](https://github.com/saiba/OpenBMLParser) ★7 MIT）早在十多年前就提出“声明式行为描述与渲染器解耦”，但服务于 3D 拟真语音虚拟人，与轻量前端交互设计语言不在同一时代语境。

---

## 三、OooOo 的独特之处与对外叙事避坑

### 能说清楚的 5 个独特之处

1. **角色亲自执行界面交互，而不是浮在界面外面的旁观挂件。**
   现有 AI 桌宠（`clawd-on-desk`、`busy-clawd`、`CrossPet`）都只是读取 Hook 事件在旁边演戏；OooOo 在 `demo/ui.html` 里把角色本身变成了界面动效层——甩手粘边荡过去带你切对话、直接伸手拉动和推回侧栏帘子、手碰边缘呈水滴粘连。这是整个调研里最稀缺的切入点（注：用小号分身代表 subagent 这点在 `busy-clawd` 里已有重合，不应单列为独特之处）。
2. **“一种墨、全是剪影、重叠反色”的产品设计语言约束。**
   大圆点身体 + 镂空眼睛 + 两个小圆点手，零描边、零渐变、零多色贴图，连道具（伞、书、沙漏、台灯）和粒子（雪、雨、烟花）都遵守同一几何和反色语法。它不像游戏像素贴纸或二次元立绘那样与现代极简应用冲突，天然适配深浅色模式和品牌级 UI。
3. **基于“目标 + 手感”的无关键帧物理引擎，且动作留有跨步骤物理后果。**
   动作 JSON 不写逐帧坐标，只写目标姿态与 `feel`（阻尼/频率手感），由 240Hz 子步弹簧和重力实时结算，任意时刻切动作都不会跳变；同时状态会真实累积（雪堆在头顶 45 格弧线上，必须等身体拧动加速才会甩掉；雨会被伞顶 `roof` 挡住并从伞沿滴落）。
4. **面向 Agent 的“写格式 → 跑检验 → 看连环画”完整扩展闭环 + 行级流式 `feed()`。**
   单动作单 JSON（`ooo: 1`），无外部依赖、浏览器与 Node 同构；支持边生成边演的 NDJSON 流式协议，配合 `AGENTS.md`、`check.mjs`（自动查出界、死循环、任意时刻打断跳变）和 `strip.mjs`（导出无文字剪影连环画供视觉自检），把“让 Agent 自己加新动作”变成了可验证工程流，而不是空泛的 Prompt。
5. **交互语义、时间节律与实时信号收束进同一份小协议。**
   同一套 JSON 原生支持 `events`/`dates`/`hours` 自主调度、`repeat`/`pick`/`if` 逻辑分支，以及 `$loud`/`$bpm`/`$pointer`/`$tap`/`$pokex` 等实时信号表达式绑定，几 KB 代码就能覆盖语音起伏、音乐节拍、节日彩蛋和交互击掌。

### 应避免的说法（会被开源社区立刻指出“早就有了”）

- **避免说：“首个实时可视化 AI Agent 工作状态的小角色 / 桌宠”或把“派 mini 小人代表 subagent”当独特卖点。**
  社区已有 `pixel-agents`（★10.8k）、`Star-Office-UI`（★7.6k）、`clawd-on-desk`（★7.0k）、`busy-clawd`（★451）、`CrossPet`（★902）；尤其 `busy-clawd` 已经实现了“贴在聊天框上 + 每个 subagent 派一个 mini 帮手 + 敲键盘 + 发消息”。
- **避免说：“首创无关键帧/程序化平滑打断的极简角色动画”。**
  机器人圈有 Anki Vector/Cozmo、`RoboEyes`（★1k）、`m5stack-avatar`；前端圈有 `Rive` 状态机、`orbling` 弹簧小圆球，以及 `Motion` 等通用弹簧库。
- **避免说：“首创让 AI Agent 自己编写/扩展角色动画”。**
  `Rive` 已主打“agent-native 2D/3D engine”和 Rive CLI；`LottieFiles/motion-design-skill`（★5.1k）、`CharAI`、`Ajian-Motion` 都已把 Agent Skill/AGENTS.md 做成卖点。
- **避免说：“首创声明式角色行为描述语言”。**
  学术界具身对话代理在 2006 年前后就提出了 SAIBA/BML 标准；`CharAI` 的 `.char` 脚本也走声明式路线。
- **避免把贴边探头、戳一戳、节日彩蛋当核心创新讲。**
  这些在 `clawd-on-desk`、`CrossPet`、`VPet` 中已是标配，放进“交互细节/趣味特性”里即可，不要放进第一句核心卖点。

> **建议的对外一句话定位（参考）**：
> *A single-ink procedural character engine & motion language for AI interfaces — no keyframes, pure spring physics, streamable JSON actions an agent can author itself, built to act as your UI rather than sit on top of it.*
> （中文意译：面向 AI 界面的单墨剪影程序化化身与动作语言——无关键帧、纯弹簧物理、支持流式触发且可由 Agent 自主扩展的 JSON 动作格式，直接替界面完成交互，而不只是浮在角落的桌宠。）

---

## 四、开源准备：撞名、许可证与首页呈现参考

### 1. 撞名排查（2026-12-27 实测）

| 平台 | 排查对象 | 现状 | 风险与建议 |
|---|---|---|---|
| **GitHub 仓库** | `OooOo` / `ooooo` | 公开仓库中无任何高星同名项目。仅有两个极冷门精确同名仓库：`WdsUtilidades/ooooo`（★4，2023 年停更）、`LolloTYP/Ooooo`（★0）。相近名 `schollz/oooooo`（6 个 o，★62）与 `schollz/oooooooo`（8 个 o，★37）是音频磁带循环工具，完全不同领域。 | **仓库级无冲突**，`AwczR/OooOo` 可直接公开。但纯字母 `OooOo` 在口头/搜索时易数错字母个数，首页标题旁建议用图形或副标题点明视觉含义（如大 `O` 是身体、小 `o` 是手，或者固定英文副标）。 |
| **GitHub 用户/组织** | `github.com/ooooo` | **已被占用**：2011-02-02 注册的个人账号，有 1 个公开仓库（0 星 fork `ooooo/picolibc`），0 粉丝。 | 无法注册名为 `ooooo` 的 GitHub Organization；若未来建组织可用 `ooooo-dev` / `ooooo-motion` 等。 |
| **npm Registry** | `ooooo` | **已被占用**：2023-04-29 由 `sifer` 发布的 `0.0.0` 空占位包（无描述、无实际代码，ISC 许可）。npm 包名不区分大小写，因此 `OooOo` 无法直接发布为 `ooooo`。 | 实测 `ooooo-js`、`ooooo-ui`、`ooooo-core`、`oo-oo-o` **均未注册（404）**；也可用 scoped 包名（如 `@awczr/ooooo`）。建议尽早占位。 |

### 2. 同类项目常用许可证

- **前端组件、动作引擎与 Agent Skill 几乎一边倒采用 MIT**（`motion`、`lottie-web`、`rive-wasm`/`rive-runtime`、`oneko.js`、`pixel-agents`、`busy-clawd`、`ajian-motion`、`orbling`、`voiceorbs`、`m5stack-avatar`、`motion-design-skill`），其次是 **Apache-2.0**（`CharAI`、`stack-chan`、`VPet`、`BongoCat`、`theatre`）。
- **带高美术投入或原创二次元 IP 的桌宠产品**才倾向于拆双协议或加商业限制（如 `CrossPet` 代码 MIT + 立绘 CC BY-NC-SA 4.0，`clawd-on-desk` 用 AGPL-3.0，`HachimoDock` 用非商用源码可见）。
- **建议**：OooOo 的目标是成为一套**可被广泛复用和二次创作的极简设计语言与零依赖引擎**，没有重型手绘美术资产包袱，**直接选 MIT 许可证**最利于前端接入和开源扩散。

### 3. 优秀同类仓库首页（README 第一屏）参考（4 个实测案例）

| 仓库 | 第一屏怎么排版 | 为什么好 | OooOo 可直接借鉴的点 |
|---|---|---|---|
| **[samyin999/busy-clawd](https://github.com/samyin999/busy-clawd)** | 零 badge 开场 → 标题 + 一句定位 → **一张真实比例嵌在聊天框上的连续故事动图 `response.gif`** → 极简安装 → **3×2 表格排 6 张场景 GIF**（每格配粗体标题 + 一句说明）。 | 极其克制，3 秒就能看懂角色在真实软件里干什么，不浮夸，动图本身就是最好的文档。 | **最适合 OooOo 模仿的主骨架**：主图直接录 `demo/ui.html` 的一条连贯 UI 动图（带路切对话 → 拉开侧栏 → 手变小人派 subagent → 敲门确认），下面用 3×2 网格放 6 个最具代表性的动作 GIF（如下雪堆帽+抖掉、打伞挡雨、翻书、等沙漏、击掌、关灯催睡）。 |
| **[riponcm/CharAI](https://github.com/riponcm/CharAI)** | 顶部用 `<picture>` 做**深浅色主题自适应的动态 WebP 头图** → 自定义简洁链接栏（含 `Try it in your browser` 和 `Agent skill`）→ 一句话定位 → **“一个角色演十个场景”的同屏多宫格动图**（注明每个脚本仅 ~240 字节）。 | 完美契合“轻量声明式格式 + 浏览器直玩 + Agent 可扩展”的项目气质，深浅色适配让单色/极简画面在 GitHub 亮暗模式下都不翻车。 | OooOo 本身是单墨剪影且支持黑白反色，非常值得用 `<picture>` 做**亮/暗双主题头图**；顶部紧接 [在线试玩页](https://aiz.ink/pub/KZahqoH7Xg5_pO6IMPykqskb/) 直达链接，再配一张“十几个动作同屏循环”的动图，突出“无关键帧、一个 JSON 几百字节”。 |
| **[rullerzhou-afk/clawd-on-desk](https://github.com/rullerzhou-afk/clawd-on-desk)** | 居中图标 + 标题 + 一句粗体核心价值 + 精简 badge → **一张完整生命周期的 `hero.gif`**（从睡着、思考、打字、多 subagent 杂耍到弹窗确认、庆祝）→ 一段短故事概括 → 7 条要点。 | 用“一个完整任务周期的故事”串起所有功能，读者不用翻长列表就能记住产品记忆点。 | OooOo 的主 GIF 应该按时间线演完一个“在聊天界面里干活的故事”，而不是随机切几个独立动作。 |
| **[kochjar/orbling](https://github.com/kochjar/orbling)** & **[Ajian-Motion/ajian-motion](https://github.com/Ajian-Motion/ajian-motion)** | `orbling` 顶部深浅色角色全家福直链在线体验，下方 15 行内给出 Install 和 3 行 React API；`Ajian-Motion` 在第一屏顶部直接放了一段**“复制给 Codex/Claude 的 Prompt 代码块”**。 | 开发者视角零阻力：既看到效果，又立刻知道几行代码怎么接入、怎么让自己的 Agent 用起来。 | OooOo 现有 README 里的 8 行 JS API 非常干净，应保留在第一屏下方；同时可以加一个 **“Let your agent add a new action”** 的简短代码块，指向 `AGENTS.md` + `docs/format.md` + `tools/check.mjs`，把“Agent 可扩展”做成一眼可见的特色。 |

---

## 限制与未核实项

- **闭源商业产品内部实现未核实源码**：Anki Vector/Cozmo、Living.Ai EMO、Energize Lab Eilik、OpenAI Voice Mode Orb、xAI Grok Companions（Ani / Rudi）以及 Desktop Goose 的内部渲染与动作格式均不开源，文中对其架构的对比依据公开技术资料与产品文档整理，未做逆向验证。
- **部分非 GitHub 生态未穷尽**：本次检索以 GitHub 仓库、npm 注册表和公开网页为主，未系统排查闭源设计工具插件市场（如 Figma/Framer 插件商店）、Unity/Godot Asset Store、微信/抖音小游戏私有引擎，以及未公开仓库的个人作品集项目。
- **少量外部站点受限**：ElevenLabs UI 官方站点 `https://ui.elevenlabs.io/` 在 HTTP 探测时返回 `429 Too Many Requests`，因此正文未直接将其列为主证据表项，改用可直连核验的开源语音球仓库（`amunozdev/voiceorbs`、`weeeha/AI-Orb`）作为对照；其余文中所有带超链接的 GitHub 仓库与产品主页均已于 2026-12-27 实时核实存在。
- **npm 命名检查范围有限**：除 `ooooo` 及 `ooooo-js`/`ooooo-ui`/`ooooo-core`/`oo-oo-o` 外，未排查 PyPI、Crates.io、Homebrew 或域名注册情况；若未来计划发布多语言 SDK 或独立官网域名，需另行核查。
