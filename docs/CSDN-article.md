<!--
CSDN 发布提示（本注释在渲染后不可见，可保留或删除）
- CSDN 原文：https://blog.csdn.net/2503_93333717/article/details/172584397
- 推荐标题：3D 粒子圣诞树 × 极光 × 八音盒：一个前端文件搞定的圣诞浪漫
- 备选标题 1：只用一个 HTML 文件，手搓一棵会放烟花的 3D 粒子圣诞树
- 备选标题 2：不用一张图片，我用 4.7 万个粒子在浏览器里种了棵圣诞树
- 备选标题 3：从零手搓 3D 粒子圣诞树：Three.js 极光、烟花与八音盒全解析
- 文章标签：Three.js、WebGL、创意编程、前端、粒子特效、圣诞树、Web Audio、JavaScript
- 文中配图与在线体验均使用 GitHub Pages 外链（https://asxiangeshennan.github.io/3D-Glowing-Particle-Christmas-Tree/...）。
  如果 CSDN 编辑器没有自动抓取外链图片，请把仓库 docs/images/ 下的 hero.jpg、ui.jpg、intro.jpg、closeup.jpg、mobile.jpg 手动上传替换到对应位置。
- 如果 CSDN 的标题栏已单独填写标题，发布时可删掉正文第一行 H1，避免出现两次标题。
-->

# 3D 粒子圣诞树 × 极光 × 八音盒：一个前端文件搞定的圣诞浪漫

> 在线体验：<https://asxiangeshennan.github.io/3D-Glowing-Particle-Christmas-Tree/>  
> 源码仓库：<https://github.com/Asxiangeshennan/3D-Glowing-Particle-Christmas-Tree>（MIT 开源，欢迎 Star）  
> CSDN 原文：<https://blog.csdn.net/2503_93333717/article/details/172584397>

先上图。这不是视频截图，也不是 AE 渲染，而是浏览器里实时跑出来的画面：

