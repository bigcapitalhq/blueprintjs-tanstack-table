import classNames from 'classnames';
import { useState } from 'react';
import { Classes } from '@blueprintjs/core';
import { DragHandleVerticalIcon } from '@blueprintjs/icons';
import { type Header } from '@tanstack/react-table';
import { LoadableContent } from '../common/LoadableContent.tsx';
import {
  TABLE_COLUMN_HEADER_CELL,
  TABLE_COLUMN_NAME,
  TABLE_COLUMN_NAME_TEXT,
  TABLE_DRAGGING,
  TABLE_HAS_REORDER_HANDLE,
  TABLE_HEADER,
  TABLE_HEADER_ACTIVE,
  TABLE_HEADER_CONTENT,
  TABLE_LAST_IN_ROW,
  TABLE_NO_WRAP_TEXT,
  TABLE_REORDER_HANDLE,
  TABLE_REORDER_HANDLE_TARGET,
  TABLE_RESIZE_HANDLE,
  TABLE_RESIZE_HANDLE_TARGET,
  TABLE_RESIZE_VERTICAL,
  TABLE_TRUNCATED_TEXT,
  columnCellIndexClass,
} from '../common/classes.ts';
import type {
  BP_RowData,
  BP_TableFeatures,
  BP_TableInstance,
} from '../../types.ts';
import { useTableColumnReorder } from './table-column-reorder-context.ts';
import { useTableSelection } from '../common/table-selection-context.ts';
import { TableColumnHeaderMenu } from './TableColumnHeaderMenu.tsx';

export type TableHeadCellProps<TData extends BP_RowData> = {
  table: BP_TableInstance<TData>;
  header: Header<BP_TableFeatures, TData, unknown>;
  isLastInRow: boolean;
  enableSorting?: boolean;
  loading: boolean;
};

export function TableHeadCell<TData extends BP_RowData>({
  table,
  header,
  isLastInRow,
  enableSorting = false,
  loading,
}: TableHeadCellProps<TData>) {
  const size = header.getSize();
  const isResizing = header.column.getIsResizing();
  const handleResizeStart = !loading && header.column.getCanResize()
    ? header.getResizeHandler()
    : undefined;
  const name =
    typeof header.column.columnDef.header === 'string'
      ? header.column.columnDef.header
      : undefined;
  const reorder = useTableColumnReorder();
  const selection = useTableSelection();
  const isReorderable = reorder?.enableColumnReordering ?? false;
  const isReordering = reorder?.reorderingColumnId === header.column.id;
  const canSort = enableSorting && header.column.getCanSort();
  const meta = header.column.columnDef.meta;
  const [isSortMenuOpen, setIsSortMenuOpen] = useState(false);
  // `header.index` is relative to the pinning region the header was built for;
  // classes and selection operate on the natural column index.
  const columnIndex = header.column.getIndex();

  return (
    <div
      className={classNames(
        TABLE_HEADER,
        columnCellIndexClass(columnIndex),
        TABLE_COLUMN_HEADER_CELL,
        { [TABLE_LAST_IN_ROW]: isLastInRow },
        { [TABLE_HAS_REORDER_HANDLE]: isReorderable },
        { [TABLE_HEADER_ACTIVE]: isSortMenuOpen },
        { [Classes.LOADING]: loading },
        meta?.headCellClassName,
      )}
      style={{ flexBasis: size, minWidth: 0, width: size }}
      onMouseDown={(event) => selection?.handleColumnHeaderMouseDown(columnIndex, event)}
    >
      <div className={TABLE_COLUMN_NAME} title={name} data-vertical-align={meta?.verticalAlign}>
        {isReorderable && (
          <div
            className={classNames(TABLE_REORDER_HANDLE_TARGET, { [TABLE_DRAGGING]: isReordering })}
            onPointerDown={(event) => reorder?.startReorder(header.column, event)}
          >
            <div className={TABLE_REORDER_HANDLE}>
              <DragHandleVerticalIcon title="Press down to drag" />
            </div>
          </div>
        )}
        {canSort && !loading && (
          <TableColumnHeaderMenu
            table={table}
            header={header}
            isOpen={isSortMenuOpen}
            onOpenChange={setIsSortMenuOpen}
          />
        )}
        <div
          className={classNames(
            TABLE_COLUMN_NAME_TEXT,
            TABLE_TRUNCATED_TEXT,
            TABLE_NO_WRAP_TEXT,
            meta?.headCellInnerClassName,
          )}
          style={{
            fontVariantNumeric: meta?.tabularNums ? 'tabular-nums' : undefined,
            textAlign: meta?.textAlign,
          }}
        >
          <LoadableContent loading={loading} variableLength>
            <table.FlexRender header={header} />
          </LoadableContent>
        </div>
      </div>
      <div className={TABLE_HEADER_CONTENT} />
      {handleResizeStart != null && (
        <div
          className={classNames(TABLE_RESIZE_HANDLE_TARGET, TABLE_RESIZE_VERTICAL, {
            [TABLE_DRAGGING]: isResizing,
          })}
          onMouseDown={handleResizeStart}
          onTouchStart={handleResizeStart}
        >
          <div className={classNames(TABLE_RESIZE_HANDLE, { [TABLE_DRAGGING]: isResizing })} />
        </div>
      )}
    </div>
  );
}
