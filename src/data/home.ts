// 首页除笔记以外的内容都在这里改，笔记、错题和同桌放在 src/content/。
// 值为 null 的地方是还没写的，页面上会显示成空格；填上以后，空格和旁边的红笔提醒会自动消失。

import type { Segment } from '../lib/manuscript';

export type Blank = string | null;

export const site = {
  name: 'chernolll',
  description: 'chernolll 的个人网站：项目、笔记、经历和生活。',
};

/** untilFirstNote：写出第一篇笔记后，这处批注自动消失 */
type EssaySegment = Segment & { untilFirstNote?: boolean };

export const essay: { title: string; grade: string; paragraphs: EssaySegment[][] } = {
  title: '自我介绍',
  grade: '良',
  paragraphs: [
    [
      { text: '大家好，我是' },
      { text: 'chernolll', mark: 'circle', note: '三个l，没写错' },
      { text: '，一名开发者。平时写代码，' },
      { text: '也写点笔记', mark: 'wave', note: '笔记在哪？', untilFirstNote: true },
      { text: '。' },
    ],
    [
      { text: '这个网站主要' },
      { text: '给朋友和我自己看', mark: 'dots', note: '好' },
      { text: '，所以' },
      { text: '不着急，慢慢写', mark: 'wave', note: '这是借口' },
      { text: '。' },
    ],
  ],
};

/** url 是项目地址，填了以后点项目名就会跳过去 */
export const projects: { name: Blank; summary: Blank; year: Blank; url?: string }[] = [
  { name: 'chernolll.github.io', summary: '你正在看的这个网站，用 Astro 做的。', year: '2026', url: 'https://github.com/chernolll/chernolll.github.io' },
  { name: null, summary: null, year: null },
  { name: null, summary: null, year: null },
];

export const experience: { period: Blank; place: Blank; role: Blank }[] = [
  { period: null, place: null, role: null },
  { period: null, place: null, role: null },
];

export const life: { before: string; value: Blank; after: string }[] = [
  { before: '最近在看', value: null, after: '，' },
  { before: '在听', value: null, after: '，' },
  { before: '在玩', value: null, after: '。' },
];

export const contacts: { label: string; value: Blank; url?: string }[] = [
  { label: 'GitHub', value: 'chernolll', url: 'https://github.com/chernolll' },
  { label: '邮箱', value: null },
];

/** 每一栏还有空没填时，红笔写的提醒；scratch 和 seat 一直都在 */
export const reminders = {
  projects: '再写两个',
  notes: '第一篇写什么？',
  mistakes: '不可能没错过',
  experience: '从最近的写起',
  life: '填空题，别跳过',
  scratch: '上课别画画',
  seat: '这里有人吗？',
  contacts: '想公开再写',
};
