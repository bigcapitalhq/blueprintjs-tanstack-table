import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getColumnDisplayOffset,
  getColumnIndexAtRegionOffset,
  getColumnRegionAtX,
  getFrozenColumnPinning,
} from '../src/components/common/pinning.ts';

const columns = ['id', 'name', 'age', 'total'].map(id => ({ id }));
const unpinned = { start: [], end: [] };

test('right freezing follows the order of visible columns', () => {
  const counts = { numFrozenRightColumns: 2 };
  const pinned = getFrozenColumnPinning(columns, counts, unpinned);
  assert.deepEqual(pinned, { start: [], end: ['age', 'total'] });
  const reordered = [columns[1], columns[3], columns[0]];
  assert.deepEqual(getFrozenColumnPinning(reordered, counts, pinned), {
    start: [], end: ['total', 'id'],
  });
});

test('left and right counts never freeze the same column', () => {
  const counts = { numFrozenColumns: 2, numFrozenRightColumns: 10 };
  assert.deepEqual(getFrozenColumnPinning(columns, counts, unpinned), {
    start: ['id', 'name'], end: ['age', 'total'],
  });
  assert.deepEqual(getFrozenColumnPinning([], counts, unpinned), unpinned);
});

test('a single column can be frozen on either side', () => {
  const only = columns.slice(0, 1);
  assert.deepEqual(getFrozenColumnPinning(only, { numFrozenColumns: 1 }, unpinned), {
    start: ['id'], end: [],
  });
  assert.deepEqual(getFrozenColumnPinning(only, { numFrozenRightColumns: 1 }, unpinned), {
    start: [], end: ['id'],
  });
});

test('omitting a count preserves manual pins while zero or negative counts release them', () => {
  const manual = { start: ['id'], end: ['age'] };
  assert.deepEqual(getFrozenColumnPinning(columns, { numFrozenColumns: 1 }, manual), manual);
  for (const numFrozenRightColumns of [0, -1]) {
    assert.deepEqual(getFrozenColumnPinning(columns, { numFrozenRightColumns }, manual), {
      start: ['id'], end: [],
    });
  }
});

test('only the center tracks horizontal scroll between the fixed edges', () => {
  const table = { getStartTotalSize: () => 100, getEndTotalSize: () => 150 };
  const viewport = { rowHeaderWidth: 30, clientWidth: 600, scrollLeft: 80 };
  const at = x => getColumnRegionAtX(table, viewport, x);
  assert.deepEqual(at(129), { region: 'start', offset: 99 });
  assert.deepEqual(at(130), { region: 'center', offset: 80 });
  assert.deepEqual(at(449), { region: 'center', offset: 399 });
  assert.deepEqual(at(450), { region: 'end', offset: 0 });
  assert.deepEqual(at(599), { region: 'end', offset: 149 });
});

test('right-hand guides and pointer hits agree for a manually pinned column', () => {
  const first = { getIndex: () => 3, getStart: () => 0, getSize: () => 100 };
  const last = {
    getIndex: () => 1,
    getIsPinned: () => 'end',
    getStart: region => region === 'end' ? 100 : 0,
    getSize: () => 50,
  };
  const table = {
    getStartTotalSize: () => 0,
    getEndTotalSize: () => 150,
    getPinnedVisibleLeafColumns: region => region === 'end' ? [first, last] : [],
  };
  const viewport = { rowHeaderWidth: 30, clientWidth: 600, scrollLeft: 80 };
  const left = getColumnDisplayOffset(table, last, viewport);
  assert.equal(left, 550);
  const { region, offset } = getColumnRegionAtX(table, viewport, left);
  assert.equal(getColumnIndexAtRegionOffset(table, region, offset - 1), 3);
  assert.equal(getColumnIndexAtRegionOffset(table, region, offset), 1);
  assert.equal(getColumnIndexAtRegionOffset(table, region, offset + 50), undefined);
});
