import type { BP_RowData, BP_TableInstance } from '../../types.ts';
import { TABLE_QUADRANT_STACK, TABLE_ROW_REORDER_HANDLE } from '../common/classes.ts';
import { scrollVerticallyBy } from '../common/vertical-scrolling.ts';

const STACK_SELECTOR = `.${TABLE_QUADRANT_STACK}`;

/** Maps a rendered row to its index in `data`, including on filtered or paginated views. */
export function getRowDataIndex<TData extends BP_RowData>(
  table: BP_TableInstance<TData>,
  rowIndex: number,
): number | undefined {
  const row = table.getRowModel().rows[rowIndex];
  if (row == null || row.depth !== 0) {
    return undefined;
  }
  const coreRow = table.getCoreRowModel().rows[row.index];
  return coreRow?.id === row.id && table.options.data[row.index] === row.original ? row.index : undefined;
}

export function moveRow<TData>(rows: readonly TData[], from: number, to: number): TData[] {
  const nextData = rows.slice();
  const [row] = nextData.splice(from, 1);
  nextData.splice(to, 0, row);
  return nextData;
}

/** Project onto the row header, whose DOM position accounts for freezing, resizing, and scrolling. */
export function getRowDropTarget(grid: HTMLElement, x: number, y: number): number | undefined {
  const document = grid.ownerDocument;
  if (document.elementFromPoint(x, y)?.closest(STACK_SELECTOR) !== grid) {
    return undefined;
  }
  const rowHeader = document.elementFromPoint(grid.getBoundingClientRect().left + 1, y)
    ?.closest<HTMLElement>('[data-row-reorder-index]');

  return rowHeader?.closest(STACK_SELECTOR) === grid
    ? Number(rowHeader.dataset.rowReorderIndex)
    : undefined;
}

export function getRowReorderHandle(grid: HTMLElement, rowIndex: number) {
  const handles = grid.querySelectorAll<HTMLButtonElement>(
    `[data-row-reorder-index="${rowIndex}"] .${TABLE_ROW_REORDER_HANDLE}`,
  );
  return Array.from(handles).find((handle) => handle.closest(STACK_SELECTOR) === grid);
}

/** Scroll through the center rows when the pointer approaches either edge of the viewport. */
export function scrollWhileReordering(
  viewport: HTMLElement,
  scrollParent: HTMLElement | null,
  frozenArea: HTMLElement,
  x: number,
  y: number,
) {
  const bounds = viewport.getBoundingClientRect();
  if (x < bounds.left || x >= bounds.left + viewport.clientWidth) {
    return;
  }
  const { top, bottom } = getScrollableRowBounds(viewport, scrollParent, frozenArea, bounds.top);
  if (y < top || y >= bottom) {
    return;
  }
  const edgeSize = Math.min(32, (bottom - top) / 3);
  if (y < top + edgeSize) {
    scrollVerticallyBy(scrollParent, -16 * (1 - (y - top) / edgeSize));
  } else if (y > bottom - edgeSize) {
    scrollVerticallyBy(scrollParent, 16 * (1 - (bottom - y) / edgeSize));
  }
}

export function scrollRowIntoReorderViewport(
  viewport: HTMLElement,
  scrollParent: HTMLElement | null,
  frozenArea: HTMLElement,
  rowTop: number,
  rowHeight: number,
) {
  const viewportTop = viewport.getBoundingClientRect().top;
  const { top, bottom } = getScrollableRowBounds(viewport, scrollParent, frozenArea, viewportTop);
  const rowViewportTop = viewportTop + rowTop - viewport.scrollTop;
  const rowViewportBottom = rowViewportTop + rowHeight;
  if (rowViewportTop < top) {
    scrollVerticallyBy(scrollParent, rowViewportTop - top);
  } else if (rowViewportBottom > bottom) {
    scrollVerticallyBy(scrollParent, rowViewportBottom - bottom);
  }
}

function getScrollableRowBounds(
  viewport: HTMLElement,
  scrollParent: HTMLElement | null,
  frozenArea: HTMLElement,
  viewportTop: number,
) {
  const scrollBounds = scrollParent?.getBoundingClientRect();
  return {
    top: Math.max(0, scrollBounds?.top ?? 0, frozenArea.getBoundingClientRect().bottom),
    bottom: Math.min(
      viewport.ownerDocument.defaultView?.innerHeight ?? Infinity,
      scrollBounds?.bottom ?? Infinity,
      viewportTop + viewport.clientHeight,
    ),
  };
}
