# 架构

纯静态站，构建时生成 HTML，目前没有客户端脚本，运行时不依赖外部服务。

```
src/data/home.ts ──> src/pages/index.astro ──> dist/
src/ 里用到的字 ──> integrations/subset-fonts.mjs ──> src/generated/fonts/ ──> dist/
```

## 模块

- `src/data/home.ts`：首页的全部内容和红笔文案。
- `src/pages/index.astro`：拼装首页，判断哪一栏还有空、要不要显示提醒。
- `src/components/Manuscript.astro`：作文稿纸，见下。
- `src/components/Section.astro`、`Fill.astro`：栏目外框；有值显示值，`null` 显示横线。
- `src/styles/global.css`：颜色和字体变量、`.pen` 红笔的显隐和书写动画。

## 稿纸排版

`Manuscript` 接收列数 `cols`，构建时把文字逐个放进格子，同时算出每处圈画和旁批在第几行第几列。首页渲染 11、15、20 列三份，用媒体查询只显示一份。

- 整个稿纸是 `aria-hidden`，读屏软件读的是 `index.astro` 里另一份隐藏的正文。
- 一处标记跨行时会拆成几段，旁批跟着最后一段。
- 旁批建议不超过 8 个字，靠右写不下会自动右对齐。改了自我介绍的文字，要重新看三种宽度，旁批位置会变。

## 字体

`subset-fonts.mjs` 在 `astro dev` 和 `astro build` 启动时运行，扫描 `src/` 里的文字，从 fontsource 原文件裁出四个 woff2。

- 只在启动时扫描：开发中新写的字若显示成系统字体，重启 dev。
- 红笔字体只扫描 `data/home.ts` 和 `pages/index.astro`。在别的文件里写红笔文字，要把文件加进脚本的 `from`，否则会缺字。
- 正文放在 `src/` 以外不会被扫描到。
- 文章多了以后 `kai-cjk.woff2` 会变大，到几百 KB 时考虑按页拆分。

## 部署

`.github/workflows/deploy.yml`：推送 `main` 后安装依赖、类型检查、构建，再发布到 GitHub Pages。类型检查或构建失败就不会发布，线上保持旧版。

## 坑

- 截图用足够高的窗口，不要用 Playwright 的 `fullPage`：它截出来会缺批注。推断是临时改窗口尺寸触发了版式切换，书写动画重播。
