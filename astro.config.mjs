import { satteri } from '@astrojs/markdown-satteri';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import { externalLinks } from './integrations/external-links.mjs';
import { responsiveImages } from './integrations/responsive-images.mjs';
import { scrollableTables } from './integrations/scrollable-tables.mjs';
import subsetFonts from './integrations/subset-fonts.mjs';

export default defineConfig({
  site: 'https://chernolll.github.io',
  trailingSlash: 'always',
  integrations: [subsetFonts(), sitemap()],
  markdown: {
    processor: satteri({ hastPlugins: [externalLinks, responsiveImages, scrollableTables] }),
    shikiConfig: { theme: 'github-light-high-contrast' },
  },
  // 测试构建用单独的缓存，不和正式内容混在一起
  ...(process.env.NOTES_DIR && { cacheDir: './.astro-test' }),
});
