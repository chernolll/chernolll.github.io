# 图片

状态：已完成，本地测试通过。是否上线见 [../progress.md](../progress.md)

图片和文章一起放进仓库，由 GitHub Pages 提供访问，不另设图床。用户在 2026-12-30 定的：不想自己搭静态资源服务器。

## 怎么用

1. `npm run new -- hello-world "标题"` 新建 `src/content/notes/hello-world/index.md`，默认是草稿。
2. 图片放进同一个文件夹，文章里写 `![图片说明](./photo.jpg)`。
3. `npm run images` 检查，有问题就运行 `npm run images:fix`。它会覆盖原文件，先留好原图。

## 自动做的事

- 构建时转成 WebP，生成 480、800、1120、1376 四种宽度，滚动到附近才加载。小图不放大。规则在 `integrations/responsive-images.mjs`，宽度跟着正文最宽 43rem 走，改正文宽度时要一起改。
- 图片名写错时构建失败。
- 外链图片和 `public/` 里的图片不处理，原样显示。

## 检查什么

`scripts/check-images.mjs` 检查 `src/content` 和 `public`：带有拍摄位置、长边超过 2400 像素、超过 2 MB、浏览器不支持的格式（如 iPhone 的 HEIC）、损坏的文件。

- 提交前由 `.githooks/pre-commit` 自动检查暂存的图片。`npm ci` 或 `npm install` 时会把 git 的 `core.hooksPath` 指到这个目录，没装过依赖就不会生效。
- `npm test` 也会检查，不通过就不发布网站。
- **在 GitHub 网页上直接上传时没有提交前检查。** 网站不会发布，但带位置的原图已经公开在仓库历史里了。照片尽量在本地提交。
- 自动修复会去掉全部附带信息、摆正方向、缩到 2400 像素以内。动图、SVG 和 HEIC 只检查，要手动处理。

## 限制

- GitHub 单个文件上限 100 MB（网页上传 25 MB），Pages 网站建议不超过 1 GB，每月流量约 100 GB。
- 视频不放仓库，传到视频网站后贴链接。
- 项目卡片暂时不能配图，需要时再加。
