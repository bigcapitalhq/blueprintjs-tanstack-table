import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import type { BP_RowData, BP_RowReorderOptions, BP_TableInstance } from '../types.ts';
import {
  getRowDataIndex,
  getRowDropTarget,
  getRowReorderHandle,
  moveRow,
  scrollRowIntoReorderViewport,
  scrollWhileReordering,
} from '../components/body/row-reorder.ts';
import type { RowReorderContextValue } from '../components/body/table-row-reorder-context.ts';
import { getFrozenRowCount } from '../components/common/pinning.ts';
import { getVerticalScrollParent } from '../components/common/vertical-scrolling.ts';
import type { RowResizingApi } from './use-row-resizing.ts';

const DRAG_THRESHOLD = 4;

type RowReorderOptions<TData extends BP_RowData> = {
  table: BP_TableInstance<TData>;
  onRowOrderChange: BP_RowReorderOptions<TData>['onRowOrderChange'];
  enabled: boolean;
  autoHeight: boolean;
  gridRef: RefObject<HTMLDivElement>;
  scrollContainerRef: RefObject<HTMLDivElement>;
  frozenAreaRef: RefObject<HTMLDivElement>;
  columnHeaderHeight: number;
  rowResizing: Pick<RowResizingApi, 'getRowTop' | 'getRowHeight'>;
};

type RowDrag<TData extends BP_RowData> = {
  pointerId: number;
  rowIndex: number;
  rows: ReturnType<BP_TableInstance<TData>['getRowModel']>['rows'];
  data: readonly TData[];
  x: number;
  y: number;
  startX: number;
  startY: number;
  moved: boolean;
};

