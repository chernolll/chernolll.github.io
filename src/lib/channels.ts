// 频道配置：写平台名和账号，自动得到名称和网址。不依赖 Astro，方便测试。
// 要支持新平台，在这里加一行。
const PLATFORMS = {
  github: ['GitHub', (id: string) => `https://github.com/${id}`],
  youtube: ['YouTube', (id: string) => `https://www.youtube.com/@${id}`],
  facebook: ['Facebook', (id: string) => `https://www.facebook.com/${id}`],
  x: ['X', (id: string) => `https://x.com/${id}`],
  instagram: ['Instagram', (id: string) => `https://www.instagram.com/${id}/`],
  telegram: ['Telegram', (id: string) => `https://t.me/${id}`],
  linkedin: ['LinkedIn', (id: string) => `https://www.linkedin.com/in/${id}/`],
  bilibili: ['哔哩哔哩', (id: string) => `https://space.bilibili.com/${id}`],
  zhihu: ['知乎', (id: string) => `https://www.zhihu.com/people/${id}`],
  weibo: ['微博', (id: string) => `https://weibo.com/u/${id}`],
  juejin: ['掘金', (id: string) => `https://juejin.cn/user/${id}`],
  email: ['邮箱', (id: string) => `mailto:${id}`],
} as const satisfies Record<string, readonly [string, (id: string) => string]>;

export type Channel =
  /** 已支持的平台。id 是账号，null 表示还没填；name 是显示的文字，不写就显示账号 */
  | { platform: keyof typeof PLATFORMS; id: string | null; name?: string }
  /** 其他平台自己写名称和网址；没有网址的（例如微信号）只显示文字 */
  | { label: string; name: string; url?: string };

export interface ResolvedChannel { label: string; name: string | null; url?: string }

export function resolveChannel(channel: Channel): ResolvedChannel {
  if (!('platform' in channel)) {
    if (channel.url && !/^https?:\/\/\S+$/.test(channel.url)) throw new Error(`${channel.label} 的网址要以 https:// 开头：${channel.url}`);
    return channel;
  }
  const platform = PLATFORMS[channel.platform];
  if (!platform) throw new Error(`还不支持平台“${channel.platform}”，可以改用 label、name、url 的写法`);
  const [label, toUrl] = platform;
  const id = channel.id?.trim().replace(/^@/, '');
  if (!id) return { label, name: null };
  // 整段网址也贴进来的话，拼出来会是坏链接，直接报错
  if (/[/\s?#]/.test(id)) throw new Error(`${label} 只填账号，不要填网址：${id}`);
  return { label, name: channel.name ?? channel.id!.trim(), url: toUrl(channel.platform === 'email' ? id : encodeURIComponent(id)) };
}
