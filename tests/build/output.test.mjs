import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { before, describe, test } from 'node:test';
import { XMLParser, XMLValidator } from 'fast-xml-parser';
import { convert } from 'fontverter';
import sharp from 'sharp';
import { projects } from '../../src/data/home.ts';
import { build } from '../build-sites.mjs';

const read = (path) => readFileSync(path, 'utf8');
const files = (dir) => readdirSync(dir, { recursive: true }).filter((f) => statSync(`${dir}/${f}`).isFile());
const pages = (dir) => files(dir).filter((f) => f.endsWith('.html'));
const textOf = (html) => html.replace(/<(script|style|head)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '');

/** 读字体的 cmap 表，得到它包含的全部字符 */
async function codepoints(path) {
  const b = await convert(readFileSync(path), 'truetype');
  const tables = Array.from({ length: b.readUInt16BE(4) }, (_, i) => 12 + i * 16);
  const cmap = b.readUInt32BE(tables.find((o) => b.toString('latin1', o, o + 4) === 'cmap') + 8);
  const set = new Set();
  for (let i = 0; i < b.readUInt16BE(cmap + 2); i++) {
    const t = cmap + b.readUInt32BE(cmap + 8 + i * 8);
    if (b.readUInt16BE(t) === 12) {
      for (let g = 0; g < b.readUInt32BE(t + 12); g++) {
        const o = t + 16 + g * 12;
        for (let c = b.readUInt32BE(o); c <= b.readUInt32BE(o + 4); c++) set.add(c);
      }
    } else if (b.readUInt16BE(t) === 4) {
      const n = b.readUInt16BE(t + 6) / 2;
      for (let s = 0; s < n; s++)
        for (let c = b.readUInt16BE(t + 16 + n * 2 + s * 2); c <= b.readUInt16BE(t + 14 + s * 2) && c < 0xffff; c++) set.add(c);
    }
  }
  return set;
}

for (const [fixture, name] of [['notes', '有文章'], ['empty', '没有文章']]) {
  const dir = `tests/.out/${fixture}`;
  describe(name, () => {
    before(() => {
      const { status, stdout, stderr } = build(fixture);
      assert.equal(status, 0, stdout + stderr);
      assert.ok(!(stdout + stderr).includes('[ERROR]'), stdout + stderr);
    });

    test('站内链接和资源都存在', () => {
      const broken = [];
      for (const page of pages(dir))
        for (const [, url] of read(`${dir}/${page}`).matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
          const path = `${dir}${decodeURIComponent(url)}`;
          if (!existsSync(url.endsWith('/') ? `${path}index.html` : path)) broken.push(`${page} -> ${url}`);
        }
      assert.deepEqual(broken, []);
    });

    test('每页有标题、描述、唯一的 h1，id 不重复', () => {
      for (const page of pages(dir)) {
        const html = read(`${dir}/${page}`);
        assert.match(html, /<title>[^<]+<\/title>/, page);
        assert.match(html, /<meta name="description" content="[^"]+/, page);
        assert.equal(html.match(/<h1/g)?.length, 1, page);
        const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
        assert.equal(new Set(ids).size, ids.length, page);
      }
    });

    test('字体没有缺字，单个不超过 300 KB', async () => {
      const css = files(dir).filter((f) => f.endsWith('.css')).map((f) => read(`${dir}/${f}`)).join('');
      const html = pages(dir).map((p) => read(`${dir}/${p}`));
      const cjk = (s) => new Set([...s.replace(/[\x00-\x7f\s]/g, '')]);
      const pen = html.flatMap((h) => [...h.matchAll(/class="[^"]*\bpen\b[^"]*"[^>]*>([^<]+)/g)].map((m) => m[1])).join('');
      assert.ok(pen.length > 0);
      for (const [font, need] of [['kai-cjk', cjk(html.map(textOf).join(''))], ['hand-cjk', cjk(pen)]]) {
        const url = css.match(new RegExp(`/_astro/${font}[^)"']+`))?.[0];
        assert.ok(url, `CSS 里没有引用 ${font}`);
        assert.ok(statSync(dir + url).size < 300 * 1024);
        const has = await codepoints(dir + url);
        assert.deepEqual([...need].filter((ch) => !has.has(ch.codePointAt(0))), [], font);
      }
    });

    test('站外链接都在新标签页打开，站内链接都不会', () => {
      let external = 0;
      for (const page of pages(dir))
        for (const [tag, href] of read(`${dir}/${page}`).matchAll(/<a\s[^>]*?href="([^"]+)"[^>]*>/g)) {
          const out = /^https?:/.test(href);
          external += out;
          assert.equal(/target="_blank"/.test(tag) && /rel="[^"]*noopener/.test(tag), out, `${page} ${tag}`);
        }
      assert.ok(external > 0);
    });

    test('RSS 和站点地图是合法的 XML', () => {
      for (const f of files(dir).filter((f) => f.endsWith('.xml'))) assert.equal(XMLValidator.validate(read(`${dir}/${f}`)), true, f);
    });
  });
}

