import type { Column } from '@tanstack/react-table';
import type {
  BP_ColumnPinningState,
  BP_RowData,
  BP_TableFeatures,
  BP_TableInstance,
} from '../../types.ts';

/** The left and right regions stay fixed while the center scrolls. */
export type ColumnRegion = 'start' | 'center' | 'end';

/** A vertical region of rows: frozen ("top") or scrollable ("center"). */
export type RowRegion = 'top' | 'center';

export type FrozenColumnCounts = {
  numFrozenColumns?: number;
  numFrozenRightColumns?: number;
};

/** Counts follow visible leaf order. A side without a count keeps its TanStack pins. */
export function getFrozenColumnPinning(
  columns: readonly { id: string }[],
  { numFrozenColumns, numFrozenRightColumns }: FrozenColumnCounts,
  current: BP_ColumnPinningState,
): BP_ColumnPinningState {
  const start = numFrozenColumns == null
    ? current.start
    : columns.slice(0, Math.max(0, numFrozenColumns)).map(column => column.id);
  const rightCount = Math.trunc(numFrozenRightColumns ?? 0);
  const end = numFrozenRightColumns == null
    ? current.end
    : columns.slice(rightCount > 0 ? -rightCount : columns.length).map(column => column.id);
  if (start.length === 0 || end.length === 0) {
    return { start, end };
  }
  // Preserve the established left region when the two ranges overlap.
  const leftIds = new Set(start);
  return { start, end: end.filter(id => !leftIds.has(id)) };
}

/** Number of rows frozen to the "top" region. */
export function getFrozenRowCount<TData extends BP_RowData>(
  table: BP_TableInstance<TData>,
): number {
  return table.getTopRows().length;
}

/** Ordered visible leaf columns of a pinning region. */
export function getRegionColumns<TData extends BP_RowData>(
  table: BP_TableInstance<TData>,
  region: ColumnRegion,
): Array<Column<BP_TableFeatures, TData, unknown>> {
  return table.getPinnedVisibleLeafColumns(region);
}

/** TanStack selection bounds and column drop targets use this display order. */
export function getDisplayOrderedColumns<TData extends BP_RowData>(table: BP_TableInstance<TData>) {
  const start = table.getStartVisibleLeafColumns();
  const end = table.getEndVisibleLeafColumns();
  if (start.length === 0 && end.length === 0) {
    return table.getVisibleLeafColumns();
  }
  return [...start, ...table.getCenterVisibleLeafColumns(), ...end];
}

/** Total pixel width of a pinning region. */
export function getRegionWidth<TData extends BP_RowData>(
  table: BP_TableInstance<TData>,
  region: ColumnRegion,
): number {
  if (region === 'start') return table.getStartTotalSize();
  if (region === 'end') return table.getEndTotalSize();
  return table.getCenterTotalSize();
}

export type ColumnViewport = {
  rowHeaderWidth: number;
  clientWidth: number;
  scrollLeft: number;
};

/** Translate a viewport coordinate into the local coordinates of its column region. */
export function getColumnRegionAtX<TData extends BP_RowData>(
  table: BP_TableInstance<TData>,
  { rowHeaderWidth, clientWidth, scrollLeft }: ColumnViewport,
  x: number,
): { region: ColumnRegion; offset: number } {
  const centerLeft = rowHeaderWidth + table.getStartTotalSize();
  if (x < centerLeft) {
    return { region: 'start', offset: x - rowHeaderWidth };
  }
  const endWidth = table.getEndTotalSize();
  const endLeft = clientWidth - endWidth;
  if (endWidth > 0 && x >= endLeft) {
    return { region: 'end', offset: x - endLeft };
  }
  return { region: 'center', offset: x - centerLeft + scrollLeft };
}

/** Position a column's leading edge in the viewport, including the row headers. */
export function getColumnDisplayOffset<TData extends BP_RowData>(
  table: BP_TableInstance<TData>,
  column: Column<BP_TableFeatures, TData, unknown>,
  { rowHeaderWidth, clientWidth, scrollLeft }: ColumnViewport,
): number {
  const side = column.getIsPinned();
  if (side === 'start') {
    return rowHeaderWidth + column.getStart('start');
  }
  if (side === 'end') {
    return clientWidth - table.getEndTotalSize() + column.getStart('end');
  }
  return rowHeaderWidth + table.getStartTotalSize() + column.getStart('center') - scrollLeft;
}

/** Pixel height of the frozen ("top") rows. */
export function getFrozenRowsHeight<TData extends BP_RowData>(
  table: BP_TableInstance<TData>,
  getRowTop: (index: number) => number,
): number {
  return getRowTop(getFrozenRowCount(table));
}

/**
 * Natural (visible leaf) index of the column that occupies the given
 * region-local offset, or `undefined` when the offset falls outside the
 * region. Used to map pointer positions back to column coordinates.
 */
export function getColumnIndexAtRegionOffset<TData extends BP_RowData>(
  table: BP_TableInstance<TData>,
  region: ColumnRegion,
  offset: number,
): number | undefined {
  if (offset < 0) {
    return undefined;
  }
  let low = 0;
  const columns = getRegionColumns(table, region);
  let high = columns.length - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    const column = columns[mid];
    const start = column.getStart(region);
    if (offset < start) {
      high = mid - 1;
      continue;
    }
    if (offset >= start + column.getSize()) {
      low = mid + 1;
      continue;
    }
    return column.getIndex();
  }
  return undefined;
}

/**
 * Absolute row index of the row that occupies the given region-local offset,
 * or `undefined` when the offset falls outside the region. Row offsets are
 * resolved through the (possibly variable) row heights, so this stays correct
 * while rows are being resized.
 */
export function getRowIndexAtRegionOffset<TData extends BP_RowData>(
  table: BP_TableInstance<TData>,
  region: RowRegion,
  offset: number,
  getRowTop: (index: number) => number,
  getRowHeight: (index: number) => number,
): number | undefined {
  const frozenRowCount = getFrozenRowCount(table);
  const rowCount = table.getRowModel().rows.length;
  const start = region === 'top' ? 0 : frozenRowCount;
  const end = region === 'top' ? frozenRowCount : rowCount;
  if (offset < 0 || start >= end) {
    return undefined;
  }
  // Rows in a region are laid out back to back, so region-local offsets are
  // shared across all rows of a region; the region's first row anchors them.
  const regionTop = getRowTop(start);
  let low = start;
  let high = end - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    const top = getRowTop(mid) - regionTop;
    if (offset < top) {
      high = mid - 1;
      continue;
    }
    if (offset >= top + getRowHeight(mid)) {
      low = mid + 1;
      continue;
    }
    return mid;
  }
  return undefined;
}
