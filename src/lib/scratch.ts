// 草稿纸的数据：一笔一笔记下来，坐标是相对纸宽的比例，换窗口大小也不变形。
export const TOOLS = ['ink', 'red', 'eraser'] as const;
export type Tool = (typeof TOOLS)[number];
export interface Stroke { tool: Tool; points: number[] } // x、y 交替
/** 'clear' 也算一步，这样擦掉全部还能撤销 */
export type Op = Stroke | 'clear';

const MAX_STROKES = 400;

/** 现在纸上看得到的笔画 */
export const visible = (ops: Op[]): Stroke[] => ops.slice(ops.lastIndexOf('clear') + 1) as Stroke[];

export const serialize = (ops: Op[]): string =>
  JSON.stringify(visible(ops).slice(-MAX_STROKES).map((s) => [s.tool, s.points.map((n) => Math.round(n * 1e4) / 1e4)]));

/** 存储里的内容可能损坏或被改过，看不懂的一律丢掉 */
export function deserialize(text: string | null): Stroke[] {
  try {
    const data: unknown = JSON.parse(text ?? '[]');
    if (!Array.isArray(data)) return [];
    return data.flatMap((item) => {
      const [tool, points] = Array.isArray(item) ? item : [];
      const ok = TOOLS.includes(tool) && Array.isArray(points) && points.length >= 2 && points.length % 2 === 0 && points.every(Number.isFinite);
      return ok ? [{ tool, points }] : [];
    });
  } catch {
    return [];
  }
}
