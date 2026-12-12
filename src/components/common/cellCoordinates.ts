import type { MutableRefObject } from 'react';
import type {
  BP_RowData,
  BP_TableInstance,
} from '../../types.ts';
import {
  getColumnIndexAtRegionOffset,
  getColumnRegionAtX,
  getFrozenRowsHeight,
  getRowIndexAtRegionOffset,
} from './pinning.ts';
import type { CellCoordinates } from './region.ts';
import { getStickyHeaderRect } from './vertical-scrolling.ts';

export type CellLookupOptions<TData extends BP_RowData> = {
  table: BP_TableInstance<TData>;
  /** The main (interactive) quadrant's scroll container. */
  scrollContainerRef: MutableRefObject<HTMLDivElement | null>;
  /** Width of the frozen row-header column. */
  rowHeaderWidth: number;
  /** Effective height of the column-header area. */
  columnHeaderHeight: number;
  /** Resolved absolute top offset of the row at the given index. */
  getRowTop: (index: number) => number;
  /** Resolved height of the row at the given index. */
  getRowHeight: (index: number) => number;
};

/**
 * Maps a client point (e.g. a pointer event's viewport coordinates) to a cell
 * coordinate, or `undefined` when the point falls outside the grid.
 *
 * The main scroll container spans the whole table, so the point can be mapped
 * to viewport-relative offsets within the columns area (right of the
 * row-header column) and the rows area (below the column headers).
 */
export function getCellFromClientPoint<TData extends BP_RowData>(
  {
    table,
    scrollContainerRef,
    rowHeaderWidth,
    columnHeaderHeight,
    getRowTop,
    getRowHeight,
  }: CellLookupOptions<TData>,
  clientX: number,
  clientY: number,
): CellCoordinates | undefined {
  const element = scrollContainerRef.current;
  if (element == null) {
    return undefined;
  }
  const rect = element.getBoundingClientRect();
  const { clientWidth, scrollLeft } = element;
  const { region, offset } = getColumnRegionAtX(
    table,
    { clientWidth, scrollLeft, rowHeaderWidth },
    clientX - rect.left,
  );
  const col = getColumnIndexAtRegionOffset(table, region, offset);
  const frozenRowsHeight = getFrozenRowsHeight(table, getRowTop);
  const headerTop = frozenRowsHeight > 0 ? getStickyHeaderRect(element)?.top : undefined;
  const frozenRowY = clientY - (headerTop ?? rect.top) - columnHeaderHeight;
  const centerRowY = clientY - rect.top - columnHeaderHeight - frozenRowsHeight + element.scrollTop;

  const row =
    frozenRowY >= 0 && frozenRowY < frozenRowsHeight
      ? getRowIndexAtRegionOffset(table, 'top', frozenRowY, getRowTop, getRowHeight)
      : getRowIndexAtRegionOffset(table, 'center', centerRowY, getRowTop, getRowHeight);

  if (col == null || row == null) {
    return undefined;
  }
  return { col, row };
}
