import assert from 'node:assert/strict';
import { test } from 'node:test';
import { essay } from '../../src/data/home.ts';
import { layout, notePosition, tokenize, type Segment } from '../../src/lib/manuscript.ts';

const text = (row: { ch: string }[]) => row.map((c) => c.ch || '_').join('|');

test('西文两个字母一格，单词间空一格，汉字旁的空格去掉', () => {
  assert.deepEqual(tokenize('用 Astro'), ['用', 'As', 'tr', 'o']);
  assert.deepEqual(tokenize('a b'), ['a', '', 'b']);
  assert.deepEqual(tokenize('𠮷😀'), ['𠮷', '😀']);
});

test('标点不顶格，和上一个字挤一格', () => {
  const { rows } = layout('题', [[{ text: '一二三。四' }]], 5);
  assert.equal(text(rows[1]), '_|_|一|二|三。');
  assert.equal(text(rows[2]), '四');
});

test('标题：宽稿纸空四格，窄稿纸居中，长标题换行后对齐', () => {
  assert.equal(text(layout('笔记', [], 20).rows[0]), '_|_|_|_|笔|记');
  assert.equal(text(layout('笔记', [], 11).rows[0]), '_|_|_|_|笔|记');
  const { rows } = layout('一二三四五六七八九十甲乙丙', [], 11);
  assert.equal(text(rows[0]), '_|一|二|三|四|五|六|七|八|九');
  assert.equal(text(rows[1]), '_|十|甲|乙|丙');
});

test('标记跨行时拆开，旁批只跟着最后一截', () => {
  const { runs } = layout('题', [[{ text: '一二三四五', mark: 'wave', note: '批' }]], 5);
  assert.deepEqual(runs.map((r) => [r.row, r.start, r.end, r.note]), [[1, 2, 5, undefined], [2, 0, 2, '批']]);
});

test('旁批靠右写不下时右对齐', () => {
  const run = { row: 0, start: 8, end: 10, mark: 'wave' as const, order: 0 };
  assert.deepEqual(notePosition({ ...run, note: '这句写得好' }, 10), { side: 'right', offset: 0 });
  assert.deepEqual(notePosition({ ...run, start: 1, note: '好' }, 10), { side: 'left', offset: 1 });
});

test('任何标题和正文都不会超出列数，也不丢字', () => {
  const samples: [string, Segment[][]][] = [
    [essay.title, essay.paragraphs],
    ['在 Astro 里写 TypeScript，标题特别长的时候稿纸要不要换行？一二三四五六七八九十', []],
    ['一二三四五六七八九十', []],
  ];
  for (const [title, paragraphs] of samples)
    for (const cols of [11, 15, 20]) {
      const { rows } = layout(title, paragraphs, cols);
      assert.ok(rows.every((r) => r.length <= cols), `${title} ${cols}`);
      const want = (title + paragraphs.flat().map((s) => s.text).join('')).replace(/\s/g, '');
      assert.equal(rows.flat().map((c) => c.ch).join(''), want);
    }
});
