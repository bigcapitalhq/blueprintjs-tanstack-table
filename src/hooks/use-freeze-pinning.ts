import { useLayoutEffect, useRef } from 'react';
import { getFrozenColumnPinning, type FrozenColumnCounts } from '../components/common/pinning.ts';
import type {
  BP_RowData,
  BP_TableInstance,
} from '../types.ts';

export type FreezePinningOptions<TData extends BP_RowData> = FrozenColumnCounts & {
  table: BP_TableInstance<TData>;
  /**
   * Number of topmost rows that should be frozen. The pinned row ids are
   * derived from the table's current row model, so freezing follows sorting.
   */
  numFrozenRows: number;
};

/**
 * Keep TanStack's pinning state in sync with the requested frozen regions.
 */
export function useFreezePinning<TData extends BP_RowData>({
  table,
  numFrozenColumns,
  numFrozenRightColumns,
  numFrozenRows,
}: FreezePinningOptions<TData>) {
  const visibleLeafColumns = table.getVisibleLeafColumns();
  const rows = table.getRowModel().rows;
  const previousCounts = useRef<FrozenColumnCounts>({});

  // Layout effects run before the browser paints, so the frozen regions are
  // already pinned on the first painted frame.
  useLayoutEffect(() => {
    if (table.setColumnPinning == null) {
      return;
    }
    // Removing a count releases that side once, then returns control to TanStack.
    const previous = previousCounts.current;
    previousCounts.current = { numFrozenColumns, numFrozenRightColumns };
    const counts = {
      numFrozenColumns: resolveCount(numFrozenColumns, previous.numFrozenColumns),
      numFrozenRightColumns: resolveCount(numFrozenRightColumns, previous.numFrozenRightColumns),
    };
    if (counts.numFrozenColumns == null && counts.numFrozenRightColumns == null) {
      return;
    }
    const current = table.state.columnPinning;
    const next = getFrozenColumnPinning(visibleLeafColumns, counts, current);
    if (!areIdsEqual(current.start, next.start) || !areIdsEqual(current.end, next.end)) {
      table.setColumnPinning((pinning) =>
        pinning === current ? next : getFrozenColumnPinning(visibleLeafColumns, counts, pinning),
      );
    }
  }, [numFrozenColumns, numFrozenRightColumns, table, visibleLeafColumns]);

  useLayoutEffect(() => {
    if (table.setRowPinning == null) {
      return;
    }
    const topIds = rows.slice(0, Math.max(0, numFrozenRows)).map((row) => row.id);
    const currentTop = table.state.rowPinning?.top ?? [];
    if (!areIdsEqual(currentTop, topIds)) {
      table.setRowPinning((previous) => ({ ...previous, top: topIds }));
    }
  }, [numFrozenRows, rows, table]);
}

function resolveCount(count?: number, previous?: number) {
  return count ?? (previous == null ? undefined : 0);
}

function areIdsEqual(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((id, index) => id === b[index]);
}