export function useRowReorder<TData extends BP_RowData>({
  table,
  onRowOrderChange,
  enabled,
  autoHeight,
  gridRef,
  scrollContainerRef,
  frozenAreaRef,
  columnHeaderHeight,
  rowResizing,
}: RowReorderOptions<TData>) {
  const dragRef = useRef<RowDrag<TData> | null>(null);
  const pendingFocus = useRef<{ data: readonly TData[]; destination: number; row: TData; handle: HTMLButtonElement }>();
  const [isDragging, setIsDragging] = useState(false);
  const [targetRowIndex, setTargetRowIndex] = useState<number>();
  const canReorder = (rowIndex: number) => getRowDataIndex(table, rowIndex) !== undefined;

  const reset = useCallback(() => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (drag == null) {
      return;
    }
    const grid = gridRef.current;
    if (grid?.hasPointerCapture(drag.pointerId)) {
      grid.releasePointerCapture(drag.pointerId);
    }
    setIsDragging(false);
    setTargetRowIndex(undefined);
  }, [gridRef]);

  const start: RowReorderContextValue['start'] = (rowIndex, event) => {
    const grid = gridRef.current;
    if (!enabled || grid == null || dragRef.current != null || event.button !== 0 || !event.isPrimary) {
      return;
    }
    event.preventDefault();
    const { clientX, clientY, pointerId } = event;
    // Capture on the stack so the gesture survives a virtualized source row unmounting.
    grid.setPointerCapture(pointerId);
    dragRef.current = {
      pointerId,
      rowIndex,
      rows: table.getRowModel().rows,
      data: table.options.data,
      x: clientX,
      y: clientY,
      startX: clientX,
      startY: clientY,
      moved: false,
    };
    setIsDragging(true);
  };

  const commitMove = (fromRowIndex: number, toRowIndex: number, keyboardHandle?: HTMLButtonElement) => {
    const from = getRowDataIndex(table, fromRowIndex);
    const to = getRowDataIndex(table, toRowIndex);
    if (from !== undefined && to !== undefined && from !== to) {
      const data = table.options.data;
      if (keyboardHandle) {
        pendingFocus.current = { data, destination: to, row: data[from], handle: keyboardHandle };
      }
      onRowOrderChange?.(moveRow(data, from, to));
    }
  };

  const move: RowReorderContextValue['move'] = (rowIndex, direction, handle) => {
    if (!enabled || dragRef.current != null) {
      return;
    }
    const rowCount = table.getRowModel().rows.length;
    for (let target = rowIndex + direction; target >= 0 && target < rowCount; target += direction) {
      if (canReorder(target)) {
        commitMove(rowIndex, target, handle);
        return;
      }
    }
  };

  const cancelPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) {
      reset();
    }
  };

  useLayoutEffect(() => {
    const focus = pendingFocus.current;
    const data = table.options.data;
    const grid = gridRef.current;
    const viewport = scrollContainerRef.current;
    const frozenArea = frozenAreaRef.current;
    if (focus == null || grid == null || viewport == null || frozenArea == null || data === focus.data) {
      return;
    }
    const { activeElement, body } = grid.ownerDocument;
    const rowIndex = table.getRowModel().rows.findIndex((row) => row.depth === 0 && row.index === focus.destination);
    if (!enabled || data[focus.destination] !== focus.row || rowIndex === -1 ||
      (activeElement !== focus.handle && activeElement !== body)) {
      pendingFocus.current = undefined;
      return;
    }

    if (rowIndex >= getFrozenRowCount(table)) {
      scrollRowIntoReorderViewport(
        viewport,
        autoHeight ? getVerticalScrollParent(viewport) : viewport,
        frozenArea,
        columnHeaderHeight + rowResizing.getRowTop(rowIndex),
        rowResizing.getRowHeight(rowIndex),
      );
    }
    // With zero overscan, the grip may mount only after the scroll updates the virtual rows.
    const handle = getRowReorderHandle(grid, rowIndex);
    if (handle) {
      pendingFocus.current = undefined;
      handle.focus({ preventScroll: true });
    }
  });

  useEffect(() => {
    if (!enabled) {
      reset();
      return;
    }
    const grid = gridRef.current;
    const viewport = scrollContainerRef.current;
    const frozenArea = frozenAreaRef.current;
    if (!isDragging || grid == null || viewport == null || frozenArea == null) {
      return;
    }

    const scrollParent = autoHeight ? getVerticalScrollParent(viewport) : viewport;
    const window = grid.ownerDocument.defaultView;
    if (window == null) {
      return;
    }

    let frame: number;
    const updatePreview = () => {
      const drag = dragRef.current;
      if (drag == null) {
        return;
      }
      if (drag.data !== table.options.data || drag.rows !== table.getRowModel().rows) {
        reset();
        return;
      }
      if (drag.moved) {
        scrollWhileReordering(viewport, scrollParent, frozenArea, drag.x, drag.y);
        const target = getRowDropTarget(grid, drag.x, drag.y);
        setTargetRowIndex(target === drag.rowIndex ? undefined : target);
      }
      frame = window.requestAnimationFrame(updatePreview);
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        reset();
      }
    };
    frame = window.requestAnimationFrame(updatePreview);
    window.addEventListener('keydown', handleEscape, true);
    window.addEventListener('blur', reset);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('keydown', handleEscape, true);
      window.removeEventListener('blur', reset);
    };
  }, [autoHeight, enabled, frozenAreaRef, gridRef, isDragging, reset, scrollContainerRef, table]);

  return {
    isDragging,
    context: enabled ? { canReorder, start, move, targetRowIndex } : undefined,
    pointerHandlers: enabled ? {
      onPointerMove(event: PointerEvent<HTMLDivElement>) {
        const drag = dragRef.current;
        if (drag?.pointerId === event.pointerId) {
          drag.x = event.clientX;
          drag.y = event.clientY;
          drag.moved ||= Math.hypot(drag.x - drag.startX, drag.y - drag.startY) >= DRAG_THRESHOLD;
        }
      },
      onPointerUp(event: PointerEvent<HTMLDivElement>) {
        const drag = dragRef.current;
        if (drag?.pointerId !== event.pointerId) {
          return;
        }
        reset();
        if (drag.moved && drag.data === table.options.data && drag.rows === table.getRowModel().rows) {
          const target = getRowDropTarget(event.currentTarget, event.clientX, event.clientY);
          if (target !== undefined) {
            commitMove(drag.rowIndex, target);
          }
        }
      },
      onPointerCancel: cancelPointer,
      onLostPointerCapture: cancelPointer,
    } : undefined,
  };
}
