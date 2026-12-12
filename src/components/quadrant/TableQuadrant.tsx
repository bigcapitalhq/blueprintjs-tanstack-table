import classNames from 'classnames';
import type {
  CSSProperties,
  MutableRefObject,
  RefCallback,
  UIEventHandler,
  WheelEventHandler,
} from 'react';
import {
  TABLE_BOTTOM_CONTAINER,
  TABLE_QUADRANT,
  TABLE_QUADRANT_LEFT,
  TABLE_QUADRANT_MAIN,
  TABLE_QUADRANT_RIGHT,
  TABLE_QUADRANT_SCROLL_CONTAINER,
  TABLE_QUADRANT_TOP,
  TABLE_QUADRANT_TOP_LEFT,
  TABLE_QUADRANT_TOP_RIGHT,
  TABLE_TOP_CONTAINER,
} from '../common/classes.ts';
import {
  getFrozenRowsHeight,
  type ColumnRegion,
  type RowRegion,
} from '../common/pinning.ts';
import { useTableSelection } from '../common/table-selection-context.ts';
import type { BP_GhostCells } from '../../hooks/use-ghost-cells.ts';
import type { BP_RowVirtualizer } from '../../hooks/use-row-virtualizer.ts';
import type { RowResizingApi } from '../../hooks/use-row-resizing.ts';
import type {
  BP_RowData,
  BP_BodyPropsOptions,
  BP_RowExpanderOptions,
  BP_RowDetailRenderer,
  BP_TableInstance,
} from '../../types.ts';
import { TableBody } from '../body/TableBody.tsx';
import { TableRowHeaders } from '../body/TableRowHeaders.tsx';
import { TableColumnHeaders } from '../head/TableColumnHeaders.tsx';
import { TableMenu } from '../head/TableMenu.tsx';
import { TableRowSelectionHeaderCell } from '../head/TableRowSelectionHeaderCell.tsx';
import { QuadrantType } from './quadrant-type.ts';

export type TableQuadrantProps<TData extends BP_RowData> = BP_BodyPropsOptions<TData> & BP_RowExpanderOptions<TData> & {
  quadrantType: QuadrantType;
  table: BP_TableInstance<TData>;
  enableCellHover: boolean;
  renderRowDetail?: BP_RowDetailRenderer<TData>;
  rowHeaderWidth: number;
  /** Whether to render the row headers (the row-number column) and corner menu. */
  enableRowHeader?: boolean;
  /** Effective (measured) height of the column-header area. */
  columnHeaderHeight: number;
  columnHeaderMeasureRef?: RefCallback<HTMLDivElement>;
  enableSorting?: boolean;
  areCellsLoading: boolean;
  areColumnHeadersLoading: boolean;
  areRowHeadersLoading: boolean;
  rowResizing: RowResizingApi;
  rowVirtualizer?: BP_RowVirtualizer;
  ghosts?: BP_GhostCells;
  scrollContainerRef: MutableRefObject<HTMLDivElement | null>;
  /** Only provided for the main quadrant, whose scrollbar is visible. */
  onScroll?: UIEventHandler<HTMLDivElement>;
  /** Provided for every non-main quadrant; forwards wheel gestures to the main quadrant. */
  onWheel?: WheelEventHandler<HTMLDivElement>;
  style?: CSSProperties;
  /** Width of the row-selection checkboxes column; `0` hides the column. */
  selectionColumnWidth?: number;
};

const quadrantLayout = {
  [QuadrantType.MAIN]: { className: TABLE_QUADRANT_MAIN, columns: 'center', rows: 'center' },
  [QuadrantType.TOP]: { className: TABLE_QUADRANT_TOP, columns: 'center', rows: 'top' },
  [QuadrantType.LEFT]: { className: TABLE_QUADRANT_LEFT, columns: 'start', rows: 'center' },
  [QuadrantType.TOP_LEFT]: { className: TABLE_QUADRANT_TOP_LEFT, columns: 'start', rows: 'top' },
  [QuadrantType.RIGHT]: { className: TABLE_QUADRANT_RIGHT, columns: 'end', rows: 'center' },
  [QuadrantType.TOP_RIGHT]: { className: TABLE_QUADRANT_TOP_RIGHT, columns: 'end', rows: 'top' },
} satisfies Record<QuadrantType, { className: string; columns: ColumnRegion; rows: RowRegion }>;

/**
 * The main quadrant owns the scrollbars. Spacers keep each scrolling region
 * aligned with it, including the rows beneath the frozen header band.
 */
