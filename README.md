<div align="center">

# Aurora Noël · 极光粒子圣诞树

### 一棵会发光、会下雪、会放烟花、还会演奏八音盒的 3D 粒子圣诞树

**47,817 个实时粒子** · Three.js r187 · WebGL 2 · 单文件离线可运行 · 桌面与移动端自适应

[![Three.js](https://img.shields.io/badge/Three.js-r187-0b1220?style=flat-square&logo=three.js&logoColor=white)](https://threejs.org/)
[![WebGL 2](https://img.shields.io/badge/WebGL-2-16a34a?style=flat-square)]()
[![Particles](https://img.shields.io/badge/particles-47%2C817-e8c886?style=flat-square)]()
[![Single File](https://img.shields.io/badge/single%20file-652%20KB-0ea5e9?style=flat-square)]()
[![License](https://img.shields.io/badge/license-MIT-22c55e?style=flat-square)](LICENSE)

[🌐 在线体验](https://asxiangeshennan.github.io/3D-Glowing-Particle-Christmas-Tree/) · [📝 CSDN 文章](https://blog.csdn.net/2503_93333717/article/details/172584397) · [⬇ 单文件 index.html](./index.html) · [📖 源码](./src/) · [⚖️ MIT License](LICENSE)

![Aurora Noël 极光粒子圣诞树](docs/images/hero.jpg)

<sub>↑ 纯净模式下按 `F` 触发的三连发烟花：香槟金星环 + 翡翠星环 + 树顶红色花火</sub>

</div>

---

## 目录

- [这是什么](#这是什么)
- [效果预览](#效果预览)
- [它到底有多炫](#它到底有多炫)
- [立即开始](#立即开始)
- [操作指南](#操作指南)
- [技术架构](#技术架构)
- [二次开发：改哪里？](#二次开发改哪里)
- [改完如何生成新文件并查看](#改完如何生成新文件并查看)
- [目录结构](#目录结构)
- [兼容性与性能](#兼容性与性能)
- [常见问题 FAQ](#常见问题-faq)
- [许可与致谢](#许可与致谢)

---

## 这是什么

**Aurora Noël（极光圣诞）** 是一个用 Three.js + 自定义 GLSL + Web Audio 做的沉浸式 3D 粒子圣诞树：

- 打开网页，粒子从星系旋涡汇聚成一棵翡翠到冰蓝渐变的圣诞树；
- 极光在头顶流动，雪在落，远星在闪，萤火在树身周围游走；
- 两枚倾斜的粒子星环反向旋转，冰湖倒映着树影，地面是一座缓缓转动的「星盘魔法阵」；
- 你可以旋转、缩放视角，**点击夜空任意位置放烟花**；开场约 6.4 秒后会有一轮三连烟花齐放；
- 点击「音乐」，浏览器会用 Web Audio **实时合成**八音盒版《Jingle Bells》，鼓点还会让整棵树泛起光波；
- 整个项目被打包成**一个约 652 KB 的 `index.html`**，不依赖任何图片、音频、字体或网络请求，断网也能打开。

> 本仓库已开启 GitHub Pages：<https://asxiangeshennan.github.io/3D-Glowing-Particle-Christmas-Tree/> ，推送 `main` 分支后自动更新。

> 📝 CSDN 文章（含完整技术拆解与二次开发指南）：<https://blog.csdn.net/2503_93333717/article/details/172584397>

---

## 效果预览

### 默认界面

![默认界面](docs/images/ui.jpg)

左上角是品牌标题与日期时钟，底部是毛玻璃控制栏：**烟花 / 音乐 / 旋转 / 重置 / 全屏**；底部左右分别是操作提示与实时粒子数、FPS。

### 电影感开场

![开场动画：Merry Christmas 与粒子汇聚](docs/images/intro.jpg)

打开页面后先是签名加载页，随后粒子组成星系旋涡并汇聚成树，镜头缓缓推近，片头「Merry Christmas」淡出——紧接着才是三连发烟花齐放。全部约 8 秒的编排。

### 凑近看细节

![树顶星、金色灯带与宝石挂饰特写](docs/images/closeup.jpg)

滚轮/双指可以一直拉近到树身：金色灯带是沿螺旋流动的粒子光波，宝石挂饰自带十字星芒，树顶是实心粒子五角星 + 镜头光晕；每一颗大粒子都在独立呼吸闪烁。

### 手机端

<img src="docs/images/mobile.jpg" alt="手机端竖屏效果" width="360" />

布局针对竖屏重新取景：品牌与按钮自动收紧，星环从画面两侧穿出，树身与倒影保持饱满；触控支持单指旋转、双指缩放、轻触放烟花。

---

## 它到底有多炫

### 1. 粒子清单（桌面端 47,817 颗，全部实时计算）

| 系统 | 粒子数 | 说明 |
| --- | ---: | --- |
| 树冠（螺旋带 + 体积填充） | 29,000 | 6 股螺旋粒子带（每股 3600 颗）+ 7400 颗体积填充；7 层「树枝分层」锥形轮廓 |
| 金色灯带 | 5,100 | 3 股金色螺旋缠绕，沿灯带流动的光波 + 偶发白金色高光 |
| 宝石挂饰 | 210 | 红 / 金 / 冰蓝 / 玫红 / 白 / 薄荷 6 种颜色，36% 大挂饰 + 64% 小挂饰，带十字星芒与光晕 |
| 树顶星 | 2,839 | 粒子实心填充 1000 + 亮边轮廓 700 + 星芒约 540 + 环绕光尘 600，另叠加始终面向镜头的衍射光晕 |
| 星盘魔法阵 | 2,298 | 5 层同心刻度环（带断弧）+ 12 条辐条，缓慢旋转并呼吸流动 |
| 双星环 | 3,800 | 2600 颗冰蓝星环（倾斜 0.30 / −0.24 rad）+ 1200 颗香槟金星环（倾斜 −0.38 / 0.31 rad），反向旋转 |
| 夜空远星 | 2,600 | 分布在半径 46–96 的球壳上，冷暖四色，独立闪烁 |
| 飘雪 | 1,800 | 纯 GPU 循环下落 + 左右摇摆 + 淡入淡出 |
| 树身萤火 | 170 | 围绕树身游走、明暗呼吸的金 / 薄荷 / 冰蓝光点 |
| **合计** | **47,817** | 移动端自动降到约 2.8 万颗；烟花为运行时动态粒子池（最多再增加 6000 颗 + 拖尾线段），不计入上表 |

### 2. 十一个「炫点」

1. **星系汇聚开场**：每颗粒子都带一个星系散点坐标 `aScatter`，顶点着色器按随机延迟、旋转角度和缓动把星系旋涡收拢成树；树顶星最后成形。
2. **会呼吸的树**：整棵树随高度呼吸开合，树梢随风轻摆，点击烟花时树冠向外膨胀、亮度脉冲，并叠加一圈高能闪烁。
3. **翡翠 → 冰蓝渐变**：树脚深翡翠、中段翠绿、上段薄荷、树尖冰蓝，混入少量金色碎光、冰晶与红果；树顶因为粒子密度高，专门做了逐渐变暗的「收尖」处理，避免过曝成白团。
4. **流动的金色灯带**：3 条螺旋灯带叠加「流光波」——高亮沿高度和角度逐段扫过，像真的灯串在跑马。
5. **宝石挂饰**：不同大小、不同闪烁节奏的彩色光点，片元着色器专门绘制了亮核、光晕、外环和十字星芒。
6. **粒子树顶星 + 光晕**：五角星不是贴图，而是约 2800 颗 HDR 粒子；再叠加一个跟随相机旋转的 billboard 光晕平面（水平/垂直长星芒 + 对角短芒 + 柔核 + 细光环）。
7. **程序化极光夜空**：片元着色器用 4 层 fbm / value noise 实时生成两道极光光幕（右侧翠绿 → 青蓝 → 紫罗兰主幕，左侧低空青蓝副幕），带竖向光柱纹理、折叠缝隙、底部亮边和向上渐隐的拖尾；另有星云、地平线雾带与远星。
8. **双星环 + 冰湖倒影 + 星盘魔法阵**：两枚倾斜粒子星环反向慢转；树体有一份实时镜像点云，按深度衰减、受水波扰动，和树一起呼吸和响应脉冲；地面叠加程序化冰湖光晕、同心涟漪和 5 环 12 辐条的星盘。
9. **四种形态的烟花**：牡丹（分层球爆）、垂柳（高阻力下坠）、星环（随机平面圆环）、爆裂闪光（强闪烁小火花），7 套配色（金 / 绯红 / 翡翠 / 冰蓝 / 玫红 / 紫罗兰 / 白金）。每颗烟花粒子都有 HDR 亮核与一条渐变拖尾线段；支持自动循环、按钮三连发、点击夜空定点开花。
10. **实时合成的八音盒**：没有音频文件。钟琴每个音由 5 个分音（含 2.005×、3.01×、4.16× 非整数泛音）+ 三角波琴体实时合成；另有 5 音铺底和弦、低音、8 分音符星光琶音、噪声音色雪橇铃、程序生成脉冲响应的卷积混响、附点八分延迟回声与压缩器。16 小节编曲循环，全部在浏览器里实时合成。
11. **电影感后期**：HDR 半浮点渲染管线 → 选择性 Bloom（`strength 0.62 / radius 0.46 / threshold 1.7`，只让真正的高光溢出）→ 径向色散 + 暗角 + 胶片颗粒 → ACES 色调映射 + sRGB 输出。所有渲染与音频都追求「实时、参数化、无外部素材」。

### 3. 打开的那一刻就已经在表演

加载页 → 星系聚树 → 镜头推近 → 片头祝福淡出 → 三连发烟花齐放 → 之后每 2.4–5.2 秒随机一朵环境烟花。背景里极光流动、雪一直落、星环反向旋转、星盘缓慢转动、树身萤火游走。

---

## 立即开始

### 方式 A：在线体验（最省事）

打开 <https://asxiangeshennan.github.io/3D-Glowing-Particle-Christmas-Tree/>

### 方式 B：直接打开单文件

1. 下载仓库里的 [`index.html`](./index.html)（约 652 KB；也可以点 GitHub 文件页右上角 Download raw file）；
2. 双击，或右键 → 打开方式 → **Chrome / Edge**（推荐；Safari、Firefox 新版也可以）；
3. 断网也能完整运行。

> **只想发给朋友玩？** 只发 `index.html` 这一个文件就够了，不需要 `src/`、`node_modules/` 等任何其他文件。音乐受浏览器自动播放策略限制，需要点一下「音乐」按钮才会响。

### 方式 C：自己部署一份在线版

- **GitHub Pages**：Fork 本仓库 → Settings → Pages → Build and deployment 选择 *Deploy from a branch* → 分支选 `main`、目录选 `/ (root)` → Save。仓库里已经带了 `.nojekyll`，一两分钟后即可通过 `https://<你的用户名>.github.io/3D-Glowing-Particle-Christmas-Tree/` 访问。
- **Vercel / Netlify / Cloudflare Pages**：导入仓库，不需要任何构建命令，输出目录填 `/` 即可（因为构建产物 `index.html` 已经提交在根目录）。
- **大屏 / 展台**：打开后点「全屏」按钮，按 `H` 还能隐藏全部 UI，进入纯净的粒子许愿树模式。

---

## 操作指南

### 鼠标 / 触屏

| 操作 | 效果 |
| --- | --- |
| 拖动 / 单指滑动 | 旋转视角（带阻尼惯性），从任意角度欣赏 |
| 滚轮 / 双指捏合 | 缩放（最近 9.5、最远 42 个场景单位） |
| 点击 / 轻触夜空 | 在点击位置放一朵随机烟花，同时触发树体能量脉冲；点击与拖拽会自动区分（位移 < 7px 才算点击） |
| 底部 `烟花` 按钮 / `F` / `空格` | 三连发齐放：左、右两朵（星环或牡丹）+ 树顶星后一朵（垂柳或牡丹） |
| 底部 `音乐` 按钮 / `M` | 播放 / 暂停八音盒（含状态高亮、音符摇摆动画、节拍脉冲） |
| 底部 `旋转` 按钮 / `A` | 开关自动环绕旋转（默认开启） |
| 底部 `重置` 按钮 / `R` | 平滑飞回最佳观赏视角 |
| 底部 `全屏` 按钮 | 进入 / 退出全屏（`Esc` 可退出） |
| `H` | 隐藏 / 显示全部界面（进入纯净模式；再按 `H` 或 `Esc` 恢复） |

> 当键盘焦点在按钮上时，`空格` 会触发该按钮本身（原生可访问行为）；焦点在页面/画布上时，`空格` 与 `F` 都是放烟花。

### 一个推荐的「最爽流程」

1. 打开页面，等片头祝福淡出，先看一轮自动烟花齐放；
2. 点「音乐」，听八音盒响起来，树会跟着节拍一亮一亮；
3. 按住鼠标稍微转一点角度，再滚滚轮拉近看树顶星和宝石；
4. 把鼠标移到夜空不同位置连点几下——每一下都会在对应位置炸开一朵；
5. 按 `H` 隐藏界面，按「全屏」，坐远一点看。

---

## 技术架构

### 技术栈

| 层 | 方案 |
| --- | --- |
| 渲染 | Three.js **r187**（`WebGLRenderer`，只引入需要的模块并由 esbuild tree-shaking） |
| 着色器 | 全部自写 GLSL：粒子顶点/片元、极光夜空、地面光晕、星顶光晕、星空、雪、萤火、烟花、调色 |
| 后期 | `EffectComposer` + `RenderPass` + `UnrealBloomPass` + 自定义 `ShaderPass`（调色）+ `OutputPass`（ACES + sRGB） |
| 交互 | `OrbitControls`（阻尼、自动旋转、距离/极角限制、禁平移）+ 自定义指针点击检测与键盘快捷键 |
| 音频 | 纯 Web Audio API 实时合成（Oscillator / BiquadFilter / Convolver / Delay / DynamicsCompressor / StereoPanner） |
| 构建 | esbuild 打包成 IIFE 并压缩，`scripts/build.mjs` 把 JS 与 CSS 内联进单个 `index.html` |
| 开发辅助 | Node.js 脚本 + Playwright-core 驱动本机 Edge/Chrome 做桌面/移动端可视化自检 |

### 渲染管线

```
场景（全部为 HDR 线性空间，Additive 混合）
  ├─ 极光夜空球（不写深度，最先绘制）
  ├─ 远星 / 雪 / 冰湖光晕 / 萤火
  ├─ 主树 + 金带 + 挂饰 + 星盘 + 双星环 + 树顶星 + 光晕 billboard
  ├─ 镜像倒影（克隆点云 + 独立材质 uReflect=1 做水波扰动与衰减）
  └─ 烟花（点 + 拖尾 LineSegments，动态缓冲）
        │
        ▼
RenderPass → UnrealBloomPass(0.62, 0.46, 1.7) → GradeShader → OutputPass(ACES, sRGB)
```

- **一套共享粒子顶点着色器**（`PARTICLE_VERT`）负责：星系聚拢（`aScatter`）、呼吸、风摆、闪烁、流光波、点击脉冲、倒影扰动与衰减；不同系统只切换材质参数（`uTravel`、`uTwinkleSpeed`、`uBaseGlow`、`uReflect`、片元着色器）。每个粒子只需要 `position / aColor / aSize / aSeed(vec4) / aScatter` 五个属性。
- **点大小随透视衰减**：`gl_PointSize = aSize * uScale / -mvPosition.z`，`uScale = 画布物理高度 / (2 * tan(fov/2))`，所以从 2K 屏到手机，粒子的视觉大小一致。
- **选择性 Bloom 的关键**：所有颜色都是 HDR 线性值，普通树叶亮度约 0.3–0.7，而挂饰、星、流光波、烟花峰值能到 1.5–4；把 Bloom 阈值设到 **1.7**，再配合树顶衰减，就得到「宝石和烟花在发光，但整棵树依然清晰、有颜色」的效果。如果阈值降低或强度调高，画面会迅速变成白色柔光团。
- **倒影不额外渲染场景**：直接复用主树的 `BufferGeometry`，用同一个几何体加一份开启 `uReflect=1` 的材质与 `scale.y = -0.65` 的镜像对象，在顶点着色器里加正弦扰动并按高度衰减亮度，几乎零内存成本。
- **烟花定位永远在树后**：根据当前相机位置与 `controls.target` 构造一块「树后 14–19 单位」的背景平面，`backdropPoint(ndcX, ndcY)` 把屏幕空间的位置映射到该平面，所以无论怎么旋转视角，烟花都开在树后方的夜空中；点击时则先对点击位置做 NDC 截断，再映射到背景平面。
- **音频引擎**：按「小节」做 lookahead 调度（每次提前 1.85 秒排好 1–2 个小节），每个小节启动铺底和弦、低音、旋律钟琴与 8 个琶音；所有节点在 `AudioContext` 时间轴上精确开始。停止时把整条 session 总线指数淡出并断开，旧的铃声不会在下次播放时「诈尸」。

### 渲染与性能策略

- 根据屏幕最短边、CPU 核心数、设备内存自动判断低配模式：粒子规模 ×0.58、烟花池 3600、DPR 上限 1.5、物理像素预算 2.2M（桌面为 1.75 / 3.9M）。
- 实际 DPR 还会按 `屏幕面积 × DPR² ≤ 像素预算` 二次封顶，避免 4K / Retina 屏直接把 GPU 拉满。
- 帧率持续低于 37 FPS 时，会自动分两级降低渲染分辨率（每次 −0.3 DPR），保证流畅。
- 页签不可见时跳过渲染与 FPS 统计；`document.hidden` 恢复后重置计时。
- 尊重 `prefers-reduced-motion`：关闭自动旋转、开场大标题、自动烟花，并把粒子聚拢缩短到 0.9 秒。
- 隐藏 UI 时把 `#ui` 设为 `inert` + `aria-hidden`；按钮均有可见焦点环、`aria-pressed` 与 `title`；画布附完整文字描述；WebGL 不可用或上下文丢失时显示降级提示与重新载入按钮。

---

## 二次开发：改哪里？

> **先记住一条原则：改源码请改 `src/`，改完重新构建；不要直接改根目录的 `index.html`**——它是 `npm run build` 生成的产物，下次构建会被覆盖（当然，如果你只是想临时试个数字，直接搜根文件里的关键字也能找到，但不要提交那种改动）。

### 文件地图

| 文件 | 负责什么 |
| --- | --- |
| `src/tree.js` | 主树几何、配色、金带、挂饰、星盘、双星环、树顶星、光晕平面、倒影克隆 |
| `src/environment.js` | 极光夜空球、远星、雪、冰湖光晕、萤火的创建与数量 |
| `src/fireworks.js` | CPU 烟花粒子池、四种形态生成器、7 套配色、点/拖尾更新 |
| `src/music.js` | 八音盒编曲（和弦、16 小节旋律、BPM）与全部合成音色 |
| `src/shaders.js` | 所有 GLSL：粒子、极光、星、雪、地面、光晕、烟花、调色 |
| `src/post.js` | 后期管线与 Bloom 参数 |
| `src/main.js` | 场景装配、相机取景、交互、UI 事件、烟花编排、主循环、自适应性能 |
| `src/index.html` / `src/style.css` | 页面结构、文案、按钮、主题色与响应式样式 |
| `scripts/build.mjs` | 把 JS + CSS 内联成根目录单文件 `index.html` |
| `scripts/dev.mjs` | 零依赖本地开发服务器（监听 `src/` 自动重建，端口 5173） |
| `scripts/qa.mjs` / `scripts/mobile.mjs` | 桌面与移动端可视化自测脚本 |

### 「我想改 X」速查表

| 想改什么 | 去哪里改 | 关键位置 / 参数 |
| --- | --- | --- |
| 树的高矮胖瘦、树顶星高度 | `src/tree.js` | `export const TREE = { height: 9.0, radius: 3.25, starY: 9.5 }`；大幅改高度时顺手把 `src/shaders.js` `PARTICLE_VERT` 里的 `p.y / 9.0` 改成新高度，以及 `src/main.js` `getBaseView()` 的观察目标 `y` |
| 树的分层轮廓 | `src/tree.js` | `coneRadius(t)`：`tiers = 7.0`（层数）、`1.0 - 0.085 * tri`（每层收缩比例） |
| 螺旋粒子带数量 / 密度 / 缠绕圈数 | `src/tree.js` | `buildFoliage()` 里 `strands = 6`、`perStrand = 3600 * scale`、`turns = 6.6 + (s % 3) * 0.35`；体积填充 `fillN = 7400 * scale` |
| 树叶配色 | `src/tree.js` | `FOLIAGE_STOPS`（5 个高度色标）、`GOLD_FLECK`、`ICE_FLECK`、`BERRY`；颜色用 `hdr('#hex', 亮度倍数)` 表示 |
| 金色灯带 | `src/tree.js` | `GARLAND_COLORS`、`buildGarland()` 的 `strands = 3`、`perStrand = 1700 * scale`、`turns = 5.8 + s * 0.25` |
| 挂饰颜色 / 数量 / 大小 | `src/tree.js` | `ORNAMENT_CHOICES`（颜色 + 权重）、`buildOrnaments()` 的 `count = 210`、`big` 概率 0.36、`size` 范围、`hdr(hex, 1.32 + rng * 0.32)` |
| 树顶星颜色 / 星芒长度 | `src/tree.js` | `buildStar()` 顶部 `warmWhite / warmGold / outlineGold`、`rayDefs`（方向、长度、权重）、`haloGold / haloIce`；星形半径 `buildStarPolygon(1.02, 0.44)`；光晕平面大小在 `createTree()` 里 `new THREE.PlaneGeometry(6.4, 6.4)` |
| 双星环大小 / 数量 / 倾斜 / 转速 | `src/tree.js` + `src/main.js` | `createTree()` 里两个 `hdr(...)` 色板、`orbitCount1 = 2600` / `orbitCount2 = 1200`、`radius: 5.85 / 7.65`、`orbitTilt1.rotation.set(0.3, 0, -0.24)`、`orbitTilt2.rotation.set(-0.38, 0, 0.31)`；转速在 `tree.js` `update()`：`rotation.y = time * 0.16 / -0.11` |
| 星盘魔法阵 | `src/tree.js` | `buildMagicCircle()` 的 `ringSpecs`（5 层环半径、数量、断弧、颜色）与 12 条辐条循环；旋转速度在 `update()` 的 `magicPoints.rotation.y = time * 0.035` |
| 极光位置、形状、颜色 | `src/shaders.js` | `SKY_FRAG` 中：主幕 `cx1`（横向中心，默认 0.12）、`width1`（宽度）、`b1`（底边高度与波形）、`a1` 颜色混合；副幕 `cx2 = -0.24`、`b2`；夜空底色在 `main()` 开头的 `vec3(...)` 渐变。默认相机下 `q.x` 可见范围约 ±0.25，把 `cx1` 调小/调大就是左右移动极光 |
| 远星 / 雪 / 萤火数量 | `src/environment.js` | `starCount = 2600`、`snowCount = 1800`、`flyCount = 170`、`flyPalette` |
| 烟花配色 / 形态 | `src/fireworks.js` | `PALETTES`（7 套配色）、`FIREWORK_TYPES`、`spawn()` 中 `ring / willow / crackle / peony` 四段参数（数量 `count`、初速 `baseSpeed`、寿命、阻力 `drag`、重力、尺寸） |
| 烟花齐放 / 环境烟花频率 | `src/main.js` | `launchVolley()`（三连发位置 NDC、调色板候选、`delay: 0 / 170 / 350`）、`spawnAmbient()`、`finishBoot()` 的 `finaleAt = buildStart + 6.35`、`animate()` 中 `state.nextAutoFirework = t + 2.4 + fxRng() * 2.8` |
| 八音盒曲目 / 速度 | `src/music.js` | 顶部 `BPM = 108`、`CHORDS`（C/F/G 和弦的音符与琶音音列）、`PROGRESSION`（16 小节和弦进行）、`MELODY`（16 小节旋律，事件格式 `[第几拍, MIDI 音高, 持续拍数]`）；音量在 `_scheduleBar()` 里 |
| 辉光强度 / 阈值 / 半径 | `src/post.js` + `src/main.js` | `new UnrealBloomPass(resolution, 0.62, 0.46, 1.7)` 分别是强度 / 半径 / 阈值；`baseBloom: 0.62`；`tips` 见下文「常见改法 ⑤」 |
| 色散 / 暗角 / 颗粒 / 曝光 | `src/shaders.js` + `src/main.js` | `GRADE_SHADER` 的 `uCA / uVignette / uGrain`；`src/main.js` 的 `renderer.toneMappingExposure = 1.02` 以及 `animate()` 里的 `grade.uniforms.uCA.value = 0.0022 + pulse * 0.0022` |
| 镜头取景 / 自动旋转速度 / 缩放范围 | `src/main.js` | `getBaseView(aspect)`（`target`、横屏 `dist = 25.2`、`az = 0.2`、`cp = 0.11`）；`controls.minDistance = 9.5 / maxDistance = 42 / autoRotateSpeed = 0.58`；开场推近 `startOpeningTween()` |
| 页面文案（品牌、日期、片头祝福、按钮） | `src/index.html`（+ `src/main.js` 的加载文案） | 品牌 `<h1 class="brand__title">`、副标题 `.brand__sub`、日期 `.meta__date`、片头 `<h2 class="intro__title">` 与 `.intro__sub`；加载提示三句在 `main.js` `boot()` 的 `setLoader(10/54/84/100, '…')` 里 |
| 主题色 / 字体 / 玻璃质感 | `src/style.css` | `:root` 的 `--gold / --gold-bright / --emerald / --ivory / --serif / --sans / --mono`，以及 `.dock` 的 `background / backdrop-filter` |

### 常见改法示例

#### ① 换一套树叶配色（比如冰蓝 → 玫紫）

打开 `src/tree.js`，修改 `FOLIAGE_STOPS` 的 5 个色标（`t` 从 0 树脚到 1 树尖）：

```js
const FOLIAGE_STOPS = [
  [0.0, hdr('#2a3bd0', 0.42)],   // 树脚：深宝蓝
  [0.3, hdr('#4356f0', 0.46)],
  [0.58, hdr('#7a5cff', 0.49)],
  [0.82, hdr('#c66bff', 0.52)],
  [1.0, hdr('#ffb8ec', 0.56)],   // 树尖：粉白
];
```

`hdr('#hex', 强度)` 的第二个参数是 HDR 线性亮度倍数。树叶的强度建议控制在 **0.35–0.65** 之间；调太高会盖过挂饰和树顶星，而且容易让树身整片泛白。挂饰和灯带同理，可以在 `hdr(...)` 里微调。

#### ② 把「Merry Christmas」换成给朋友的专属祝福

1. 打开 `src/index.html`，找到开场标题：

```html
<h2 class="intro__title"><em>Merry</em> Christmas</h2>
<p class="intro__sub">愿星光落满你的圣诞夜</p>
```

改成比如：

```html
<h2 class="intro__title"><em>To</em> 小夏</h2>
<p class="intro__sub">愿你的十二月，每天都在发光</p>
```

`<em>` 里的词会是香槟金斜体，其余是象牙白；中文标题可以直接写，字体栈会自动回退到本机的宋体/衬线字体，建议字号别太长（标题有一行不换行的 `white-space: nowrap`）。

2. 品牌名、页签标题也在这里：`<title>`、`.brand__title`、`.brand__sub`、`.meta__date`。
3. 加载页的三句提示和「圣诞快乐」在 `src/main.js` 的 `boot()` 里搜索 `setLoader` 修改。

改完记得 `npm run build`。

#### ③ 换一首歌（或自己编一段八音盒旋律）

打开 `src/music.js`。曲子由三个常量决定：

- `CHORDS`：允许使用哪些和弦（每个和弦给 `pad` 铺底音、`bass` 低音、`fifth` 五度音、`tones` 四个琶音音高，均为 MIDI 编号，60 = C4、69 = A4、72 = C5）；
- `PROGRESSION`：16 个小节的和弦名，例如 `['C', 'C', ...]`；
- `MELODY`：16 个小节的旋律，每个小节是若干 `[拍, 音高, 时长拍数]`，拍号 4/4，每小节 0–4 拍。

比如把前两小节改成《平安夜》开头：

```js
const MELODY = [
  [[0, 67, 2], [2, 69, 1.5], [3.5, 67, 0.5]],  // G4 · A4 · G4
  [[0, 64, 3], [3, 64, 1]],                    // E4 …
  // …其余小节保持同样格式，一共 16 项；也可以改 PROGRESSION 长度循环更短
];
```

`BPM = 108` 控制速度；总音量可在 `_scheduleBar()` 里调 `_pad / _bell / _bass / _shaker` 的 `vol` 参数，钟琴旋律默认 `0.3`。

#### ④ 让烟花换成你喜欢的配色或更密集

- 配色：`src/fireworks.js` 顶部 `PALETTES` 里每套 4 个颜色，值是 `hdr('#hex', 线性亮度)`。烟花要保持辉光，亮度通常在 **3.5–4.8** 之间；如果觉得某套颜色太淡，就调高亮度；如果白成一片，就调低。
- 齐放时选哪些配色：`src/main.js` `launchVolley()` 里的 `darkPalettes / coolPalettes / topPalettes` 数组。
- 想让它每隔更短时间自动放：在 `animate()` 里把 `state.nextAutoFirework = t + 2.4 + fxRng() * 2.8;` 改成比如 `t + 1.2 + fxRng() * 1.5`。

#### ⑤ 觉得不够亮 / 太糊 / 想要更强的电影感

所有「发光程度」都集中在两处：

```js
// src/post.js —— UnrealBloomPass(分辨率, strength, radius, threshold)
const bloom = new UnrealBloomPass(new THREE.Vector2(...), 0.62, 0.46, 1.7);
return { ..., baseBloom: 0.62 };
```

- **想更梦幻**：把 `strength` 提到 `0.75–0.9`，或把 `threshold` 从 `1.7` 降到 `1.4–1.6`（但不要同时大幅提高，否则树身会重新糊掉）；
- **想更锐利**：降低 `radius` 到 `0.35–0.4`，或把 `threshold` 提到 `1.9–2.1`；
- **整体画面偏暗/偏亮**：`src/main.js` 里 `renderer.toneMappingExposure = 1.02`，范围建议 `0.85–1.2`；
- **动态脉冲强弱**：同一文件 `animate()` 里 `bloom.strength = post.baseBloom + pulse * 0.24 + beat * 0.05`；点击烟花时 `triggerPulse(...)` 的强度在各触发处。

> 不建议直接调高所有粒子的 `hdr` 亮度来「变亮」——那会破坏选择性 Bloom 的平衡，优先调曝光和 Bloom 的 `strength`。

---

## 改完如何生成新文件并查看

### 环境要求

- 安装 **Node.js 18 或更高版本**（本项目在 Node.js 24.16 上开发与验证；`node -v` 可查看版本）
- 只需要改代码/重新构建时才需要 Node.js；**只是打开来玩不需要安装任何东西**

### 第一步：安装依赖（只做一次）

```bash
cd 3D-Glowing-Particle-Christmas-Tree   # 进入项目文件夹
npm install
```

会安装三个包：`three@0.187.0`（运行时）、`esbuild`（打包）、`playwright-core`（自测脚本用；不跑自测可以不关心）。

### 第二步：修改 `src/` 里的源码

对照上面的「改哪里」表格，修改 `src/tree.js`、`src/shaders.js`、`src/index.html` 等文件。**不要直接把根目录的 `index.html` 当源码改。**

### 第三步：重新生成 `index.html`

```bash
npm run build
```

成功后会看到类似输出：

```
> aurora-noel@1.0.0 build
> node scripts/build.mjs

[build] index.html  652 KB  (14:04:32)
```

构建脚本 `scripts/build.mjs` 会做三件事：

1. 用 esbuild 把 `src/main.js` 及其依赖（含 Three.js）打包、压缩成一个 IIFE；
2. 读入 `src/style.css` 与 `src/index.html` 模板；
3. 把 JS 和 CSS 内联进模板，覆盖写出根目录的 `index.html`（约 652 KB，完全自包含）。

> 如果构建报错，先看终端里的报错信息定位到对应文件；如果构建成功但浏览器没变化，按 `Ctrl + F5` 强制刷新（或关闭重开）。对于直接双击 `file://` 打开的方式，每次构建后刷新页面即可看到最新效果。

### 第四步：查看效果（三种方式任选）

| 方式 | 命令 / 操作 | 适用场景 |
| --- | --- | --- |
| **直接打开** | 双击根目录 `index.html` | 最简单，和发给别人的最终效果完全一致 |
| **开发服务器** | `npm run dev`，浏览器访问 <http://localhost:5173> | 改 `src/` 保存后自动重建，刷新即可看到；终端会打印 `[dev] rebuilt after ...` |
| **自动化自检** | `npm run qa`（桌面） / `npm run qa:mobile`（移动端） | 用本机 Edge/Chrome 无头跑完整交互与多尺寸截图；需要已安装 `playwright-core`（`npm install` 已装） |

关于自检脚本：

- 默认会按顺序查找本机 Edge / Chrome；若不在默认路径，设置环境变量 `BROWSER_PATH=C:\path\to\chrome.exe`（PowerShell：`$env:BROWSER_PATH='...'`）；
- 截图默认输出到系统临时目录下的 `aurora-noel-qa/`，可用 `$env:QA_OUT='D:\some\dir'` 指定；
- `npm run qa` 会检查：页面加载与粒子数、烟花按钮、点击夜空放烟花、拖拽旋转、滚轮缩放、重置视角、音乐开关、旋转开关、键盘快捷键、隐藏界面，并在控制台没有任何报错时结束；
- `npm run qa:mobile` 会在 390×844、844×390、320×568 手机视口和 820×1180 平板视口检查布局、触控点击与截图。

### 第五步：发布更新

- **本仓库**：Commit 并推送到 `main` 分支，GitHub Pages 会自动重新发布；
- **只是发给朋友**：把最新构建出的 **`index.html` 单文件**发给对方即可，对方不需要安装任何东西。

### 常见构建/查看问题

| 现象 | 原因与解决 |
| --- | --- |
| 改完刷新没变化 | 忘了 `npm run build`，或改的是根 `index.html` 而不是 `src/`；重新构建并 `Ctrl + F5` |
| `npm run dev` 端口被占用 | 设置 `PORT=5174`（PowerShell：`$env:PORT=5174; npm run dev`）后访问对应端口 |
| `npm install` 网络慢 | 可以临时用镜像，例如 `npm install --registry=https://registry.npmmirror.com`；只有三个直接依赖，安装很快 |
| 浏览器控制台报 `WebGL` 相关错误 | 浏览器太旧或禁用了硬件加速；换最新版 Chrome/Edge，并在浏览器设置中开启「使用图形加速」 |
| 音乐没声音 | 浏览器限制自动播放，必须点击「音乐」按钮；再检查系统/浏览器标签页是否静音 |
| 改了 `TREE.height` 后星星位置、取景看起来偏了 | 同步调整 `TREE.starY`、`src/main.js` 的 `getBaseView()`（目标高度与距离）和 `PARTICLE_VERT` 里的 `p.y / 9.0` |

---

## 目录结构

```text
3D-Glowing-Particle-Christmas-Tree/
├─ index.html               ← 构建产物：652 KB 单文件成品，可直接双击 / 发送 / 部署
├─ src/
│  ├─ index.html            ← 页面模板 + UI 结构与文案
│  ├─ style.css             ← 界面样式、动效、响应式、减弱动态偏好
│  ├─ main.js               ← 场景装配、相机、交互、主循环、自适应性能、调试句柄
│  ├─ tree.js               ← 主树 / 金带 / 挂饰 / 星盘 / 星环 / 树顶星 / 倒影
│  ├─ environment.js        ← 极光夜空、远星、雪、冰湖光晕、萤火
│  ├─ fireworks.js          ← CPU 烟花粒子池、四种形态、七套配色、拖尾
│  ├─ music.js              ← Web Audio 八音盒编曲与实时合成
│  ├─ post.js               ← EffectComposer（Bloom / 调色 / 输出）
│  ├─ shaders.js            ← 全部 GLSL 着色器
│  ├─ materials.js          ← 共享粒子材质工厂
│  └─ utils.js              ← 确定性 PRNG、颜色/HDR 工具、粒子云构建器
├─ scripts/
│  ├─ build.mjs             ← 单文件内联构建
│  ├─ dev.mjs               ← 零依赖开发服务器（监听 src/ 自动重建）
│  ├─ qa.mjs                ← 桌面端可视化自测
│  └─ mobile.mjs            ← 移动端 / 平板响应式自测
├─ docs/
│  ├─ images/               ← README 与文章用真实运行截图（hero / ui / intro / closeup / mobile）
│  └─ CSDN-article.md       ← CSDN 文章 Markdown 源稿（可直接复制发布）
├─ package.json / package-lock.json
├─ LICENSE                  ← MIT
├─ .nojekyll                ← 让 GitHub Pages 原样发布（不经过 Jekyll）
└─ README.md
```

> `node_modules/` 与 `aurora-noel-qa/` 已在 `.gitignore` 中忽略，不会提交到仓库；克隆后执行 `npm install` 即可恢复依赖。

---

## 兼容性与性能

| 项目 | 说明 |
| --- | --- |
| 浏览器 | 推荐最新版 Chrome / Edge（实测 Edge，Headless + NVIDIA RTX 4070 Laptop 环境约 165 FPS、1440×900、DPR 1）；现代 Safari / Firefox 支持 WebGL 2 与 Web Audio 即可运行，极端老旧设备会显示降级提示 |
| 移动端 | 自动切换低配：约 2.8 万颗粒子、烟花池上限 3600、DPR 上限 1.5、物理像素预算 2.2M；已测 390×844、844×390、320×568 与 820×1180 视口，底部控制栏不溢出、不出现横向滚动 |
| 自适应分辨率 | 若 FPS 连续低于 37，将自动分两级下调 DPR（每次 −0.3，最低 1.0） |
| 资源占用 | 单文件约 652 KB；所有贴图、音频、着色器均在本地由代码生成，无外部请求 |
| 可访问性 | 按钮支持键盘聚焦、`aria-pressed`、焦点环；画布有文字描述；隐藏 UI 时使用 `inert` + `aria-hidden`；尊重 `prefers-reduced-motion` |
| 音频 | 仅在用户点击「音乐」后创建/恢复 `AudioContext`；支持暂停与恢复，无削波（实测峰值约 0.36、平均 RMS 约 0.08） |

---

## 常见问题 FAQ

**Q：可以离线使用吗？**
可以。`index.html` 是完全自包含的，断网、拷贝到 U 盘、放到内网服务器都能直接打开。

**Q：发给朋友需要发哪些文件？**
只发 `index.html` 就够了（652 KB）。对方双击用 Chrome/Edge 打开即可。如果通过微信/QQ 发送，建议把 `index.html` 压缩成 zip 再发，避免聊天软件的内置预览拦截脚本；下载到电脑后解压再用浏览器打开。

**Q：手机上能直接打开本地 `index.html` 吗？**
手机上的本地文件管理器和微信内置浏览器对本地 HTML/WebGL 的支持参差不齐，iOS 的「文件」快速预览也可能不执行脚本。最稳妥的是直接发在线链接（本项目的 GitHub Pages 地址）给对方，或让对方用电脑打开。

**Q：为什么点开没有音乐？**
浏览器禁止页面在无用户操作时自动播放音频，点一下左下角「音乐」按钮即可；同时确认系统和浏览器标签页没有静音。

**Q：能不能在页面里加自己的名字 / 改成公司年会大屏？**
可以，见上文「常见改法 ②」；只需改 `src/index.html` 的标题与副标题、重新 `npm run build`。大屏展示建议全屏 + 按 `H` 隐藏 UI。

**Q：想加 `?name=xxx` 之类的动态标题、换背景音乐文件、加礼物盒粒子？**
完全可行：`src/main.js` 的 `finishBoot()` / 主循环是入口；标题可在 `src/index.html` 预留元素，再用 `URLSearchParams` 读取并写入文本；音乐若要播放外部音频，可在 `src/music.js` 之外加一个 `Audio` 播放器并保留现有音量控制。当前版本专注于「零外部资源、单文件」，所以没有内置音频文件上传功能。

**Q：为什么本地直接改 `index.html` 后，再 `npm run build` 改动就没了？**
根目录 `index.html` 是构建产物。请把改动落到 `src/` 里的对应源文件，再重新构建。

**Q：如何把页面嵌到自己的网站里？**
用 `<iframe src="https://asxiangeshennan.github.io/3D-Glowing-Particle-Christmas-Tree/" style="width:100%;height:80vh;border:0" allow="fullscreen; autoplay"></iframe>` 即可；如果要全屏允许 `allowfullscreen`。

---

## 许可与致谢

- 本项目代码以 [MIT License](LICENSE) 开源，Copyright © 2026 Asxiangeshennan；
- 渲染基于 [Three.js](https://threejs.org/) r187（MIT License）；
- 所有视觉、着色器、烟花逻辑与音乐合成均为原创实现；《Jingle Bells》为公有领域传统曲目，本项目使用自行编写的八音盒编曲与合成音色；
- 如果能帮到你，欢迎在 GitHub 点一个 ⭐ Star，或把在线链接分享给你的朋友。圣诞快乐！🎄

<div align="center">

**Aurora Noël · 愿星光落满你的圣诞夜**

[🌐 在线体验](https://asxiangeshennan.github.io/3D-Glowing-Particle-Christmas-Tree/) · [GitHub 仓库](https://github.com/Asxiangeshennan/3D-Glowing-Particle-Christmas-Tree)

</div>
