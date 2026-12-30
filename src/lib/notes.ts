// 笔记的筛选、排序和分组。不依赖 Astro，方便测试。
export interface NoteLike {
  id: string;
  data: { title: string; date: Date; summary?: string; tags: string[]; draft: boolean };
}

/** 去掉草稿（本地预览时保留），新的在上；同一天的按文件名排，保证每次构建顺序一致 */
export function visibleNotes<T extends NoteLike>(notes: T[], showDrafts: boolean): T[] {
  return newestFirst(notes.filter((n) => showDrafts || !n.data.draft));
}

export const newestFirst = <T extends { id: string; data: { date: Date } }>(items: T[]): T[] =>
  items.toSorted((a, b) => b.data.date.getTime() - a.data.date.getTime() || (a.id < b.id ? -1 : 1));

// 日期一律按 UTC，避免不同时区的机器构建出不同结果
export const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/** 笔记和错题共用；要求传入的已经排好序 */
export function groupByYear<T extends { data: { date: Date } }>(items: T[]): { year: string; items: T[] }[] {
  const groups: { year: string; items: T[] }[] = [];
  for (const item of items) {
    const year = isoDate(item.data.date).slice(0, 4);
    if (groups.at(-1)?.year !== year) groups.push({ year, items: [] });
    groups.at(-1)!.items.push(item);
  }
  return groups;
}

export const allTags = (notes: NoteLike[]) => [...new Set(notes.flatMap((n) => n.data.tags))].sort();

export const noteUrl = (id: string) => `/notes/${id.split('/').map(encodeURIComponent).join('/')}/`;
export const tagUrl = (tag: string) => `/notes/tags/${encodeURIComponent(tag)}/`;
