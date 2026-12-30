// 新建一篇笔记草稿：npm run new -- 英文文件名 "标题"
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const [slug, ...rest] = process.argv.slice(2);
const title = rest.join(' ').trim() || '标题';
const fail = (message) => {
  console.error(message);
  process.exit(1);
};

if (!slug) fail('用法：npm run new -- hello-world "标题"');
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) fail('文件名会变成网址，只能用小写字母、数字和连字符，例如 hello-world');
const dir = `src/content/notes/${slug}`;
if (existsSync(dir) || existsSync(`${dir}.md`)) fail(`${slug} 已经存在，换一个名字`);

const now = new Date();
const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}/index.md`, `---\ntitle: ${JSON.stringify(title)}\ndate: ${date}\ntags: []\ndraft: true\n---\n\n`);
console.log(`已新建 ${dir}/index.md
图片放在同一个文件夹，文章里写 ![图片说明](./图片名.jpg)
写完把 draft: true 删掉才会发布。`);
