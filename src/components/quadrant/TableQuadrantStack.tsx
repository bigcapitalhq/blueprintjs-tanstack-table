import { useCallback, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { MutableRefObject, WheelEvent as ReactWheelEvent } from 'react';
import { TABLE_AUTO_HEIGHT_STICKY_HEADER, TABLE_QUADRANT_STACK } from '../common/classes.ts';
import { TableRowReorderContext } from '../body/table-row-reorder-context.ts';
import {
  getFrozenRowCount,
  getFrozenRowsHeight,
} from '../common/pinning.ts';
import { TableSelectionContext } from '../common/table-selection-context.ts';
import { TableColumnReorderContext } from '../head/table-column-reorder-context.ts';
import { useColumnReorder } from '../../hooks/use-column-reorder.ts';
import {
  DEFAULT_OVERSCAN_ROW_COUNT,
  useRowVirtualizer,
  type BP_RowVirtualizer,
} from '../../hooks/use-row-virtualizer.ts';
import type { CellSelectionApi } from '../../hooks/use-cell-selection.ts';
import type { ColumnHeaderHeightResult } from '../../hooks/use-column-header-height.ts';
import type { RowResizingApi } from '../../hooks/use-row-resizing.ts';
import { useRowReorder } from '../../hooks/use-row-reorder.ts';
import type { BP_GhostCells } from '../../hooks/use-ghost-cells.ts';
import type {
  BP_RowData,
  BP_BodyPropsOptions,
  BP_RowExpanderOptions,
  BP_RowDetailRenderer,
  BP_RowReorderOptions,
  BP_TableInstance,
} from '../../types.ts';
import { TableReorderGuides } from '../layers/TableReorderGuides.tsx';
import { TableResizeGuides } from '../layers/TableResizeGuides.tsx';
import { TableQuadrant } from './TableQuadrant.tsx';
import { QuadrantType } from './quadrant-type.ts';
import { getRowHoverStyles } from './row-hover.ts';

export type TableQuadrantStackProps<TData extends BP_RowData> = BP_BodyPropsOptions<TData> & BP_RowExpanderOptions<TData> & BP_RowReorderOptions<TData> & {
  table: BP_TableInstance<TData>;
  styleNonce?: string;
  /** Grow the stack to fit every row and let the page scroll vertically. */
  autoHeight?: boolean;
  enableRowHover: boolean;
  enableCellHover: boolean;
  renderRowDetail?: BP_RowDetailRenderer<TData>;
  rowHeaderWidth: number;
  /** Whether to render the row headers (the row-number column) and corner menu. */
  enableRowHeader?: boolean;
  /** Effective (measured) height of the column-header area. */
  columnHeaderHeight: number;
  columnHeaderMeasureRefs: ColumnHeaderHeightResult['refs'];
  enableColumnReordering?: boolean;
  enableSorting?: boolean;
  areCellsLoading: boolean;
  areColumnHeadersLoading: boolean;
  areRowHeadersLoading: boolean;
  selection: CellSelectionApi;
  rowResizing: RowResizingApi;
  ghosts?: BP_GhostCells;
  enableRowVirtualization?: boolean;
  overscanRowCount?: number;
  /** Ref to the main quadrant's scroll container (the interactive one). */
  scrollContainerRef: MutableRefObject<HTMLDivElement | null>;
  /** Width of the row-selection checkboxes column; `0` hides the column. */
  selectionColumnWidth?: number;
};

/**
 * The clipped quadrants share a single scrollable main body. The right
 * quadrants mount only when needed. Frozen columns and rows, the column
 * headers, and the row headers are rendered by the frozen quadrants and stay in
 * place, while the main quadrant scrolls. The frozen quadrants' offsets follow
 * the main quadrant's scroll position, and wheel gestures over them are
 * forwarded to the main quadrant.
 */
export function TableQuadrantStack<TData extends BP_RowData>({
  table,
  styleNonce,
  autoHeight = false,
  enableRowHover,
  enableCellHover,
  renderRowDetail,
  getCellProps,
  rowExpanderButtonProps,
  rowExpanderIconProps,
  rowHeaderWidth,
  enableRowHeader = true,
  columnHeaderHeight,
  columnHeaderMeasureRefs,
  enableColumnReordering = false,
  enableRowReordering = false,
  onRowOrderChange,
  enableSorting = false,
  areCellsLoading,
  areColumnHeadersLoading,
  areRowHeadersLoading,
  selection,
  rowResizing,
  ghosts,
  enableRowVirtualization,
  overscanRowCount,
  scrollContainerRef,
  selectionColumnWidth = 0,
}: TableQuadrantStackProps<TData>) {
  const gridRef = useRef<HTMLDivElement | null>(null);
  const topScrollContainerRef = useRef<HTMLDivElement | null>(null);
  const leftScrollContainerRef = useRef<HTMLDivElement | null>(null);
  const topLeftScrollContainerRef = useRef<HTMLDivElement | null>(null);
  const rightScrollContainerRef = useRef<HTMLDivElement | null>(null);
  const topRightScrollContainerRef = useRef<HTMLDivElement | null>(null);

  const leftWidth = table.getStartTotalSize();
  const rightWidth = table.getEndTotalSize();
  const frozenRowCount = getFrozenRowCount(table);
  const frozenRowsHeight = getFrozenRowsHeight(table, rowResizing.getRowTop);
  // The row numbers and, when enabled, the row-selection checkboxes column form
  // the frozen chrome to the left of the table's columns. Disabling the row
  // headers collapses the row-number column, leaving only the selection column
  // (when enabled).
  const chromeWidth = (enableRowHeader ? rowHeaderWidth : 0) + selectionColumnWidth;

  const rowVirtualizer: BP_RowVirtualizer | undefined = useRowVirtualizer({
    table,
    columnHeaderHeight,
    frozenRowCount,
    frozenRowsHeight,
    getRowHeight: rowResizing.getRowSpanHeight,
    scrollContainerRef,
    enableRowVirtualization: enableRowVirtualization ?? false,
    autoHeight,
    overscanRowCount: overscanRowCount ?? DEFAULT_OVERSCAN_ROW_COUNT,
  });

  const tableId = useId();
  // Encode the ID so it can be used in an unquoted selector in server-rendered CSS.
  const hoverScope = `table${tableId.replace(/[^a-z0-9-]/gi, (character) =>
    `_${character.charCodeAt(0).toString(16)}_`,
  )}`;
  const rowCount = table.getRowModel().rows.length;
  const virtualRows = rowVirtualizer?.getVirtualItems();
  const rowHoverStyles = useMemo(
    () => enableRowHover ? getRowHoverStyles({ hoverScope, rowCount, frozenRowCount, virtualRows }) : undefined,
    [enableRowHover, hoverScope, rowCount, frozenRowCount, virtualRows],
  );

  const { contextValue, guideIndex, reorderingColumnId } = useColumnReorder(
    table,
    enableColumnReordering,
    scrollContainerRef,
    chromeWidth,
  );

  const rowReorder = useRowReorder({
    table,
    onRowOrderChange,
    enabled: enableRowReordering && enableRowHeader && rowHeaderWidth > 0 && onRowOrderChange != null &&
      rowCount > 1 && !areCellsLoading && !areRowHeadersLoading && !table.state.sorting?.length,
    autoHeight,
    gridRef,
    scrollContainerRef,
    frozenAreaRef: topLeftScrollContainerRef,
    columnHeaderHeight,
    rowResizing,
  });

  // The scroll offsets are only needed for the resize/reorder guides, which
  // live at the stack level and must account for scrolling. They are only
  // stored in state while a guide is active, so ordinary scrolling does not
  // re-render the table.
  const [guideViewport, setGuideViewport] = useState({ scrollLeft: 0, scrollTop: 0, clientWidth: 0 });
  const columnViewport = { ...guideViewport, rowHeaderWidth: chromeWidth };
  const columnResizing = table.state.columnResizing;
  const isColumnResizeActive =
    columnResizing?.isResizingColumn != null && columnResizing.isResizingColumn !== false;
  const isRowResizeActive = rowResizing.resizingGuideTop != null;
  const isReorderingActive = reorderingColumnId != null;
  const guidesActiveRef = useRef(false);
  guidesActiveRef.current = isColumnResizeActive || isRowResizeActive || isReorderingActive;

  const [scrollBarThickness, setScrollBarThickness] = useState({ vertical: 0, horizontal: 0 });

  const syncFrozenQuadrantScrollOffsets = useCallback(() => {
    const main = scrollContainerRef.current;
    if (main == null) {
      return;
    }
    if (topScrollContainerRef.current != null) {
      topScrollContainerRef.current.scrollLeft = main.scrollLeft;
    }
    if (leftScrollContainerRef.current != null) {
      leftScrollContainerRef.current.scrollTop = main.scrollTop;
    }
    if (rightScrollContainerRef.current != null) {
      rightScrollContainerRef.current.scrollTop = main.scrollTop;
    }
    for (const corner of [topLeftScrollContainerRef.current, topRightScrollContainerRef.current]) {
      if (corner != null) {
        corner.scrollLeft = 0;
        corner.scrollTop = 0;
      }
    }
  }, [scrollContainerRef]);

  const updateGuideViewport = useCallback(() => {
    const main = scrollContainerRef.current;
    if (main != null && guidesActiveRef.current) {
      const { scrollLeft, scrollTop, clientWidth } = main;
      setGuideViewport({ scrollLeft, scrollTop, clientWidth });
    }
  }, [scrollContainerRef]);

  const handleMainScroll = useCallback(() => {
    syncFrozenQuadrantScrollOffsets();
    updateGuideViewport();
  }, [syncFrozenQuadrantScrollOffsets, updateGuideViewport]);

  const measureScrollBars = useCallback(() => {
    const main = scrollContainerRef.current;
    if (main == null) {
      return;
    }
    const vertical = Math.max(0, main.offsetWidth - main.clientWidth);
    const horizontal = Math.max(0, main.offsetHeight - main.clientHeight);
    updateGuideViewport();
    setScrollBarThickness((previous) =>
      previous.vertical === vertical && previous.horizontal === horizontal
        ? previous
        : { vertical, horizontal },
    );
  }, [scrollContainerRef, updateGuideViewport]);

  const totalColumnsWidth = table.getTotalSize();

  useLayoutEffect(() => {
    const main = scrollContainerRef.current;
    if (main == null) {
      return;
    }
    measureScrollBars();
    const observer = new ResizeObserver(measureScrollBars);
    observer.observe(main);
    return () => observer.disconnect();
  }, [measureScrollBars, scrollContainerRef]);

  // Scrollbar visibility changes with the content size without resizing the
  // scroll container, so re-measure whenever the layout changes.
  useLayoutEffect(() => {
    measureScrollBars();
  }, [
    columnHeaderHeight,
    leftWidth,
    frozenRowsHeight,
    measureScrollBars,
    rightWidth,
    rowResizing.totalHeight,
    totalColumnsWidth,
  ]);

  // Keep the frozen quadrants in sync after layout changes (e.g. frozen counts
  // or row heights changed while scrolled).
  useLayoutEffect(() => {
    syncFrozenQuadrantScrollOffsets();
  }, [
    columnHeaderHeight,
    leftWidth,
    frozenRowsHeight,
    rightWidth,
    scrollBarThickness,
    syncFrozenQuadrantScrollOffsets,
  ]);

  // Guides are positioned in the stack's coordinate space, so they need the
  // current scroll offsets. The offsets are captured when a guide becomes
  // active (not just while scrolling), otherwise a guide opened after a
  // programmatic scroll would be drawn at a stale position.
  useLayoutEffect(updateGuideViewport, [
    isColumnResizeActive,
    isReorderingActive,
    isRowResizeActive,
    updateGuideViewport,
  ]);

  // Frozen quadrants have hidden scrollbars, so route wheel gestures to the
  // main quadrant to keep every quadrant in sync.
  const handleFrozenQuadrantWheel = useCallback(
    (event: ReactWheelEvent<HTMLDivElement>) => {
      const main = scrollContainerRef.current;
      if (main == null) {
        return;
      }
      const maxScrollLeft = Math.max(0, main.scrollWidth - main.clientWidth);
      const maxScrollTop = Math.max(0, main.scrollHeight - main.clientHeight);
      const nextScrollLeft = clamp(main.scrollLeft + event.deltaX, 0, maxScrollLeft);
      const nextScrollTop = clamp(main.scrollTop + event.deltaY, 0, maxScrollTop);
      if (nextScrollLeft !== main.scrollLeft) {
        main.scrollLeft = nextScrollLeft;
      }
      if (nextScrollTop !== main.scrollTop) {
        main.scrollTop = nextScrollTop;
      }
    },
    [scrollContainerRef],
  );

  const topQuadrantHeight = columnHeaderHeight + frozenRowsHeight;
  const leftQuadrantWidth = chromeWidth + leftWidth;

  const baseQuadrantProps = {
    table,
    enableCellHover,
    renderRowDetail,
    getCellProps,
    rowExpanderButtonProps,
    rowExpanderIconProps,
    rowHeaderWidth,
    enableRowHeader,
    selectionColumnWidth,
    columnHeaderHeight,
    enableSorting,
    areCellsLoading,
    areColumnHeadersLoading,
    areRowHeadersLoading,
    rowResizing,
    rowVirtualizer,
    ghosts,
  };

  const topQuadrant = (
    <TableQuadrant
      {...baseQuadrantProps}
      quadrantType={QuadrantType.TOP}
      columnHeaderMeasureRef={columnHeaderMeasureRefs.center}
      scrollContainerRef={topScrollContainerRef}
      onWheel={handleFrozenQuadrantWheel}
      style={{
        height: topQuadrantHeight,
        left: chromeWidth,
        right: scrollBarThickness.vertical + rightWidth,
      }}
    />
  );

  const topLeftQuadrant = (
    <TableQuadrant
      {...baseQuadrantProps}
      quadrantType={QuadrantType.TOP_LEFT}
      columnHeaderMeasureRef={columnHeaderMeasureRefs.start}
      scrollContainerRef={topLeftScrollContainerRef}
      onWheel={handleFrozenQuadrantWheel}
      style={{ height: topQuadrantHeight, width: leftQuadrantWidth }}
    />
  );

  const rightPosition = { right: scrollBarThickness.vertical, width: rightWidth };
  const topRightQuadrant = rightWidth > 0 && (
    <TableQuadrant
      {...baseQuadrantProps}
      quadrantType={QuadrantType.TOP_RIGHT}
      columnHeaderMeasureRef={columnHeaderMeasureRefs.end}
      scrollContainerRef={topRightScrollContainerRef}
      onWheel={handleFrozenQuadrantWheel}
      style={{ ...rightPosition, height: topQuadrantHeight }}
    />
  );

  const mainQuadrant = (
    <TableQuadrant
      {...baseQuadrantProps}
      quadrantType={QuadrantType.MAIN}
      scrollContainerRef={scrollContainerRef}
      onScroll={handleMainScroll}
    />
  );

  const leftQuadrant = (
    <TableQuadrant
      {...baseQuadrantProps}
      quadrantType={QuadrantType.LEFT}
      scrollContainerRef={leftScrollContainerRef}
      onWheel={handleFrozenQuadrantWheel}
      style={{
        bottom: scrollBarThickness.horizontal,
        top: columnHeaderHeight,
        width: leftQuadrantWidth,
      }}
    />
  );

  const rightQuadrant = rightWidth > 0 && (
    <TableQuadrant
      {...baseQuadrantProps}
      quadrantType={QuadrantType.RIGHT}
      scrollContainerRef={rightScrollContainerRef}
      onWheel={handleFrozenQuadrantWheel}
      style={{
        ...rightPosition,
        bottom: scrollBarThickness.horizontal,
        top: columnHeaderHeight,
      }}
    />
  );

  return (
    <div
      ref={gridRef}
      className={TABLE_QUADRANT_STACK}
      data-table-hover-scope={enableRowHover ? hoverScope : undefined}
      data-column-resizing={isColumnResizeActive || undefined}
      data-row-reordering={rowReorder.isDragging || undefined}
      {...rowReorder.pointerHandlers}
    >
      {rowHoverStyles && <style nonce={styleNonce}>{rowHoverStyles}</style>}
      <TableRowReorderContext.Provider value={rowReorder.context}>
        <TableColumnReorderContext.Provider value={contextValue}>
          <TableSelectionContext.Provider value={selection}>
            {autoHeight ? (
              // In auto-height mode the stack follows the document flow: the
              // sticky wrapper reserves the header band but is pulled back out of
              // the flow, so the main quadrant starts at the top. The wrapper
              // sticks to the viewport top while the table is in view.
              <div
                className={TABLE_AUTO_HEIGHT_STICKY_HEADER}
                style={{
                  height: topQuadrantHeight,
                  marginBottom: -topQuadrantHeight,
                }}
              >
                {topQuadrant}
                {topRightQuadrant}
                {topLeftQuadrant}
              </div>
            ) : null}
            {mainQuadrant}
            {autoHeight ? null : topQuadrant}
            {rightQuadrant}
            {leftQuadrant}
            {autoHeight ? null : topRightQuadrant}
            {autoHeight ? null : topLeftQuadrant}
            <TableResizeGuides
              table={table}
              columnViewport={columnViewport}
              columnHeaderHeight={columnHeaderHeight}
              scrollTop={guideViewport.scrollTop}
              frozenRowCount={frozenRowCount}
              resizingGuideTop={rowResizing.resizingGuideTop}
              resizingRowIndex={rowResizing.resizingRowIndex}
            />
            <TableReorderGuides
              table={table}
              reorderingColumnId={reorderingColumnId}
              guideIndex={guideIndex}
              columnViewport={columnViewport}
            />
          </TableSelectionContext.Provider>
        </TableColumnReorderContext.Provider>
      </TableRowReorderContext.Provider>
    </div>
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
