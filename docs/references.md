# 首页参考（2026-12-27 用 gh api 现查 README 和首图）

| 项目 | 星数 | 顶上放什么 | 第一屏怎么介绍 |
|---|---|---|---|
| [motion](https://github.com/motiondivision/motion) | 37,497 | 35 像素的小 logo，居中，下面是名字 | 一句话，徽章，安装命令 |
| [react-spring](https://github.com/pmndrs/react-spring) | 29,423 | 240 像素的图形 logo，居中 | 名字，一句话，十行代码 |
| [jotai](https://github.com/pmndrs/jotai) | 21,402 | 小幽灵加名字的横幅，深浅色各一张 | 网址和安装命令只占一行 |
| [zustand](https://github.com/pmndrs/zustand) | 59,172 | 一只熊的插画，占满宽度 | 一段俏皮的介绍，提醒别因为可爱小看它 |
| [tldraw](https://github.com/tldraw/tldraw) | 51,972 | 纯黑 logo 加名字，四周大量留白，深浅色各一张 | 一句话，三个链接 |
| [opencode](https://github.com/anomalyco/opencode) | 236,782 | 只有字标，1 KB 的 SVG，深浅色各一张 | 一句话，徽章，下面放界面截图 |
| [bubbletea](https://github.com/charmbracelet/bubbletea) | 46,283 | 角色插画，350 像素宽 | 两句介绍，紧接一张满宽的演示动图 |
| [vhs](https://github.com/charmbracelet/vhs) | 21,675 | 插画 logo，深浅色各一张 | 一句话，一张动图，注明“这张图就是用它自己做的”并附源文件 |
| [lenis](https://github.com/darkroomengineering/lenis) | 18,052 | 会动的横幅，752 KB | 一段介绍，没有别的演示图 |
| [number-flow](https://github.com/barvian/number-flow) | 8,105 | 没有 logo，第一行就是演示视频 | 一句话 |

## 学哪几点

1. **顶上只放图形和名字。** tldraw、opencode、react-spring、motion 都这样：居中、留白、不带任何说明。我们的角色本身就是 logo，不用另外设计。
2. **logo 不动，紧接的那张图动。** 多数项目的 logo 是静态的；lenis 的会动，但它下面没有别的演示图。我们下面就是循环动图，两个一起动会抢眼。所以 logo 用静态 SVG，不到 1 KB，任何尺寸都清楚。
3. **logo、一句话、动图，中间不隔东西。** bubbletea 和 vhs 是这个顺序，读者滚一下就明白它是什么。
4. **说明图是它自己做出来的。** vhs 在动图下面写了出处。我们也写一句：一镜到底，十四个动作文件，没有剪接。
5. **深浅色各一张。** jotai、tldraw、opencode、vhs 都做了。单色角色更需要，否则换个主题就看不见。

不学的：徽章墙（还没有 npm 包，也没有数据可放）、emoji 目录、满宽插画。