describe('有文章时的内容', () => {
  const dir = 'tests/.out/notes';
  test('首页只列最新 5 篇，提醒消失', () => {
    const html = read(`${dir}/index.html`);
    const links = [...html.matchAll(/href="\/notes\/([^"]+)\/"/g)].map((m) => m[1]);
    assert.deepEqual(links, ['kitchen-sink', 'note-5', 'note-4', 'note-3', 'note-2']);
    assert.ok(html.includes('全部笔记'));
    assert.ok(!html.includes('第一篇写什么'));
    assert.ok(!html.includes('笔记在哪'));
  });

  test('文章正文渲染完整', () => {
    const html = read(`${dir}/notes/kitchen-sink/index.html`);
    for (const part of ['<strong>', '<blockquote>', '<table>', 'class="table-scroll"', 'aVeryLongLine', '嵌套']) assert.ok(html.includes(part), part);
    assert.ok(read(`${dir}/notes/note-1/index.html`).includes('正文1'));
  });

  test('图片：多种宽度、不放大、不带拍摄位置', async () => {
    const html = read(`${dir}/notes/kitchen-sink/index.html`);
    const [big, small] = [...html.matchAll(/<img[^>]+>/g)].map((m) => m[0]);
    const widths = (tag) => [...tag.matchAll(/ (\d+)w/g)].map((m) => Number(m[1]));
    assert.deepEqual(widths(big), [480, 800, 1120, 1376]);
    assert.ok(Math.max(0, ...widths(small)) <= 300);
    assert.match(small, /width="300"/);
    for (const tag of [big, small]) {
      assert.match(tag, /alt="[^"]+"/);
      assert.match(tag, /loading="lazy"/);
      assert.ok(!/ widths=|__ASTRO/.test(tag), tag);
    }
    const original = await sharp('tests/fixtures/notes/photo.jpg').metadata();
    assert.ok(original.exif, '测试图本身要带位置信息，这条测试才有意义');
    for (const [, url] of big.matchAll(/(\/_astro\/[^ "]+)/g)) assert.equal((await sharp(dir + url).metadata()).exif, undefined, url);
  });

  test('草稿不出现在任何文件里', () => {
    for (const f of files(dir).filter((f) => /\.(html|xml)$/.test(f))) {
      assert.ok(!/不该出现的草稿|草稿正文|草稿专用标签|secret-draft/.test(f + read(`${dir}/${f}`)), f);
    }
  });

  test('错题按时间排，首页只列 3 条，反引号变成代码', () => {
    const titles = (html) => html.split(/<dl/).slice(0, -1).map((part) => part.slice(part.lastIndexOf('<h3')).replace(/<[^>]+>/g, '').trim());
    const all = ['以为 Array.sort() 会按数字大小排', '第三题', '第二题', '最早的一题'];
    assert.deepEqual(titles(read(`${dir}/mistakes/index.html`)), all);
    assert.deepEqual(titles(read(`${dir}/index.html`)), all.slice(0, 3));
    assert.match(read(`${dir}/mistakes/index.html`), /<code[^>]*>Array\.sort\(\)<\/code>/);
  });

  test('RSS 按时间列出全部文章', () => {
    const { rss } = new XMLParser().parse(read(`${dir}/rss.xml`));
    assert.equal(rss.channel.item.length, 7);
    assert.equal(rss.channel.item[0].link, 'https://chernolll.github.io/notes/kitchen-sink/');
  });

  test('列表按年份分组，标签页只含对应文章', () => {
    const years = [...read(`${dir}/notes/index.html`).matchAll(/<h2 id="y(\d+)"/g)].map((m) => m[1]);
    assert.deepEqual(years, ['2027', '2026', '2025']);
    const tag = read(`${dir}/notes/tags/随笔/index.html`);
    assert.equal(tag.match(/<time/g).length, 5);
    assert.ok(!tag.includes('kitchen-sink'));
  });
});

describe('没有文章时的内容', () => {
  const dir = 'tests/.out/empty';
  test('填了地址的项目，点名字能跳转', () => {
    const linked = projects.filter((p) => p.url);
    assert.ok(linked.length > 0);
    const links = [...read(`${dir}/index.html`).matchAll(/<a href="([^"]+)"[^>]*>([^<]+)</g)].map((m) => `${m[2]} ${m[1]}`);
    for (const { name, url } of linked) assert.ok(links.includes(`${name} ${url}`), name);
  });

  test('首页保留提醒，列表页说明为空', () => {
    assert.ok(read(`${dir}/index.html`).includes('第一篇写什么'));
    assert.ok(read(`${dir}/index.html`).includes('笔记在哪'));
    assert.ok(read(`${dir}/notes/index.html`).includes('还没有笔记'));
    assert.ok(read(`${dir}/mistakes/index.html`).includes('还没有错题'));
    assert.deepEqual(readdirSync(`${dir}/notes`), ['index.html']);
  });
});

for (const [fixture, clue] of [['bad-note', /bad-date/], ['bad-friend', /friends/], ['bad-image', /missing\.jpg/]])
  test(`字段写错时构建失败并指出位置：${fixture}`, () => {
    const { status, stdout, stderr } = build(fixture);
    assert.notEqual(status, 0);
    assert.match(stdout + stderr, clue);
  });
