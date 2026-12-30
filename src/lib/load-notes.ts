import { getCollection } from 'astro:content';
import { newestFirst, visibleNotes } from './notes';

/** 所有页面都从这里取笔记，草稿只会在本地预览里出现 */
export const loadNotes = async () => visibleNotes(await getCollection('notes'), import.meta.env.DEV);

export const loadMistakes = async () => newestFirst(await getCollection('mistakes'));
