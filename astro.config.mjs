import { defineConfig } from 'astro/config';
import subsetFonts from './integrations/subset-fonts.mjs';

export default defineConfig({
  site: 'https://chernolll.github.io',
  integrations: [subsetFonts()],
});
