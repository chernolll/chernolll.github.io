import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allTags, groupByYear, isoDate, noteUrl, tagUrl, visibleNotes, type NoteLike } from '../../src/lib/notes.ts';

const note = (id: string, date: string, extra: Partial<NoteLike['data']> = {}): NoteLike => ({
  id,
  data: { title: id, date: new Date(date), tags: [], draft: false, ...extra },
});

test('新的在上，同一天按文件名排', () => {
  const list = visibleNotes([note('b', '2026-01-01'), note('c', '2027-01-01'), note('a', '2026-01-01')], false);
  assert.deepEqual(list.map((n) => n.id), ['c', 'a', 'b']);
});

test('草稿只在要求时出现，且不改动传入的数组', () => {
  const input = [note('a', '2026-01-01'), note('d', '2026-02-01', { draft: true })];
  assert.deepEqual(visibleNotes(input, false).map((n) => n.id), ['a']);
  assert.deepEqual(visibleNotes(input, true).map((n) => n.id), ['d', 'a']);
  assert.deepEqual(input.map((n) => n.id), ['a', 'd']);
});

test('按年分组，元旦前后不串年', () => {
  const groups = groupByYear(visibleNotes([note('old', '2025-12-31'), note('new', '2026-01-01')], false));
  assert.deepEqual(groups.map((g) => [g.year, g.notes.map((n) => n.id)]), [['2026', ['new']], ['2025', ['old']]]);
  assert.deepEqual(groupByYear([]), []);
});

test('日期按 UTC 显示', () => assert.equal(isoDate(new Date('2026-01-01')), '2026-01-01'));

test('标签去重', () => {
  assert.deepEqual(allTags([note('a', '2026-01-01', { tags: ['b', 'a'] }), note('b', '2026-01-01', { tags: ['a'] })]), ['a', 'b']);
});

test('网址会转义，子目录保留斜杠', () => {
  assert.equal(noteUrl('2026/hello'), '/notes/2026/hello/');
  assert.equal(tagUrl('C++ 笔记'), '/notes/tags/C%2B%2B%20%E7%AC%94%E8%AE%B0/');
});
