// 中文字体原文件有好几 MB。启动或构建时扫一遍 src/ 里用到的字，只打包这些字。
// 开发时如果新写的字显示成了系统字体，重启一次 npm run dev 即可。
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import subsetFont from 'subset-font';

const require = createRequire(import.meta.url);
const ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');
const COMMON = '，。！？、；：“”‘’（）《》【】…—·';
const TEXT_FILE = /\.(astro|md|mdx|ts|js|json|yaml)$/;

/** hand 只用在红笔上，文字只来自首页和 404，不用跟着文章变大 */
const FONTS = [
  { out: 'kai-cjk', pkg: '@fontsource/lxgw-wenkai/files/lxgw-wenkai-extra-400-normal.woff2', from: /./ },
  { out: 'kai-latin', pkg: '@fontsource/lxgw-wenkai/files/lxgw-wenkai-latin-400-normal.woff2', latin: true },
  { out: 'hand-cjk', pkg: '@fontsource/zhi-mang-xing/files/zhi-mang-xing-chinese-simplified-400-normal.woff2', from: /data\/home\.ts$|pages\/(index|404)\.astro$/ },
  { out: 'hand-latin', pkg: '@fontsource/zhi-mang-xing/files/zhi-mang-xing-latin-400-normal.woff2', latin: true },
];

async function readTexts(dir) {
  const names = (await readdir(dir, { recursive: true })).filter((n) => TEXT_FILE.test(n));
  return Promise.all(
    names.map(async (n) => ({ name: n.replaceAll('\\', '/'), text: await readFile(join(fileURLToPath(dir), n), 'utf8') })),
  );
}

export default function subsetFonts() {
  return {
    name: 'subset-fonts',
    hooks: {
      'astro:config:setup': async ({ config, logger }) => {
        const src = new URL(config.srcDir);
        const outDir = new URL('generated/fonts/', src);
        await mkdir(outDir, { recursive: true });

        // 测试会用 NOTES_DIR 换一批文章，也要扫进来
        const dirs = [src, ...(process.env.NOTES_DIR ? [pathToFileURL(resolve(process.env.NOTES_DIR) + '/')] : [])];
        const files = (await Promise.all(dirs.map(readTexts))).flat();
        const sizes = await Promise.all(
          FONTS.map(async ({ out, pkg, from, latin }) => {
            const text = latin
              ? ASCII
              : COMMON + files.filter((f) => from.test(f.name)).map((f) => f.text.replace(/[\x00-\x7f]/g, '')).join('');
            const font = await subsetFont(await readFile(require.resolve(pkg)), text, { targetFormat: 'woff2' });
            await writeFile(new URL(`${out}.woff2`, outDir), font);
            return `${out} ${Math.round(font.length / 1024)}KB`;
          }),
        );
        logger.info(sizes.join('，'));
      },
    },
  };
}
