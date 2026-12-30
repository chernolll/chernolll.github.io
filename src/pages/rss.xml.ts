import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { site } from '../data/home';
import { loadNotes } from '../lib/load-notes';
import { noteUrl } from '../lib/notes';

export async function GET(context: APIContext) {
  const notes = await loadNotes();
  return rss({
    title: site.name,
    description: site.description,
    site: context.site!,
    customData: '<language>zh-CN</language>',
    items: notes.map(({ id, data }) => ({
      title: data.title,
      pubDate: data.date,
      description: data.summary,
      categories: data.tags,
      link: noteUrl(id),
    })),
  });
}
