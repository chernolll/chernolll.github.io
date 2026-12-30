import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { after, test } from 'node:test';
import sharp from 'sharp';
import { inspect, MAX_EDGE, repair } from '../../scripts/check-images.mjs';

const LOCATION = { IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '0/1 0/1 0/1', GPSLongitudeRef: 'E', GPSLongitude: '0/1 0/1 0/1' } };
const photo = (width, height, exif) => {
  const image = sharp({ create: { width, height, channels: 3, background: '#6fae87' } }).jpeg();
  return (exif ? image.withExif(exif) : image).toBuffer();
};
const temp = mkdtempSync(join(tmpdir(), 'images-'));
after(() => rmSync(temp, { recursive: true }));

test('干净的小图没有问题，只有相机型号也不算', async () => {
  assert.deepEqual(await inspect('a.jpg', await photo(800, 600)), []);
  assert.deepEqual(await inspect('a.jpg', await photo(800, 600, { IFD0: { Model: 'Camera' } })), []);
});

test('查出拍摄位置、尺寸过大、格式不支持和损坏的文件', async () => {
  assert.deepEqual(await inspect('a.jpg', await photo(800, 600, LOCATION)), ['带有拍摄位置']);
  assert.match((await inspect('a.jpg', await photo(3000, 100)))[0], /3000/);
  assert.match((await inspect('IMG_1.HEIC', Buffer.alloc(0)))[0], /JPG/);
  assert.match((await inspect('a.png', Buffer.from('不是图片')))[0], /打不开/);
  assert.match((await inspect('a.gif', Buffer.alloc(3 * 1024 * 1024)))[0], /3\.0 MB/);
});

test('修复后去掉附带信息、缩小，并按拍摄方向摆正', async () => {
  const data = await sharp(await photo(3000, 1500, LOCATION)).keepExif().withMetadata({ orientation: 6 }).toBuffer();
  const fixed = await repair('a.jpg', data);
  const meta = await sharp(fixed).metadata();
  assert.deepEqual([meta.width, meta.height, meta.exif, meta.format], [MAX_EDGE / 2, MAX_EDGE, undefined, 'jpeg']);
  assert.deepEqual(await inspect('a.jpg', fixed), []);
  assert.equal(await repair('a.gif', data), null);
});

test('提交前检查：看的是暂存的内容，修好并重新暂存后放行', async () => {
  const git = (...args) => execFileSync('git', args, { cwd: temp });
  const check = (...args) => spawnSync(process.execPath, [resolve('scripts/check-images.mjs'), ...args], { cwd: temp, encoding: 'utf8' });
  const file = join(temp, 'src/content/notes/海 边.jpg');
  mkdirSync(join(temp, 'src/content/notes'), { recursive: true });
  git('init', '-q');
  assert.equal(check('--staged').status, 0);

  writeFileSync(file, await photo(800, 600, LOCATION));
  git('add', '.');
  const blocked = check('--staged');
  assert.equal(blocked.status, 1);
  assert.match(blocked.stderr, /海 边\.jpg：带有拍摄位置/);

  assert.equal(check('--fix').status, 0);
  assert.equal(check('--staged').status, 1, '还没重新 git add，暂存的仍是旧图');
  git('add', '.');
  assert.equal(check('--staged').status, 0);
  assert.equal((await sharp(readFileSync(file)).metadata()).exif, undefined);
});

test('新建笔记：生成草稿，拒绝不合适的名字和重名', () => {
  const run = (...args) => spawnSync(process.execPath, [resolve('scripts/new-note.mjs'), ...args], { cwd: temp, encoding: 'utf8' });
  assert.equal(run('hello-world', '标题: 带"引号"').status, 0);
  const text = readFileSync(join(temp, 'src/content/notes/hello-world/index.md'), 'utf8');
  assert.match(text, /^---\ntitle: "标题: 带\\"引号\\""\ndate: \d{4}-\d\d-\d\d\ntags: \[\]\ndraft: true\n---/);
  for (const bad of ['hello-world', 'Hello', '../x', '你好', '']) assert.equal(run(bad).status, 1, bad);
});