![Aurora Noël 极光粒子圣诞树](https://asxiangeshennan.github.io/3D-Glowing-Particle-Christmas-Tree/docs/images/hero.jpg)

47,817 个粒子组成一棵翡翠到冰蓝渐变的圣诞树：金色灯带在树身上流淌，宝石挂饰一闪一闪；树顶是一颗真正的粒子五角星；两枚倾斜的粒子星环反向旋转；冰湖倒映着树影，地面还有一座缓缓旋转的「星盘魔法阵」；头顶是极光、远星和落雪。

更关键的是：**你点一下按钮，它就会放烟花；点一下「音乐」，它还会用浏览器的 Web Audio 实时合成八音盒版《Jingle Bells》**。整个项目最后被打包成一个 **652 KB 的 `index.html`**——双击就能打开，断网也能玩。

下面从「它到底有多炫」「怎么玩」「怎么实现的」「怎么改成你自己的」四个部分，把这棵树完整拆给你看。

---

## 一、它到底有多炫？

### 1. 开场就是一场完整的演出

打开页面并不是直接“啪”地出现一棵树，而是有一整套编排：

1. 签名加载页：`Noël` 金色渐变字 + 星芒脉冲 + 进度细线；
2. 片头祝福 `Merry Christmas` 淡入，同时数万粒子从一个旋转的星系旋涡中飞来，逐渐汇聚成树；
3. 树顶星最后成形，镜头从远处缓缓推近；
4. 片头祝福淡出，短暂留白后，**三连发烟花齐放**：左右各一朵星环/牡丹，树顶星后一朵垂柳；
5. 之后进入常态：烟花每隔 2.4–5.2 秒随机开一朵，极光流动、雪一直落、星环反向转、星盘慢转、萤火游走。

这是片头那一帧，粒子还在汇聚，画面中间是 `Merry Christmas`：

![开场：Merry Christmas 与粒子汇聚](https://asxiangeshennan.github.io/3D-Glowing-Particle-Christmas-Tree/docs/images/intro.jpg)

### 2. 用数字说话：47,817 个粒子都在干什么

| 系统 | 粒子数 | 细节 |
| --- | ---: | --- |
| 树冠 | 29,000 | 6 股螺旋粒子带（每股 3600 颗）+ 7400 颗体积填充；锥形轮廓分成 7 层“树枝” |
| 金色灯带 | 5,100 | 3 股金色螺旋线，带「流光波」效果，高亮沿灯带逐段扫过 |
| 宝石挂饰 | 210 | 红/金/冰蓝/玫红/白/薄荷 6 色，大挂饰与小挂饰混搭，自带十字星芒和光晕 |
| 树顶星 | 2,839 | 1000 颗实心填充 + 700 颗亮边轮廓 + 约 540 颗星芒 + 600 颗环绕光尘，再叠一层镜头光晕 |
| 星盘魔法阵 | 2,298 | 5 层带断弧的同心刻度环 + 12 条辐条，缓慢旋转并呼吸 |
| 双星环 | 3,800 | 2600 颗冰蓝星环 + 1200 颗香槟金星环，倾斜交叉，反向旋转 |
| 远星 | 2,600 | 分布在球壳上的冷暖四色星星，独立闪烁 |
| 飘雪 | 1,800 | 纯 GPU 循环下落，左右摇摆，远近大小不一 |
| 树身萤火 | 170 | 金/薄荷/冰蓝三色光点，围绕树身游走、明暗呼吸 |
| **合计** | **47,817** | 移动端自动降到约 2.8 万颗；烟花是运行时动态池，最多再加 6000 颗 + 拖尾 |

如果滚轮拉近，看树顶和树身细节，是另一种感觉——金带真的像灯串在发光，挂饰每颗都在各自呼吸：

![树顶星、金色灯带与宝石挂饰特写](https://asxiangeshennan.github.io/3D-Glowing-Particle-Christmas-Tree/docs/images/closeup.jpg)

### 3. 十一处让人“哇”一下的设计

- **星系聚树**：每颗粒子都存了一份星系散点坐标。顶点着色器按每颗粒子的随机延迟、旋转角度和缓动，把它们从旋转星云收拢到树上的最终位置。不是简单淡入，而是真的“飞过来、旋进去”。
- **会呼吸的树**：整棵树绕树干轻微呼吸开合，树梢随风轻摆；触发烟花时树冠向外鼓一下，亮度整体脉冲，并叠一圈快速闪烁。
- **翡翠 → 冰蓝渐变**：树脚深翡翠、腰部翠绿、肩部薄荷、树尖冰蓝，混入少量金色碎光、冰晶和红果。树尖粒子密度极高，专门做了逐步压暗的“收尖”处理，避免叠成一团白。
- **流动金带**：3 条金色螺旋叠加流光波，亮度按高度和环向角度周期扫过，就像真的灯串在跑马。
- **宝石挂饰**：片元着色器专门画了亮核、柔光晕、外环和十字星芒；大挂饰 36%、小挂饰 64%，闪烁节奏各自独立。
- **粒子五角星 + 光晕**：树顶不是贴图，而是约 2800 颗 HDR 粒子拼出的五角星；再叠一个始终面向相机的 billboard 光晕平面——水平、垂直长星芒 + 两道对角短芒 + 柔核 + 细光环。
- **程序化极光**：片元着色器用 4 层 fbm / value noise 实时生成两道极光光幕：右边是翠绿 → 青蓝 → 紫罗兰的主幕，左边是低空青蓝副幕。竖向光柱、折叠缝隙、底部亮边和向上渐隐的拖尾全部由数学函数生成，没有一张贴图。
- **双星环 + 魔法阵 + 冰湖倒影**：两枚倾斜星环反向慢慢转；地面冰湖上有一座 5 环 12 辐条的星盘，树体有一份实时镜像点云，会随水波扰动、按深度衰减，也一起呼吸和响应脉冲。
- **四种形态的烟花**：牡丹（分层球爆）、垂柳（高阻力下坠）、星环（随机平面圆环）、爆裂闪光（强闪烁小火花），共 7 套配色（金、绯红、翡翠、冰蓝、玫红、紫罗兰、白金）。每颗火花都是 HDR 亮点 + 一条渐变拖尾线段，还带冷却阻力、重力和高频闪烁。
- **纯合成的八音盒**：没有任何音频文件。钟琴每个音由 5 个分音（基频 + 2.005× + 3.01× + 4.16× 非整数泛音 + 三角波琴体）合成；再加 5 音铺底和弦、低音、8 分音符星光琶音、噪声音色雪橇铃、程序生成脉冲响应的卷积混响、附点八分延迟回声和压缩器。16 小节编曲循环，全部实时计算。
- **电影感后期**：HDR 半浮点管线 → 选择性 Bloom → 径向色散 + 暗角 + 胶片颗粒 → ACES 色调映射 + sRGB 输出。画面有辉光、有颗粒、有镜头感，但树身不会糊。

### 4. 手机上也一样能打

手机端不是简单缩放：取景会针对竖屏重新构图，粒子和分辨率自动启用低配档，底部控制栏收紧到刚好放下五个按钮。

![手机端竖屏效果](https://asxiangeshennan.github.io/3D-Glowing-Particle-Christmas-Tree/docs/images/mobile.jpg)

---

## 二、怎么玩？完整操作一览

底部控制栏有五个按钮：**烟花 / 音乐 / 旋转 / 重置 / 全屏**。除此之外还藏了一组键盘快捷键：

| 操作 | 效果 |
| --- | --- |
| 拖动 / 单指滑动 | 旋转视角，带阻尼惯性，可以从 360° 任意角度看 |
| 滚轮 / 双指捏合 | 缩放，能一直拉近看树顶星和挂饰，也能拉远看全身 |
| 点击夜空 / 轻触屏幕 | 在点击的位置放一朵随机烟花，同时整棵树泛起能量脉冲；系统会自动区分点击和拖拽 |
| `烟花` 按钮 / `F` / `空格` | 三连发齐放：左右两朵星环或牡丹，树顶星后一朵垂柳或牡丹 |
| `音乐` 按钮 / `M` | 播放 / 暂停八音盒，按钮变成金色高亮，音符图标会摇摆，树会跟着节拍泛起光波 |
| `旋转` 按钮 / `A` | 开关自动环绕旋转，默认开启 |
| `重置` 按钮 / `R` | 平滑飞回最佳观赏视角 |
| `全屏` 按钮 | 进入 / 退出全屏（`Esc` 也可退出） |
| `H` | 隐藏 / 显示所有界面，进入纯净模式；再按 `H` 或 `Esc` 恢复 |

一个我喜欢的「最爽流程」：

1. 打开页面，等片头祝福淡出，先看第一轮三连发烟花；
2. 点「音乐」，听八音盒响起来，看树跟着节拍一亮一亮；
3. 稍微转一点视角、滚轮拉近，看树顶星和金带；
4. 移到夜空不同位置连点几下，每一下都会在对应位置炸开一朵；
5. 按 `H` 隐藏界面，点「全屏」，坐远一点看。

几个小提示：

- **音乐必须点一下才会响**——浏览器禁止页面在没有用户操作时自动播放音频；
- 想发给朋友玩，只发 `index.html` 这一个文件就行（652 KB），不用发源码和 `node_modules`；微信/QQ 若拦截 `.html`，先压成 zip 再发；
- 页面切到后台会自动停止渲染，不占 GPU；系统开启「减弱动态效果」时会自动关闭自动旋转、开场大标题和自动烟花。

---

## 三、技术拆解：这棵树是怎么“长”出来的

### 1. 技术栈与渲染管线

| 层 | 方案 |
| --- | --- |
| 渲染 | Three.js r187（WebGLRenderer，按需引入模块，由 esbuild tree-shaking） |
| 着色器 | 全部手写 GLSL：粒子、极光、星、雪、地面、光晕、烟花、调色 |
| 后期 | EffectComposer + RenderPass + UnrealBloomPass + 自定义调色 ShaderPass + OutputPass（ACES + sRGB） |
| 交互 | OrbitControls + 自定义指针点击检测与键盘快捷键 |
| 音频 | 纯 Web Audio API 实时合成（Oscillator / BiquadFilter / Convolver / Delay / DynamicsCompressor / StereoPanner） |
| 构建 | esbuild 打成 IIFE 并压缩，Node 脚本把 JS 与 CSS 内联进单个 `index.html` |

渲染管线长这样：

```text
场景（HDR 线性空间，全部 Additive 混合）
  ├─ 极光夜空球（不写深度，最先画）
  ├─ 远星 / 雪 / 冰湖光晕 / 萤火
  ├─ 主树 + 金带 + 挂饰 + 星盘 + 双星环 + 树顶星 + 光晕 billboard
  ├─ 镜像倒影（复用点云 + 独立材质 uReflect=1，做水波扰动与衰减）
  └─ 烟花（点 + 拖尾线段，动态缓冲）
        │
        ▼
RenderPass → UnrealBloomPass(0.62, 0.46, 1.7) → GradeShader → OutputPass(ACES, sRGB)
```

### 2. 一套顶点着色器管住几万颗粒子

所有“树上的粒子”共用同一套顶点着色器和五个自定义属性：

- `position`：最终位置；
- `aColor`：HDR 线性颜色；
- `aSize`：透视衰减前的尺寸；
- `aSeed(vec4)`：随机相位、闪烁速度、收拢延迟、随机数；
- `aScatter`：星系旋涡里的初始位置。

顶点着色器每帧完成这些事：

1. **星系收拢**：按 `aSeed.z` 算每颗粒子的启动延迟，把 `aScatter` 绕 Y 轴旋转并混合到 `position`，混合系数再用 smoothstep 平滑；
2. **呼吸**：按高度 `h01` 和随机相位让 `xz` 缩放开合；
3. **风摆**：树梢（`h01²` 权重）有相位不同的 X/Z 方向轻摆；
4. **闪烁**：`0.5 + 0.5 * sin(time * (0.8 + seed.y * 2.2) * uTwinkleSpeed + seed.x * 2π)`；
5. **流光波**：`uTravel > 0` 时用 `atan(p.z, p.x)` 和高度算行波，五次方锐化后叠加到亮度上；
6. **脉冲**：`uPulse` 让树冠向外鼓一点并提高亮度，再叠加高频闪烁；
7. **倒影扰动**：`uReflect > 0.5` 时按深度加不同相位的正弦波偏移，颜色乘 0.52 并按高度衰减。

不同系统只是换材质参数：树叶 `travel=0, twinkleSpeed=1.0`；金带 `travel=1.0, twinkleSpeed=1.35`；挂饰换一个专门画星芒的片元着色器；星环 `travel=0.85/0.65`。倒影连几何体都不复制——直接拿主树的 `BufferGeometry`，换一份 `uReflect=1` 的材质和 `scale.y = -0.65` 的镜像对象，几乎零额外内存。

### 3. 最关键的调参：Bloom 阈值 1.7

这个项目花时间最多、也最值得分享的，是 **Bloom 的平衡**。

最初版把所有粒子颜色乘得很高，Bloom 用常见的 `strength 1.0 / threshold 0.2`，结果树顶和树身大面积过曝，整个画面像被手电筒照了一样白。原因很简单：上万个粒子是加法叠加的，重叠区域的 HDR 值远高于 1；而 Bloom 只看「亮度是否超过阈值」，阈值 0.2 意味着几乎整棵树都会参与模糊，叠加越多越白。

最后的方案是双向调节：

- 把普通树叶的 HDR 亮度降到约 **0.3–0.7**，挂饰/星/流光波/烟花峰值保留在 **1.5–4.8**；
- 把 Bloom 阈值直接提到 **1.7**，强度 `0.62`、半径 `0.46`。这样只有真正的高光（挂饰亮核、星、灯带流光、烟花）会溢光，树叶本身不糊；
- 树尖处 6 股螺旋 + 3 股金带 + 填充全部挤在一个很小的锥体里，单位面积粒子数是树脚的十倍以上。为此又给 `t > 0.55` 的粒子加了逐渐变暗的 taper（最多压到 10%），树尖才从“白团”变成有颜色的冰晶尖；
- 烟花为了在阈值 1.7 下依然能发光，HDR 基础亮度设到 4.0–4.6，寿命内用 `t^0.92` 衰减，叠加 `1 + 1.35 * exp(-(1-t) * 13)` 的爆闪因子。

一句话总结：**别靠提高所有像素的亮度来让画面变亮；先压低基底，再把阈值抬高，只让该发光的东西发光。**

### 4. 极光：一道会呼吸的噪声光幕

极光写在场景内层大球壳的片元着色器里。它把视线方向转成天穹坐标 `h = d.y` 和 `q = d.xz / (d.y + 1.25)`，然后分两层画光幕：

- **主幕**：底边高度 `b1` 由 2–3 个不同频率的正弦波 + fbm 抖动叠加，横向位置由高斯包络 `env1` 限制在右侧；`dy1 = h - b1`；
- **底边**：`smoothstep(-0.016, 0.02, dy1)` 形成柔和的亮边；
- **向上拖尾**：`exp(-max(dy1, 0) * 8.6)`，越往上越暗；
- **竖向光柱**：用高频 value noise 调制 `rays1`，再用低频噪声挖出几道「折叠缝隙」`folds1`；
- **颜色**：按 `dy1` 从翠绿渐变到青蓝，再到高处的紫罗兰；
- **副幕**：同样逻辑换一套参数，放在画面左侧偏低的位置，颜色偏青蓝。

左、右光幕再加上底色里的深蓝渐变、星云、地平线雾带，整片极光只需要一个片元着色器，没有额外顶点或贴图开销，而且会随时间缓慢流动。

### 5. 烟花：CPU 粒子池 + 线段拖尾 + 永远开在树后

烟花系统是一个上限 6000 颗的 CPU 对象池：

- 每个粒子保存位置、速度、HDR 基色、寿命、尺寸、阻力、重力、闪烁强度和随机相位；
- 每帧更新速度（阻力是 `drag^(dt*60)`，再减重力）、位置、寿命；死亡的粒子回收进空闲栈；
- 点的位置/颜色/尺寸写进动态缓冲，每帧只上传活跃粒子；
- **拖尾**：为每颗粒子同时生成一条 `LineSegments`，头是当前位置，尾是 `pos - vel * 0.072`，头部颜色是烟花亮度的 52%，尾部接近全黑，配合 Bloom 就是一条条发光的星轨；
- 四种形态都由 `spawn()` 生成：牡丹用球面均匀采样 + 外层偏快、14% 内层慢速填充；垂柳给初速度一个向上偏移并加大阻力、重力，让轨迹先上扬再下垂；星环在一个随机朝向的平面基向量上按角度均匀取方向；爆裂用较慢的低速 + 0.72 的强闪烁权重。

**烟花怎么保证永远在树后面、还正好在鼠标点的位置？**  
每次绽放前，根据当前相机位置和 `controls.target` 实时算一块「树后 14–19 单位」的背景平面：

- 用相机四元数取屏幕右方向和上方向，屏幕中心点沿视线延长 `distToTarget + depth`；
- 自动烟花直接用 NDC 坐标 `(nx, ny)` 投到这块平面上；
- 点击烟花先取点击位置 NDC，截断到合理范围，再投到平面上——所以哪怕你旋转了视角，烟花也会开在点击处对应的背景夜空里，树在它前面，层次感始终正确。

### 6. 音乐：没有音频文件的八音盒

`src/music.js` 是一个小型合成器 + 编曲器：

- 编曲是 16 小节、4/4 拍、108 BPM 的《Jingle Bells》副歌：`PROGRESSION` 存每小节和弦（C / F / G），`MELODY` 存每小节旋律事件 `[拍, MIDI 音高, 时长]`；
- 每个钟琴音由 5 个分音实时合成：基频正弦（0.62）、2.005×（0.20）、3.01×（0.10）、4.16×（0.055）、三角波琴体（0.14），分别以不同速度指数衰减，合起来就是带金属泛音的八音盒质感；
- 每小节还有：5 音铺底和弦（失谐正弦 + 三角波过低通，慢起慢收）、低音根音与五度音、8 个 8 分音符的星光琶音（左右声像交替）、反拍上的雪橇铃（噪声过带通）；
- 混响用卷积实现，脉冲响应是运行时生成的两声道噪声，按指数衰减并做低通；此外还有一条附点八分延迟回声（延迟时间 `BEAT * 0.75`、反馈 0.26、低通 2400Hz）接到混响上；
- 调度采用按小节 lookahead：每 120ms 检查一次，把未来 1.85 秒内的小节全部排进 AudioContext 时间轴；停止时把整条 session 总线指数淡出并断开，旧音的尾巴不会在下次播放时“诈尸”；
- 音乐播放时 `getBeatPulse()` 会根据当前音频时间返回每拍从 1 衰减到 0 的脉冲值，主循环把它叠加进 `uPulse` 和 Bloom，树就会跟着节拍一明一暗。

### 7. 单文件、性能与细节工程

- **单文件产物**：`scripts/build.mjs` 用 esbuild 把入口、Three.js 和全部模块压成 IIFE，再把 JS 与 CSS 内联进模板写成根目录 `index.html`。最终 652 KB，`file://` 直接打开没有任何跨域或资源缺失问题。
- **性能分级**：屏幕最短边小于 700、CPU 核心 ≤ 4 或设备内存 ≤ 4GB 时启用低配档：粒子 ×0.58、烟花池 3600、DPR 上限 1.5、像素预算 2.2M；桌面则是 DPR 上限 1.75、像素预算 3.9M。实际 DPR 还会按 `屏幕面积 × DPR² ≤ 预算` 二次封顶。
- **自适应降分辨率**：如果 FPS 连续低于 37，会自动分两级把 DPR 每次降 0.3。
- **点大小与分辨率无关**：`gl_PointSize = aSize * uScale / -mvPosition.z`，其中 `uScale = 画布物理高度 / (2 * tan(fov/2))`，因此从 1080p 到 2K 屏到手机，粒子的视觉大小一致。
- **可访问性与兼容**：按钮支持键盘操作、`aria-pressed`、焦点环；隐藏界面时把 `#ui` 设为 `inert` + `aria-hidden`；画布有文字描述；`prefers-reduced-motion` 下关闭自动旋转、开场标题与自动烟花；WebGL 不可用或上下文丢失时显示友好的降级提示。

---

## 四、想改成你自己的？二次开发指南

### 1. 先记住一条原则

**改源码请改 `src/`，改完重新构建；不要直接改根目录的 `index.html`。**  
根目录的 `index.html` 是 `npm run build` 生成的成品，直接改它，下次构建就会被覆盖。

### 2. 目录结构

```text
3D-Glowing-Particle-Christmas-Tree/
├─ index.html               ← 构建产物：652 KB 单文件成品，可直接双击 / 发送 / 部署
├─ src/
│  ├─ index.html            ← 页面模板 + UI 结构与文案
│  ├─ style.css             ← 界面样式、动效、响应式、减弱动态偏好
│  ├─ main.js               ← 场景装配、相机、交互、主循环、自适应性能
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
├─ docs/images/             ← 截图
├─ package.json / LICENSE / README.md
```

### 3. 「我想改 X」速查表

| 想改什么 | 去哪里改 | 关键位置 / 参数 |
| --- | --- | --- |
| 树的高矮胖瘦、树顶星高度 | `src/tree.js` | `export const TREE = { height: 9.0, radius: 3.25, starY: 9.5 }`；大幅改高度时同步把 `src/shaders.js` 的 `PARTICLE_VERT` 里 `p.y / 9.0` 改成新高度，并调整 `src/main.js` `getBaseView()` 的目标 `y` |
| 树的分层轮廓 | `src/tree.js` | `coneRadius(t)`：`tiers = 7.0` 层数、`1.0 - 0.085 * tri` 每层收缩比例 |
| 螺旋粒子带数量 / 密度 / 缠绕圈数 | `src/tree.js` | `buildFoliage()`：`strands = 6`、`perStrand = 3600 * scale`、`turns = 6.6 + (s % 3) * 0.35`、`fillN = 7400 * scale` |
| 树叶配色 | `src/tree.js` | `FOLIAGE_STOPS`（5 个高度色标）、`GOLD_FLECK`、`ICE_FLECK`、`BERRY`；颜色都是 `hdr('#hex', 亮度倍数)` |
| 金色灯带 | `src/tree.js` | `GARLAND_COLORS`、`buildGarland()` 的 `strands = 3`、`perStrand = 1700 * scale`、`turns = 5.8 + s * 0.25` |
| 挂饰颜色 / 数量 / 大小 | `src/tree.js` | `ORNAMENT_CHOICES`（颜色 + 权重）、`buildOrnaments()` 的 `count = 210`、`big` 概率 0.36、尺寸范围、`hdr(hex, 1.32 + rng * 0.32)` |
| 树顶星颜色 / 星芒 / 大小 | `src/tree.js` | `buildStar()` 顶部 `warmWhite / warmGold / outlineGold`、`rayDefs` 数组（方向、长度、权重）、`haloGold / haloIce`；星形半径 `buildStarPolygon(1.02, 0.44)`；光晕平面在 `createTree()` 里 `new THREE.PlaneGeometry(6.4, 6.4)` |
| 双星环大小 / 倾斜 / 转速 | `src/tree.js` | `createTree()` 里的 `orbitCount1 = 2600` / `orbitCount2 = 1200`、`radius: 5.85 / 7.65`、`orbitTilt1.rotation.set(0.3, 0, -0.24)`、`orbitTilt2.rotation.set(-0.38, 0, 0.31)`；转速在 `update()`：`time * 0.16 / -0.11` |
| 星盘魔法阵 | `src/tree.js` | `buildMagicCircle()` 的 `ringSpecs`（5 层环半径、数量、断弧、颜色）与 12 条辐条循环；旋转速度在 `update()` 的 `magicPoints.rotation.y = time * 0.035` |
| 极光位置、形状、颜色 | `src/shaders.js` | `SKY_FRAG` 中主幕 `cx1 = 0.12`、`width1`、`b1`（底边高度与波形）、`a1` 颜色混合；副幕 `cx2 = -0.24`、`b2`；夜空底色在 `main()` 开头的 `vec3(...)` 渐变。默认视角下 `q.x` 可见范围约 ±0.25 |
| 远星 / 雪 / 萤火数量 | `src/environment.js` | `starCount = 2600`、`snowCount = 1800`、`flyCount = 170`、`flyPalette` |
| 烟花配色 / 形态 | `src/fireworks.js` | `PALETTES`（7 套配色）、`FIREWORK_TYPES`、`spawn()` 里 `ring / willow / crackle / peony` 四段参数（数量、初速 `baseSpeed`、寿命、阻力 `drag`、重力、尺寸） |
| 烟花齐放 / 环境烟花频率 | `src/main.js` | `launchVolley()`（三连发 NDC 位置、配色候选、`delay: 0 / 170 / 350`）、`spawnAmbient()`、`finishBoot()` 的 `finaleAt = buildStart + 6.35`、`animate()` 中的 `state.nextAutoFirework = t + 2.4 + fxRng() * 2.8` |
| 八音盒曲目 / 速度 | `src/music.js` | 顶部 `BPM = 108`、`CHORDS`、`PROGRESSION`（16 小节和弦）、`MELODY`（16 小节旋律，事件 `[拍, MIDI 音高, 时长拍数]`）；各声部音量在 `_scheduleBar()` |
| 辉光强度 / 阈值 / 半径 | `src/post.js` + `src/main.js` | `new UnrealBloomPass(resolution, 0.62, 0.46, 1.7)` 三个参数分别是强度 / 半径 / 阈值；`baseBloom: 0.62`；动态公式在 `animate()`：`bloom.strength = post.baseBloom + pulse * 0.24 + beat * 0.05` |
| 色散 / 暗角 / 颗粒 / 曝光 | `src/shaders.js` + `src/main.js` | `GRADE_SHADER` 的 `uCA / uVignette / uGrain`；`renderer.toneMappingExposure = 1.02`；`grade.uniforms.uCA.value = 0.0022 + pulse * 0.0022` |
| 镜头取景 / 自动旋转 / 缩放范围 | `src/main.js` | `getBaseView(aspect)`（`target`、横屏 `dist = 25.2`、`az = 0.2`、`cp = 0.11`）；`controls.minDistance = 9.5 / maxDistance = 42 / autoRotateSpeed = 0.58`；开场推近在 `startOpeningTween()` |
| 品牌名、日期、片头祝福、按钮文字 | `src/index.html`（+ `src/main.js` 的加载文案） | 品牌 `.brand__title` / `.brand__sub`、日期 `.meta__date`、片头 `<h2 class="intro__title">` / `.intro__sub`；加载提示在 `main.js` `boot()` 的 `setLoader(10/54/84/100, '…')` |
| 主题色 / 字体 / 毛玻璃 | `src/style.css` | `:root` 的 `--gold / --gold-bright / --emerald / --ivory / --serif / --sans / --mono`，以及 `.dock` 的 `background / backdrop-filter` |

### 4. 三个最常见的上手改动

#### ① 换树叶配色

打开 `src/tree.js`，`FOLIAGE_STOPS` 是从树脚（0.0）到树尖（1.0）的 5 个高度色标：

```js
const FOLIAGE_STOPS = [
  [0.0, hdr('#2a3bd0', 0.42)],   // 树脚：深宝蓝
  [0.3, hdr('#4356f0', 0.46)],
  [0.58, hdr('#7a5cff', 0.49)],
  [0.82, hdr('#c66bff', 0.52)],
  [1.0, hdr('#ffb8ec', 0.56)],   // 树尖：粉白
];
```

`hdr('#hex', 强度)` 的第二个参数是 HDR 线性亮度倍数。树叶建议控制在 **0.35–0.65**，调太高会盖过挂饰和树顶星，而且容易整片泛白。

#### ② 把「Merry Christmas」换成给朋友的专属祝福

打开 `src/index.html`，找到：

```html
<h2 class="intro__title"><em>Merry</em> Christmas</h2>
<p class="intro__sub">愿星光落满你的圣诞夜</p>
```

改成：

```html
<h2 class="intro__title"><em>To</em> 小夏</h2>
<p class="intro__sub">愿你的十二月，每天都在发光</p>
```

`<em>` 里的词是香槟金斜体，其余是象牙白；标题设置了不换行，所以别写太长。品牌名、页签标题也在同一个文件里（`<title>`、`.brand__title`、`.brand__sub`、`.meta__date`）。

#### ③ 换歌、或者调辉光

- **换歌**：打开 `src/music.js`，`CHORDS` 定义可用和弦（`pad` 铺底音、`bass` 低音、`fifth` 五度音、`tones` 四个琶音音高），`PROGRESSION` 是 16 小节和弦名，`MELODY` 是 16 小节旋律事件。例：把第一小节改成《平安夜》开头的 G4-A4-G4，就是 `[[0, 67, 2], [2, 69, 1.5], [3.5, 67, 0.5]]`（60 = C4，69 = A4，72 = C5，每小节 0–4 拍）。BPM 在文件顶部。
- **调辉光**：打开 `src/post.js`：

```js
const bloom = new UnrealBloomPass(new THREE.Vector2(...), 0.62, 0.46, 1.7);
//                                                          │     │     └─ 阈值 threshold
//                                                          │     └─────── 半径 radius
//                                                          └───────────── 强度 strength
return { ..., baseBloom: 0.62 };
```

想更梦幻：把强度提到 `0.75–0.9`，或把阈值从 `1.7` 降到 `1.4–1.6`（别同时大幅提高，否则树身会糊）。想更锐利：把半径降到 `0.35–0.4`，或阈值提到 `1.9–2.1`。整体偏暗/偏亮就改 `src/main.js` 里的 `renderer.toneMappingExposure = 1.02`（建议 0.85–1.2）。

### 5. 改完如何生成新文件并查看

**环境准备**：只需要 Node.js 18 或更高版本（我在 Node.js 24.16 上开发验证）。只是打开来玩不需要 Node。

```bash
cd 3D-Glowing-Particle-Christmas-Tree
npm install          # 只需第一次：three@0.187.0 + esbuild + playwright-core
# ……修改 src/ 里的文件……
npm run build
```

构建成功会输出：

```text
[build] index.html  652 KB  (14:04:32)
```

脚本会重新打包 JS、读取 CSS 和模板，把全部代码内联进根目录的 `index.html`。

查看效果的三种方式：

| 方式 | 操作 | 说明 |
| --- | --- | --- |
| 直接打开 | 双击根目录 `index.html` | 最简单，和发给别人的最终文件完全一致 |
| 开发服务器 | `npm run dev`，访问 `http://localhost:5173` | 监听 `src/` 改动并自动重建，改完保存、刷新浏览器即可；端口被占用时可用 `PORT=5174` |
| 自动化自检 | `npm run qa` / `npm run qa:mobile` | 用本机 Edge/Chrome 无头跑完整交互并截图；浏览器不在默认路径设 `BROWSER_PATH`，截图目录用 `QA_OUT` 指定；默认在系统临时目录 `aurora-noel-qa/` |

发布与分享：

- **推送到本仓库**：`git add . && git commit -m "feat: my christmas tree" && git push`，GitHub Pages 会自动重新发布；
- **只发给朋友**：把最新构建出的 **`index.html` 单文件**发给对方即可（652 KB，不用发 `src/` 和 `node_modules/`）；微信/QQ 若拦截 `.html`，先压缩成 zip 再发；
- **想要在线链接**：Fork 仓库 → Settings → Pages → 选择 `main` 分支 `/ (root)` → 保存；仓库已有 `.nojekyll`，不用额外配置。

### 6. 三个容易踩的坑

1. **改了根目录的 `index.html`，一构建就没了**：请改 `src/` 里对应的源文件，根目录 `index.html` 是产物。
2. **调高粒子亮度后树变糊/变白**：不是曝光不够，而是 Bloom 阈值被大量基底像素触发了。优先调 `src/post.js` 的 `strength / threshold`，或按上文把基础粒子亮度压在 0.3–0.7。
3. **构建后刷新没变化 / 音乐不响**：浏览器会缓存本地页面，按 `Ctrl + F5` 强刷；音乐必须由用户点击「音乐」按钮触发，因为浏览器禁止自动播放音频。

---

## 五、结语

做这棵树的初衷其实很简单：每年圣诞都想做点有仪式感的东西，但现成的粒子圣诞树大多是几张图片轮播，或者一个转圈的粒子圆锥。于是干脆把脑海里的画面都塞进去——极光、星环、冰湖倒影、星盘、宝石、烟花、八音盒，再把它压成一个双击就能打开的网页。

如果你愿意，它现在也可以变成你自己的：换一套配色、写上朋友的名字、换一首歌，或者加一个新的烟花形态，然后重新 `npm run build` 就好。整个项目是 MIT 开源的，所有源码和每一张配图都在仓库里。

- 🌐 **在线体验**：<https://asxiangeshennan.github.io/3D-Glowing-Particle-Christmas-Tree/>
- 📝 **CSDN 原文**：<https://blog.csdn.net/2503_93333717/article/details/172584397>
- 💻 **GitHub 仓库**：<https://github.com/Asxiangeshennan/3D-Glowing-Particle-Christmas-Tree>
- 📄 **License**：MIT（Copyright © 2026 Asxiangeshennan）

如果这棵树让你「哇」了一下，欢迎在 GitHub 点一个 ⭐ Star，或者把它发给那个你想说圣诞快乐的人。

**圣诞快乐，愿星光落满你的圣诞夜。** 🎄✨
