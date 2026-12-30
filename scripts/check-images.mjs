// 检查要公开的图片：有没有拍摄位置、是不是太大、格式能不能用。
//   npm run images          检查 src/content 和 public
//   npm run images:fix      就地修好：去掉照片附带信息、缩小尺寸（会覆盖原文件）
//   --staged                只查这次要提交的图片，提交前自动运行
import { execFileSync } from 'node:child_process';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

export const MAX_EDGE = 2400;
export const MAX_BYTES = 2 * 1024 * 1024;
const ROOTS = ['src/content', 'public'];
const PHOTO = /\.(jpe?g|png|webp|avif)$/i;
const OTHER = /\.(gif|svg)$/i;
const UNSUPPORTED = /\.(heic|heif|tiff?|bmp|dng|cr2|nef|arw)$/i;
const isImage = (name) => PHOTO.test(name) || OTHER.test(name) || UNSUPPORTED.test(name);

/** EXIF 里有没有经纬度 */
function exifHasLocation(exif) {
  try {
    const t = exif.subarray(exif.toString('latin1', 0, 4) === 'Exif' ? 6 : 0);
    const le = t.toString('latin1', 0, 2) === 'II';
    const u16 = (o) => (le ? t.readUInt16LE(o) : t.readUInt16BE(o));
    const u32 = (o) => (le ? t.readUInt32LE(o) : t.readUInt32BE(o));
    const find = (ifd, tag) => {
      for (let i = 0; i < u16(ifd); i++) if (u16(ifd + 2 + i * 12) === tag) return ifd + 2 + i * 12;
    };
    const gps = find(u32(4), 0x8825);
    return gps !== undefined && find(u32(gps + 8), 2) !== undefined;
  } catch {
    return true; // 读不懂就当作有，宁可多提醒一次
  }
}

/** 返回问题列表，没有问题就是空的 */
export async function inspect(name, data) {
  if (UNSUPPORTED.test(name)) return ['浏览器不支持这种格式，请先导出成 JPG'];
  const problems = [];
  if (PHOTO.test(name)) {
    let meta;
    try {
      meta = await sharp(data).metadata();
    } catch {
      return ['文件打不开，可能已损坏，或扩展名和实际格式不符'];
    }
    if ((meta.exif && exifHasLocation(meta.exif)) || meta.xmp?.includes('GPSLatitude')) problems.push('带有拍摄位置');
    const edge = Math.max(meta.width, meta.height);
    if (edge > MAX_EDGE) problems.push(`长边 ${edge} 像素，超过 ${MAX_EDGE}`);
  }
  if (data.length > MAX_BYTES) problems.push(`${(data.length / 1024 / 1024).toFixed(1)} MB，超过 2 MB`);
  return problems;
}

/** 摆正方向、缩小、去掉全部附带信息；不能自动处理的返回 null */
export async function repair(name, data) {
  if (!PHOTO.test(name)) return null;
  const { format, pages = 1 } = await sharp(data).metadata();
  if (pages > 1) return null; // 动图缩放容易丢帧
  const image = sharp(data).rotate().resize({ width: MAX_EDGE, height: MAX_EDGE, fit: 'inside', withoutEnlargement: true });
  if (format === 'png') return image.png({ compressionLevel: 9 }).toBuffer();
  return image.toFormat(format === 'heif' ? 'avif' : format, { quality: 85 }).toBuffer();
}

async function listFiles() {
  const lists = await Promise.all(
    ROOTS.map(async (root) => {
      try {
        return (await readdir(root, { recursive: true })).map((n) => join(root, n));
      } catch {
        return [];
      }
    }),
  );
  return lists.flat().filter(isImage);
}

async function main(args) {
  const staged = args.includes('--staged');
  const git = (...a) => execFileSync('git', a, { maxBuffer: 1024 ** 3 });
  const files = staged
    ? git('diff', '--cached', '--name-only', '-z', '--diff-filter=ACMR').toString().split('\0').filter((n) => isImage(n) && ROOTS.some((r) => n.startsWith(`${r}/`)))
    : await listFiles();

  let bad = 0;
  for (const file of files) {
    let data = staged ? git('show', `:${file}`) : await readFile(file);
    let problems = await inspect(file, data);
    if (problems.length && args.includes('--fix')) {
      const fixed = await repair(file, data).catch(() => null);
      if (fixed) {
        await writeFile(file, fixed);
        console.log(`已修好 ${file}（${problems.join('；')}）：${Math.round(data.length / 1024)} KB → ${Math.round(fixed.length / 1024)} KB`);
        data = fixed;
        problems = await inspect(file, data);
      }
    }
    if (problems.length) {
      bad++;
      console.error(`✗ ${file}：${problems.join('；')}`);
    }
  }
  if (bad) {
    console.error(`\n${bad} 张图片需要处理。运行 npm run images:fix 自动修（会覆盖原文件，请先留好原图）${staged ? '，再重新 git add' : ''}。`);
    return 1;
  }
  if (!staged) console.log(`检查了 ${files.length} 张图片，没有问题。`);
  return 0;
}

if (process.argv[1] === import.meta.filename) process.exitCode = await main(process.argv.slice(2));