export function TableQuadrant<TData extends BP_RowData>({
  quadrantType,
  table,
  enableCellHover,
  renderRowDetail,
  getCellProps,
  rowExpanderButtonProps,
  rowExpanderIconProps,
  rowHeaderWidth,
  enableRowHeader = true,
  columnHeaderHeight,
  columnHeaderMeasureRef,
  enableSorting = false,
  areCellsLoading,
  areColumnHeadersLoading,
  areRowHeadersLoading,
  rowResizing,
  rowVirtualizer,
  ghosts,
  scrollContainerRef,
  onScroll,
  onWheel,
  style,
  selectionColumnWidth = 0,
}: TableQuadrantProps<TData>) {
  const isMain = quadrantType === QuadrantType.MAIN;
  const { className, columns: columnRegion, rows: rowRegion } = quadrantLayout[quadrantType];
  const showsColumnHeaders = rowRegion === 'top';
  const showsRowHeaders = columnRegion === 'start';

  const selection = useTableSelection();
  // A click in a frozen quadrant gives its scroll container browser focus.
  const acceptsKeyboardEvents = isMain || selection?.focusContainer != null || selection?.handleCopy != null;
  const leftWidth = table.getStartTotalSize();
  const frozenRowsHeight = getFrozenRowsHeight(table, rowResizing.getRowTop);
  // The row-number column collapses when the row headers are disabled; the
  // selection column (when enabled) still occupies the frozen chrome.
  const rowNumberColumnWidth = enableRowHeader ? rowHeaderWidth : 0;

  const leftQuadrantWidth = rowNumberColumnWidth + selectionColumnWidth + leftWidth;
  const offsetLeft = isMain ? leftQuadrantWidth : columnRegion === 'center' ? leftWidth : 0;
  const offsetTop = isMain ? columnHeaderHeight + frozenRowsHeight : 0;
  const body = (
    <TableBody
      table={table}
      enableCellHover={enableCellHover}
      renderRowDetail={renderRowDetail}
      getCellProps={getCellProps}
      rowExpanderButtonProps={rowExpanderButtonProps}
      rowExpanderIconProps={rowExpanderIconProps}
      columnRegion={columnRegion}
      rowRegion={rowRegion}
      offsetTop={offsetTop}
      offsetLeft={offsetLeft}
      areCellsLoading={areCellsLoading}
      rowVirtualizer={rowVirtualizer}
      rowResizing={rowResizing}
      ghosts={ghosts}
    />
  );

  const columnHeaderArea = showsColumnHeaders ? (
    <div
      className={TABLE_TOP_CONTAINER}
      style={{ minHeight: columnHeaderHeight, paddingLeft: offsetLeft }}
    >
      {showsRowHeaders && (
        <>
          {enableRowHeader && (
            <TableMenu width={rowHeaderWidth} height={columnHeaderHeight} />
          )}
          {selectionColumnWidth > 0 && (
            <TableRowSelectionHeaderCell
              table={table}
              width={selectionColumnWidth}
              height={columnHeaderHeight}
              loading={areRowHeadersLoading}
            />
          )}
        </>
      )}
      <TableColumnHeaders
        table={table}
        measureRef={columnHeaderMeasureRef}
        columnRegion={columnRegion}
        enableSorting={enableSorting}
        areColumnHeadersLoading={areColumnHeadersLoading}
        ghosts={ghosts}
      />
    </div>
  ) : undefined;

  const bodyArea = showsRowHeaders ? (
    <div className={TABLE_BOTTOM_CONTAINER} style={{ width: leftQuadrantWidth }}>
      <TableRowHeaders
        table={table}
        rowRegion={rowRegion}
        rowHeaderWidth={rowHeaderWidth}
        enableRowHeader={enableRowHeader}
        selectionColumnWidth={selectionColumnWidth}
        areRowHeadersLoading={areRowHeadersLoading}
        rowVirtualizer={rowVirtualizer}
        rowResizing={rowResizing}
        ghosts={ghosts}
      />
      {body}
    </div>
  ) : body;

  return (
    <div className={classNames(TABLE_QUADRANT, className)} style={style}>
      <div
        ref={scrollContainerRef}
        className={TABLE_QUADRANT_SCROLL_CONTAINER}
        tabIndex={selection && acceptsKeyboardEvents ? (isMain ? 0 : -1) : undefined}
        onKeyDown={acceptsKeyboardEvents ? selection?.handleKeyDown : undefined}
        onCopy={selection?.handleCopy}
        onScroll={onScroll}
        onWheel={onWheel}
      >
        {columnHeaderArea}
        {isMain || showsColumnHeaders
          ? bodyArea
          : <div style={{ paddingTop: frozenRowsHeight }}>{bodyArea}</div>}
      </div>
    </div>
  );
}
