import assert from 'node:assert/strict';
import { test } from 'node:test';
import { channels } from '../../src/data/home.ts';
import { resolveChannel } from '../../src/lib/channels.ts';

test('只填平台和账号就得到网址，带不带 @ 都行', () => {
  assert.deepEqual(resolveChannel({ platform: 'youtube', id: '@abc' }), { label: 'YouTube', name: '@abc', url: 'https://www.youtube.com/@abc' });
  assert.equal(resolveChannel({ platform: 'youtube', id: 'abc' }).url, 'https://www.youtube.com/@abc');
  assert.equal(resolveChannel({ platform: 'facebook', id: 'a.b' }).url, 'https://www.facebook.com/a.b');
  assert.equal(resolveChannel({ platform: 'email', id: 'me@example.com' }).url, 'mailto:me@example.com');
  assert.equal(resolveChannel({ platform: 'bilibili', id: '123', name: '昵称' }).name, '昵称');
});

test('没填的留空，其他平台可以自己写', () => {
  assert.deepEqual(resolveChannel({ platform: 'email', id: null }), { label: '邮箱', name: null });
  assert.deepEqual(resolveChannel({ label: '微信', name: 'abc' }), { label: '微信', name: 'abc' });
});

test('填错时报错，不生成坏链接', () => {
  assert.throws(() => resolveChannel({ platform: 'github', id: 'https://github.com/abc' }), /只填账号/);
  assert.throws(() => resolveChannel({ label: '小红书', name: 'a', url: 'javascript:alert(1)' }), /https/);
  assert.throws(() => resolveChannel({ platform: 'tiktok', id: 'a' } as never), /不支持/);
});

test('首页现有配置都有效', () => channels.forEach(resolveChannel));
