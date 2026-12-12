import classNames from 'classnames';
import { useMemo, useRef } from 'react';
import {
  TABLE_AUTO_HEIGHT,
  TABLE_CONTAINER,
  TABLE_NO_HORIZONTAL_SCROLL,
  TABLE_NO_VERTICAL_SCROLL,
  TABLE_SELECTION_ENABLED,
} from '../common/classes.ts';
import {
  RegionCardinality,
  type FocusedCellCoordinates,
  type FocusedRegion,
  type Region,
} from '../common/region.ts';
import { useCellSelection } from '../../hooks/use-cell-selection.ts';
import { useColumnHeaderHeight } from '../../hooks/use-column-header-height.ts';
import { useGhostCells } from '../../hooks/use-ghost-cells.ts';
import type { RowVirtualizerOptions } from '../../hooks/use-row-virtualizer.ts';
import { useRowResizing, type RowResizingApi } from '../../hooks/use-row-resizing.ts';
import { TableQuadrantStack } from '../quadrant/TableQuadrantStack.tsx';
import type { BP_BodyContextMenuRenderer } from '../common/menu-context.ts';
import type {
  BP_RowData,
  BP_BodyPropsOptions,
  BP_RowExpanderOptions,
  BP_RowDetailRenderer,
  BP_RowReorderOptions,
  BP_TableInstance,
  HTMLPropsRef,
  TableLoading,
} from '../../types.ts';
import type { TableLayout } from '../common/dimensions.ts';

export type TableContainerProps<TData extends BP_RowData> = HTMLPropsRef<HTMLDivElement> &
  TableLayout &
  TableLoading &
  BP_BodyPropsOptions<TData> & BP_RowExpanderOptions<TData> & BP_RowReorderOptions<TData> &
  Pick<
    RowVirtualizerOptions<TData>,
    'enableRowVirtualization' | 'overscanRowCount'
  > & {
    table: BP_TableInstance<TData>;
    styleNonce?: string;
    /** Grow the container to fit every row and let the page scroll vertically. */
    autoHeight?: boolean;
    enableRowHover: boolean;
    enableCellHover: boolean;
    renderRowDetail?: BP_RowDetailRenderer<TData>;
    rowDetailHeight: number;
    /** Whether to render the row headers (the row-number column) and corner menu. */
    enableRowHeader?: boolean;
    enableColumnReordering?: boolean;
    enableSorting?: boolean;
    enableFocusedCell?: boolean;
    enableCopyOnSelect?: boolean;
    enableGhostCells?: boolean;
    bodyContextMenuRenderer?: BP_BodyContextMenuRenderer<TData>;
    enableBodyContextMenu?: boolean;
    onFocusedCell?: (cell: FocusedCellCoordinates) => void;
    onFocusedRegion?: (region: FocusedRegion) => void;
    selectedRegions?: Region[];
    onSelection?: (regions: Region[]) => void;
    selectionModes?: RegionCardinality[];
    enableRowResizing?: boolean;
    rowHeights?: Array<number | undefined>;
    defaultRowHeights?: Array<number | undefined>;
    onRowHeightChanged?: (index: number, height: number) => void;
    minRowHeight?: number;
    maxRowHeight?: number;
    /** Width of the row-selection checkboxes column; `0` hides the column. */
    selectionColumnWidth?: number;
  };

