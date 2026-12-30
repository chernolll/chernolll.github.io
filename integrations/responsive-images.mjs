// 文章里的图片生成几种宽度，手机只下载小的。正文最宽 43rem（688px），所以最大只需要两倍，给高分屏用。
const WIDTHS = [480, 800, 1120, 1376];
const SIZES = '(min-width: 45rem) 43rem, calc(100vw - 2rem)';

export const responsiveImages = {
  name: 'responsive-images',
  element: {
    filter: ['img'],
    visit(node, ctx) {
      // 外链图片和 public/ 里的图片 Astro 不处理，保持原样
      if (/^([a-z]+:|\/)/i.test(node.properties?.src ?? '')) return;
      ctx.setProperty(node, 'widths', WIDTHS);
      ctx.setProperty(node, 'sizes', SIZES);
    },
  },
};
