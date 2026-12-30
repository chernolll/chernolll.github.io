import assert from 'node:assert/strict';
import { test } from 'node:test';
import { seatDesks } from '../../src/lib/friends.ts';
import { deserialize, serialize, visible, type Op } from '../../src/lib/scratch.ts';

test('座位：我坐第一个，至少三张桌子，总有空位', () => {
  assert.deepEqual(seatDesks('我', []), [['我', null], [null, null], [null, null]]);
  for (let n = 0; n < 12; n++) {
    const flat = seatDesks('我', Array.from({ length: n }, (_, i) => `友${i}`)).flat();
    assert.equal(flat.filter(Boolean).length, n + 1);
    assert.ok(flat.includes(null));
  }
});

const stroke = (tool: 'ink' | 'eraser') => ({ tool, points: [0.123456, 0.2, 0.3, 0.4] });

test('草稿纸：擦掉全部之后只剩后来画的，撤销能找回', () => {
  const ops: Op[] = [stroke('ink'), 'clear', stroke('eraser')];
  assert.deepEqual(visible(ops), [stroke('eraser')]);
  assert.deepEqual(visible(ops.slice(0, 1)), [stroke('ink')]);
  assert.deepEqual(visible([stroke('ink'), 'clear']), []);
});

test('草稿纸：存取一致，损坏的数据被丢掉', () => {
  assert.deepEqual(deserialize(serialize([stroke('ink')])), [{ tool: 'ink', points: [0.1235, 0.2, 0.3, 0.4] }]);
  for (const bad of [null, '', '{', '{}', '[1]', '[["pen",[1,2]]]', '[["ink",[1]]]', '[["ink",["a",2]]]']) assert.deepEqual(deserialize(bad), []);
});
