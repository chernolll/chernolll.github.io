// 作文稿纸排版：把文字放进格子，算出圈画和旁批的位置。不依赖 Astro，方便测试。
export type Mark = 'circle' | 'wave' | 'dots';
export interface Segment {
  text: string;
  mark?: Mark;
  /** 红笔写在旁边的话，尽量不超过 8 个字 */
  note?: string;
}
export interface Cell { ch: string; seg?: number }
export interface Run { row: number; start: number; end: number; mark: Mark; note?: string; order: number }

const PUNCT = /^[，。！？、；：》」』）”’]$/;

/** 西文两个字母占一格，西文单词之间空一格；汉字和西文之间的空格不占格 */
export function tokenize(text: string): string[] {
  return (text.trim().match(/(?<=[\x21-\x7e])\s+(?=[\x21-\x7e])|[\x21-\x7e]{1,2}|\S/gu) ?? []).map((t) => t.trim());
}

export function layout(title: string, paragraphs: Segment[][], cols: number): { rows: Cell[][]; runs: Run[] } {
  const rows: Cell[][] = [];
  const blanks = (n: number): Cell[] => Array.from({ length: n }, () => ({ ch: '' }));

  const writer = (indent: number, width: number, hanging: number) => {
    let row = blanks(indent);
    rows.push(row);
    return (cell: Cell) => {
      if (row.length >= width) {
        // 稿纸规矩：标点不顶格，和上一个字挤在同一格
        if (PUNCT.test(cell.ch)) {
          row[row.length - 1].ch += cell.ch;
          return;
        }
        if (cell.ch === '') return; // 单词间的空格不带到下一行开头
        row = blanks(hanging);
        rows.push(row);
      }
      row.push(cell);
    };
  };

  // 标题空四格；窄稿纸上短标题居中，长标题少空几格，换行后对齐
  const titleCells = tokenize(title);
  const room = cols - titleCells.length;
  const indent = cols >= 20 ? 4 : room >= 2 ? Math.floor(room / 2) : 1;
  const putTitle = writer(indent, room >= indent ? cols : cols - 1, indent);
  for (const ch of titleCells) putTitle({ ch });

  const segments: Segment[] = [];
  for (const paragraph of paragraphs) {
    const put = writer(2, cols, 0);
    for (const segment of paragraph) {
      const seg = segments.push(segment) - 1;
      for (const ch of tokenize(segment.text)) put({ ch, seg });
    }
  }

  const runs: Run[] = [];
  rows.forEach((row, r) =>
    row.forEach((cell, c) => {
      if (cell.seg === undefined) return;
      const { mark, note } = segments[cell.seg];
      if (!mark) return;
      const last = runs.at(-1);
      if (last && last.order === cell.seg && last.row === r) last.end = c + 1;
      else {
        if (last?.order === cell.seg) last.note = undefined; // 换行后，旁批跟着最后一截
        runs.push({ row: r, start: c, end: c + 1, mark, note, order: cell.seg });
      }
    }),
  );
  // 编号改成从 0 连续，用来排书写动画的先后
  const orders = [...new Set(runs.map((run) => run.order))];
  for (const run of runs) run.order = orders.indexOf(run.order);
  return { rows, runs };
}

/** 旁批放在哪：圈点占了字下面，评语写到最后一个圈后面；靠右写不下就右对齐 */
export function notePosition(run: Run, cols: number): { side: 'left' | 'right'; offset: number } {
  const at = run.mark === 'dots' ? run.end + 0.15 : run.start;
  const overflows = at + (run.note?.length ?? 0) * 0.7 > cols;
  return overflows ? { side: 'right', offset: cols - run.end } : { side: 'left', offset: at };
}
