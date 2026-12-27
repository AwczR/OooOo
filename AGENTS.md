# 给它加一个动作

1. 读 `docs/format.md`，看一两个相近的 `actions/*.json`。
2. 先想清楚一句话：它在干什么，手在哪，眼睛看哪。眼睛通常先动，身体和手随后跟上。
3. 写 `actions/<名字>.json`，一步一行。
4. `node tools/check.mjs <名字>`：格式、出画面、停不下来、和其他动作互相打断会不会跳。必须通过。
5. `node tools/build.mjs && node tools/strip.mjs /tmp/x.png <名字>,snow+<名字>`，打开图**自己看**：不看文字，只看剪影，能不能认出在干什么？认不出就改。
6. 要给人看时把 `demo/version` 加一再 build：对话里已经打开的旧预览不会自动更新，靠角上的版本号分辨。提交，说明里写一句它在什么时候出现。

注意：
- 只有剪影和一种墨。不加颜色、描边、渐变、文字。
- 道具用最少的实心形状画，不画边框和细节，别画成 emoji 的样子。沙漏就是两个圆角三角。
- 动作 1 到 6 秒。准备要短，结尾留半秒的反应。
- 别写死姿势序列去凑位置；给目标和手感，让身体自己过去。
- 格式不够用时，先看能不能用现有字段拼出来，再改 `src/ooo.js`，并同步 `docs/format.md` 和检查器。

# 维护

**试玩网站。** 地址 `https://aiz.ink/pub/<site/.token 里的串>/`，单个静态页，源文件在 `site/`。Caddy 直接读 `site/dist/`，所以 `node tools/site.mjs` 跑完，线上就是新的。加了新动作：在 `site/actions.json` 补一行英文名和按钮剪影取哪一刻（不补也能用），再跑上面那句。改完用 `node tools/site-check.mjs [网址]` 真开浏览器玩一遍，约 45 秒。

**界面样板。** `demo/ui.html` 由 `ui/roam.js`（走路、粘边的水滴、拉得动的边、跑腿的小人）和 `ui/template.html`（界面和编排）合成。改完 `node tools/ui.mjs` 合出页面，`node tools/ui-check.mjs` 乱点 180 次查打断。

**拷进 me-app。** `node tools/me-app.mjs <me-app 目录>` 把引擎、画法、走路和动作写进 me-app 的 `public/ooo-engine.js`、`ooo-draw.js`、`ooo-roam.js`、`ooo-actions.js`，这四个文件只在本仓库改。`public/ooo.js`、`ooo-super.js`、`ooo.css` 是接入层，在 me-app 里改。
