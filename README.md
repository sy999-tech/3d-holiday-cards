# 3D Holiday Particle Greeting Cards · 3D 粒子互动节日贺卡合集

一套面向移动端竖屏与桌面端自适应的 **3D 粒子互动节日贺卡** 作品集项目（含 **圣诞节 / 2027 元旦 / 2027 丁未春节** 三大独立主题），采用零构建纯前端静态架构、零外部 CDN 依赖，内置自定义 3D 粒子引擎、纯 Web Audio API 音乐盒合成旋律与隐藏式专属制卡工作台。

## 在线体验（Live Demos）

| 节日主题 | GitHub Pages 在线预览 | 隐藏制卡工作台（定制链接） |
| :--- | :--- | :--- |
| 🎄 **圣诞节 · 3D 粒子圣诞树** | [立即体验](https://sy999-tech.github.io/3d-holiday-cards/) | [打开制作台](https://sy999-tech.github.io/3d-holiday-cards/?make=1) |
| ✨ **2027 元旦 · 3D 跨年星光烟花** | [立即体验](https://sy999-tech.github.io/3d-holiday-cards/newyear.html) | [打开制作台](https://sy999-tech.github.io/3d-holiday-cards/newyear.html?make=1) |
| 🏮 **2027 丁未春节 · 3D 宫廷红灯笼** | [立即体验](https://sy999-tech.github.io/3d-holiday-cards/spring.html) | [打开制作台](https://sy999-tech.github.io/3d-holiday-cards/spring.html?make=1) |

*(Netlify 超短链线上版同步运行于：https://christmas-siyu.netlify.app)*

---

## 视觉预览

| 🎄 圣诞节 · 暖金翠绿粒子树 | ✨ 2027 元旦 · 午夜蓝金星芒 | 🏮 2027 春节 · 朱红鎏金宫灯 |
| :---: | :---: | :---: |
| ![Christmas 3D Particle Tree](./og-cover.png) | ![2027 New Year 3D Starburst](./og-newyear.png) | ![2027 Spring Festival 3D Lantern](./og-spring.png) |

---

## 核心特性与技术亮点

1. **三步式仪式感交互**：
   - **火漆印章开场**：双语烫金信封封面展示收件人称呼（`To · XXX`），轻触压纹火漆印章即可顺滑解锁移动端 Web Audio 音频。
   - **3D 粒子漩涡聚拢与互动**：数千颗粒子从星云漩涡汇聚成 3D 圣诞树 / 立体 2027 星环 / 3D 宫廷红灯笼；支持 360° 惯性拖拽旋转、双指缩放，轻触夜空任意位置绽放 3D 粒子烟花。
   - **毛玻璃打字机贺卡**：轻触顶部星芒或底部信笺按钮展开毛玻璃双语贺卡，支持逐字打字机浮现与随时收起继续赏景。
2. **自定义 3D 渲染与性能优化**：
   - 圣诞版采用 **Three.js + 自定义 GLSL 粒子着色器**，支持软件 WebGL 分辨率自适应与平滑径向光晕衰减；
   - 元旦版与春节版采用 **纯原生 3D 透视 Canvas 引擎**，单文件（~105 KB）免编译、离线双击即开。
3. **纯代码 Web Audio API 音乐盒合成**：
   - 零 MP3 外部依赖，实时合成多声部钢片琴 / 古筝五声旋律（圣诞颂、平安夜、友谊地久天长、欢乐颂、喜洋洋、花好月圆夜）与互动风铃音效。
4. **无后端专属定制与隐私隐藏制作台**：
   - 仅在访问 `?make=1` / `#make` 时动态挂载制卡工作台，收件人视角零模板痕迹；
   - 内置五大对象分类模板（给亲人 / 给朋友 / 给同学 / 给老师 / 通用经典）、UTF-8 混淆短参编解码与 Safari / 微信兼容的一键复制「暖心话术 + 链接」。

---

## 作者
**郭思语 (sy999-tech)**
