# 架构

纯静态站，构建时生成 HTML，只有首页的草稿纸用到客户端脚本，运行时不依赖外部服务。

```
src/data/home.ts ───────> src/pages/index.astro ──────────────┐
src/content/notes/*.md ─> src/lib/load-notes.ts ─> 各页面、RSS ┴─> dist/
src/ 里用到的字 ──> integrations/subset-fonts.mjs ──> src/generated/fonts/ ──> dist/
```

## 模块

- `src/data/home.ts`：首页除笔记外的内容和红笔文案。
- `src/content.config.ts`：笔记的字段校验。`src/lib/load-notes.ts` 是取笔记的唯一入口，草稿在这里过滤。
- `src/lib/channels.ts`：“联系”栏的频道，平台名加账号自动生成网址。加频道改 `home.ts` 的 `channels`，支持新平台才改这里。
- `src/lib/notes.ts`、`manuscript.ts`：排序分组和稿纸排版的纯函数，不能引入 Astro，否则单元测试跑不了。
- `src/content/mistakes.yaml`、`friends.yaml`：错题和同桌，见 [specs/boards.md](specs/boards.md)。
- `src/components/ScratchPad.astro`：草稿纸，自定义元素，数据处理在 `src/lib/scratch.ts`。
- `src/pages/notes/`、`rss.xml.ts`、`404.astro`：笔记列表、文章、标签、订阅和找不到页面。
- `integrations/responsive-images.mjs`、`scripts/check-images.mjs`：图片的多种尺寸和提交前检查，见 [specs/images.md](specs/images.md)。
- `integrations/scrollable-tables.mjs`：给文章里的表格包一层可用键盘滚动的容器。
- `src/pages/index.astro`：拼装首页，判断哪一栏还有空、要不要显示提醒。
- `src/components/Sheet.astro`、`Manuscript.astro`：作文稿纸，见下。
- `src/components/Section.astro`、`Fill.astro`：栏目外框；有值显示值，`null` 显示横线。
- `src/styles/global.css`：颜色和字体变量、`.pen` 红笔的显隐和书写动画。

## 稿纸排版

`src/lib/manuscript.ts` 在构建时按列数把文字逐个放进格子，同时算出每处圈画和旁批在第几行第几列。`Sheet` 渲染 11、15、20 列三份，用媒体查询只显示一份。

- 整个稿纸是 `aria-hidden`，读屏软件读的是 `Sheet` 里另一份隐藏的正文，页面的 `h1` 也在那里。
- 一处标记跨行时会拆成几段，旁批跟着最后一段。
- 旁批建议不超过 8 个字，靠右写不下会自动右对齐。改了自我介绍的文字，要重新看三种宽度，旁批位置会变。

## 字体

`subset-fonts.mjs` 在 `astro dev` 和 `astro build` 启动时运行，扫描 `src/` 里的文字，从 fontsource 原文件裁出四个 woff2。

- 只在启动时扫描：开发中新写的字若显示成系统字体，重启 dev。
- 红笔字体只扫描 `data/home.ts`、`pages/index.astro` 和 `pages/404.astro`。在别的文件里写红笔文字，要把文件加进脚本的 `from`，否则会缺字（`test:build` 会报出来）。
- 正文放在 `src/` 以外不会被扫描到。
- 文章多了以后 `kai-cjk.woff2` 会变大，到几百 KB 时考虑按页拆分。

## 部署

`.github/workflows/deploy.yml`：推送 `main` 后并行跑测试和构建（含类型检查），都通过才发布到 GitHub Pages，否则线上保持旧版。

## 坑

- Astro 渲染 Markdown 出错时只打印日志，构建照样成功。`notes/[...id].astro` 里有一处检查专门拦住这种情况，不要删。
- 两个构建不要同时跑，它们会写同一个 `src/generated/`。
- 截图用足够高的窗口，不要用 Playwright 的 `fullPage`：它截出来会缺批注。推断是临时改窗口尺寸触发了版式切换，书写动画重播。