export function TableContainer<TData extends BP_RowData>({
  table,
  styleNonce,
  autoHeight = false,
  enableRowHover,
  enableCellHover,
  renderRowDetail,
  getCellProps,
  rowExpanderButtonProps,
  rowExpanderIconProps,
  rowDetailHeight,
  rowHeight,
  rowHeaderWidth,
  enableRowHeader = true,
  columnHeaderHeight,
  enableColumnReordering = false,
  enableRowReordering,
  onRowOrderChange,
  enableSorting = false,
  areCellsLoading,
  areColumnHeadersLoading,
  areRowHeadersLoading,
  enableFocusedCell = false,
  enableCopyOnSelect = false,
  enableGhostCells = false,
  bodyContextMenuRenderer,
  enableBodyContextMenu,
  onFocusedCell,
  onFocusedRegion,
  selectedRegions,
  onSelection,
  selectionModes,
  enableRowVirtualization,
  overscanRowCount,
  enableRowResizing = false,
  rowHeights,
  defaultRowHeights,
  onRowHeightChanged,
  minRowHeight,
  maxRowHeight,
  selectionColumnWidth = 0,
  className,
  ...restProps
}: TableContainerProps<TData>) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // The row numbers and the row-selection checkboxes column form the frozen
  // chrome to the left of the table's columns; the coordinate math (focus,
  // selection, ghost cells) treats them as one row-header area. Disabling the
  // row headers collapses the row-number column, leaving only the selection
  // column (when enabled).
  const effectiveRowHeaderWidth =
    (enableRowHeader ? rowHeaderWidth : 0) + selectionColumnWidth;

  // Column headers may render multiple rows (grouped columns) or grow with
  // custom content, so the effective height is measured and shared by the
  // quadrant layout, focus/selection, and ghost cells.
  const { refs: columnHeaderMeasureRefs, height: resolvedColumnHeaderHeight } = useColumnHeaderHeight({
    minHeight: columnHeaderHeight,
    headerRowCount: table.getHeaderGroups().length,
  });

  const getDetailHeight = useMemo(() => {
    if (!renderRowDetail || (!table.options.getIsRowExpanded && !table.getIsSomeRowsExpanded?.())) {
      return undefined;
    }
    const rows = table.getRowModel().rows;
    return (index: number) => {
      const row = rows[index];
      return row.getIsExpanded?.() && row.getCanExpand() ? Math.max(0, rowDetailHeight) : 0;
    };
  }, [renderRowDetail, rowDetailHeight, table]);

  const rowResizing: RowResizingApi = useRowResizing({
    rowHeight,
    rowCount: table.getRowModel().rows.length,
    getDetailHeight,
    rowHeights,
    defaultRowHeights,
    enableRowResizing,
    minRowHeight,
    maxRowHeight,
    onRowHeightChanged,
  });

  const selection = useCellSelection({
    table,
    getRowTop: rowResizing.getRowTop,
    getRowHeight: rowResizing.getRowHeight,
    scrollContainerRef,
    rowHeaderWidth: effectiveRowHeaderWidth,
    columnHeaderHeight: resolvedColumnHeaderHeight,
    autoHeight,
    bodyContextMenuRenderer,
    enableBodyContextMenu,
    enableFocusedCell,
    enableCopyOnSelect,
    onFocusedCell,
    onFocusedRegion,
    selectedRegions,
    onSelection,
    selectionModes,
  });

  const ghosts = useGhostCells({
    enableGhostCells,
    rowHeight,
    rowHeaderWidth: effectiveRowHeaderWidth,
    columnHeaderHeight: resolvedColumnHeaderHeight,
    totalWidth: table.getTotalSize(),
    totalHeight: rowResizing.totalHeight,
    scrollContainerRef,
  });

  const selectionEnabledClass =
    selection.isSelectionModeEnabled(RegionCardinality.CELLS) ? TABLE_SELECTION_ENABLED : undefined;

  return (
    <div
      {...restProps}
      className={classNames(TABLE_CONTAINER, selectionEnabledClass, autoHeight ? TABLE_AUTO_HEIGHT : undefined, {
        [TABLE_NO_HORIZONTAL_SCROLL]: ghosts != null && ghosts.columnCount > 0,
        [TABLE_NO_VERTICAL_SCROLL]: ghosts != null && ghosts.rowCount > 0,
      }, className)}
    >
      <TableQuadrantStack
        table={table}
        styleNonce={styleNonce}
        autoHeight={autoHeight}
        enableRowHover={enableRowHover}
        enableCellHover={enableCellHover}
        renderRowDetail={renderRowDetail}
        getCellProps={getCellProps}
        rowExpanderButtonProps={rowExpanderButtonProps}
        rowExpanderIconProps={rowExpanderIconProps}
        rowHeaderWidth={rowHeaderWidth}
        enableRowHeader={enableRowHeader}
        columnHeaderHeight={resolvedColumnHeaderHeight}
        columnHeaderMeasureRefs={columnHeaderMeasureRefs}
        enableColumnReordering={enableColumnReordering}
        enableRowReordering={enableRowReordering}
        onRowOrderChange={onRowOrderChange}
        enableSorting={enableSorting}
        areCellsLoading={areCellsLoading}
        areColumnHeadersLoading={areColumnHeadersLoading}
        areRowHeadersLoading={areRowHeadersLoading}
        selection={selection}
        rowResizing={rowResizing}
        ghosts={ghosts}
        enableRowVirtualization={enableRowVirtualization}
        overscanRowCount={overscanRowCount}
        scrollContainerRef={scrollContainerRef}
        selectionColumnWidth={selectionColumnWidth}
      />
    </div>
  );
}
