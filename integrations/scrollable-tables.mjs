// 宽表格在小屏上要横向滚动。外面包一层可以聚焦的容器，键盘用户才滚得动，表格本身的语义也不受影响。
export const scrollableTables = {
  name: 'scrollable-tables',
  element: {
    filter: ['table'],
    visit(node, ctx) {
      ctx.wrapNode(node, {
        type: 'element',
        tagName: 'div',
        properties: { className: ['table-scroll'], tabIndex: 0, role: 'group', ariaLabel: '表格，可左右滚动' },
        children: [],
      });
    },
  },
};
