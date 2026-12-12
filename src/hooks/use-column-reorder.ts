import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MutableRefObject, PointerEvent as ReactPointerEvent } from 'react';
import type { Column } from '@tanstack/react-table';
import type {
  BP_RowData,
  BP_TableFeatures,
  BP_TableInstance,
} from '../types.ts';
import {
  getColumnRegionAtX,
  getDisplayOrderedColumns,
  getRegionColumns,
} from '../components/common/pinning.ts';

/**
 * Converts an absolute "guide" index (the boundary at which the preview guide
 * is shown) to the index the reordered column should occupy in the new order.
 * Mirrors Blueprint's `Utils.guideIndexToReorderedIndex` for a single column.
 *
 * Example: dragging column 0 past column 3 shows the guide at index 4; the
 * column should land at index 3.
 */
function guideIndexToReorderedIndex(oldIndex: number, guideIndex: number): number {
  if (guideIndex < oldIndex) {
    return guideIndex;
  } else if (oldIndex <= guideIndex && guideIndex < oldIndex + 1) {
    return oldIndex;
  } else {
    return Math.max(0, guideIndex - 1);
  }
}

export type ColumnReorderStartHandler = <TData extends BP_RowData>(
  column: Column<BP_TableFeatures, TData>,
  event: ReactPointerEvent<Element>,
) => void;

export type ColumnReorderContextValue = {
  enableColumnReordering: boolean;
  reorderingColumnId: string | null;
  startReorder: ColumnReorderStartHandler;
};

export function useColumnReorder<TData extends BP_RowData>(
  table: BP_TableInstance<TData>,
  enableColumnReordering: boolean,
  /** Ref to the main quadrant's scroll container (source of scroll offsets). */
  scrollContainerRef: MutableRefObject<HTMLDivElement | null>,
  /** Width of the frozen row-header column. */
  rowHeaderWidth: number,
) {
  const [reorderingColumnId, setReorderingColumnId] = useState<string | null>(null);
  const [guideIndex, setGuideIndex] = useState<number | null>(null);

  const draggedColumnIdRef = useRef<string | null>(null);

  const getGuideIndex = useCallback(
    (clientX: number): number => {
      const viewport = scrollContainerRef.current;
      if (viewport == null) {
        return 0;
      }
      const { clientWidth, scrollLeft } = viewport;
      const { region, offset } = getColumnRegionAtX(
        table,
        { clientWidth, scrollLeft, rowHeaderWidth },
        clientX - viewport.getBoundingClientRect().left,
      );
      let guide = region === 'start' ? 0 : table.getStartVisibleLeafColumns().length;
      if (region === 'end') {
        guide += table.getCenterVisibleLeafColumns().length;
      }
      for (const column of getRegionColumns(table, region)) {
        if (offset <= column.getStart(region) + column.getSize() / 2) break;
        guide++;
      }
      return guide;
    },
    [rowHeaderWidth, scrollContainerRef, table],
  );

  const endReorder = useCallback(
    (clientX: number) => {
      const draggedColumnId = draggedColumnIdRef.current;
      draggedColumnIdRef.current = null;
      setReorderingColumnId(null);
      setGuideIndex(null);
      if (draggedColumnId == null) {
        return;
      }
      const nextOrder = getDisplayOrderedColumns(table).map(column => column.id);
      const oldIndex = nextOrder.indexOf(draggedColumnId);
      if (oldIndex < 0) {
        return;
      }
      const reorderedIndex = guideIndexToReorderedIndex(oldIndex, getGuideIndex(clientX));
      nextOrder.splice(oldIndex, 1);
      nextOrder.splice(reorderedIndex, 0, draggedColumnId);
      table.setColumnOrder(nextOrder);
    },
    [getGuideIndex, table],
  );

  const handlePointerMove = useCallback(
    (event: PointerEvent) => {
      if (draggedColumnIdRef.current == null) {
        return;
      }
      setGuideIndex(getGuideIndex(event.clientX));
    },
    [getGuideIndex],
  );

  const handlePointerUp = useCallback(
    (event: PointerEvent) => {
      endReorder(event.clientX);
    },
    [endReorder],
  );

  const startReorder = useCallback<ColumnReorderStartHandler>(
    (column, event) => {
      if (!enableColumnReordering) {
        return;
      }
      event.preventDefault();
      draggedColumnIdRef.current = column.id;
      setReorderingColumnId(column.id);
      setGuideIndex(getGuideIndex(event.clientX));
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
      window.addEventListener('pointercancel', handlePointerUp);
    },
    [enableColumnReordering, getGuideIndex, handlePointerMove, handlePointerUp],
  );

  useEffect(() => {
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [handlePointerMove, handlePointerUp]);

  const contextValue = useMemo<ColumnReorderContextValue>(
    () => ({ enableColumnReordering, reorderingColumnId, startReorder }),
    [enableColumnReordering, reorderingColumnId, startReorder],
  );

  return { contextValue, guideIndex, reorderingColumnId };
}
