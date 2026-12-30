---
title: 测试：在 Astro 里写 TypeScript，标题特别长的时候稿纸要不要换行？
date: 2027-03-08
summary: 把各种排版都放进来，检查会不会撑破页面。
tags: [前端, C++ 笔记]
---

第一段有**着重的字**、*强调*、`inline code` 和[站内链接](/notes/)。饕餮、龘这类生僻字也要显示。

![测试用的渐变图](./photo.jpg)

![小图不放大](./small.png)

## 二级标题

> 引用一段话。

- 列表一
- 列表二
  - 嵌套

### 代码

```ts
const aVeryLongLine = 'this line is intentionally long so that the code block has to scroll horizontally instead of stretching the page';
```

| 名称 | 说明 | 很长的一列 | 再来一列 | 最后一列 |
|---|---|---|---|---|
| 甲 | 乙 | 这里的内容比较长一些 | 丙丙丙丙丙 | 丁丁丁丁丁 |

https://example.com/a/very/long/url/that/should/wrap/instead/of/overflowing/the/page/on/small/screens
