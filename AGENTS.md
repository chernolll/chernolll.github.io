# chernolll.github.io

chernolll（开发者）的个人网站，主要给朋友和自己看，没有求职或获客目标。纯中文，内容有四类：项目、笔记、经历、生活。Astro 静态站，部署在 GitHub Pages：https://chernolll.github.io

当前状态和下一步：[docs/progress.md](docs/progress.md)，开始任务前先读。
其他文档按需读，索引在 [docs/README.md](docs/README.md)，不要一次全读。

## 命令

都在项目根目录运行。Node 版本由 `.node-version` 锁定，交互式终端进目录时 fnm 会自动切换；非交互 shell 里要加前缀 `fnm exec`，例如 `fnm exec npm run build`。

- 安装：`npm ci`
- 预览：`npm run dev`，地址 http://localhost:4321。Agent 运行时它会转到后台，用 `npx astro dev status` 查看、`npx astro dev stop` 停止
- 类型检查：`npm run check`
- 构建：`npm run build`，产物在 `dist/`
- 看构建产物：`npm run preview`
- 测试：`npm test` 跑全部，约 20 秒；也可以单跑 `npm run test:unit`、`test:build`、`test:e2e`。浏览器测试第一次要先运行 `npx playwright install --only-shell chromium`
- 新建笔记草稿：`npm run new -- 英文文件名 "标题"`
- 检查图片：`npm run images`；自动修复 `npm run images:fix`，会覆盖原文件
- 本机的浏览器缺系统库（报 `libnspr4.so`）时，在测试命令前加 `LD_LIBRARY_PATH=$HOME/.local/lib/chromium-deps`

测试会截图到 `tests/.out/shots/`。改了界面要在约 375、600、1280 三种宽度下看截图，三种宽度用的是三份不同的稿纸排版。

## 约定和禁区

- 首页除笔记外的文案和数据只改 `src/data/home.ts`。值为 `null` 表示用户还没提供，页面会显示横线和红笔提醒。
- 错题和同桌在 `src/content/*.yaml`。加朋友的链接前，先确认用户问过对方。
- 笔记是 `src/content/notes/` 里的 Markdown，字段说明见 [docs/specs/notes.md](docs/specs/notes.md)。测试文章只放 `tests/fixtures/`，不要放进正式目录。
- 图片放在笔记旁边，说明见 [docs/specs/images.md](docs/specs/images.md)。提交前检查报错时要修图，不要用 `--no-verify` 跳过，否则照片的拍摄位置会公开。
- 不要替用户编造经历、项目、文章、兴趣或联系方式，缺的保持 `null`。
- 仓库是公开的，文档也是；推送 `main` 会直接更新线上网站。邮箱等个人信息，用户明确同意后才能写进代码、文档或提交记录。提交用本仓库 git 配置里的 GitHub noreply 邮箱，重新克隆后要再设一次。
- 不要运行 `npm audit fix --force`，它会把 Astro 降到 5。
- 不要直接引入 `@fontsource/*` 的 CSS，访客会因此下载 8 MB 以上的字体。做法见 [docs/architecture.md](docs/architecture.md) 的“字体”。
- `src/generated/` 是自动生成的，不要手改，也不要提交。

## 文档维护

交付前自己更新受影响的文档，不用等用户提醒：

| 发生了什么 | 更新 |
|---|---|
| 完成、开始或搁置了一件事，发现新问题 | docs/progress.md |
| 做了以后可能有人想推翻、代价又大的选择，或用户拍板 | docs/decisions.md |
| 模块、数据流、外部依赖变了 | docs/architecture.md |
| 目标、范围、里程碑变了 | 本文件开头；内容多了就新建 docs/product.md |
| 颜色、字体、组件、交互规则变了 | docs/design.md |
| 命令、约定、禁区变了 | 本文件 |
| 新增或删除了文档 | docs/README.md |

- 只改受影响的那几行。改错字、调一处样式这类小改动不用更新文档。
- 进度写现状，不写流水账：改掉旧状态，不要在后面追加。
- 没验证过的不写“完成”，写明还差什么。
- 一个事实只写在一处，别处用链接。
- 文档和代码矛盾时，先查清哪边对，再改错的一边。
- 决策被推翻时写一条新的，在旧标题后注明“已被取代”，不改旧内容。
- 控制长度：本文件不超过 150 行 / 10 KB，进度不超过 120 行 / 10 KB，其他单份不超过 400 行 / 25 KB。更新时发现超了，先删过时和重复的，再按任务拆成几份并更新索引；要删用户写的内容先问。
- 进度里“最近完成”最多留 10 条，更早的：已提交进 git 就删，否则移到 docs/history.md。
- 不写密码、密钥和令牌。
- 汇报时用一行说明更新了哪些文档，或为什么不用更新。
