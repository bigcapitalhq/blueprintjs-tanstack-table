import { useMemo } from 'react';
import {
  cellSelectionFeature,
  columnOrderingFeature,
  columnPinningFeature,
  columnResizingFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  createExpandedRowModel,
  createSortedRowModel,
  rowExpandingFeature,
  rowPinningFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFns,
  tableFeatures,
  useTable,
  type ColumnDef,
  type ColumnMeta,
} from '@tanstack/react-table';
import type {
  BP_RowData,
  BP_TableFeatures,
  BP_TableInstance,
  BP_TableOptions,
} from '../types.ts';

/**
 * The feature registry `BP_Table` uses by default: column sizing/resizing,
 * ordering, visibility, pinning, row pinning, row selection, cell selection,
 * expanding, and sorting. It is exported so layers built on top of `BP_Table` (such as
 * the `withPagination` HOC) can compose additional features without having to
 * replace the defaults.
 *
 * Compose it with `tableFeatures()`:
 *
 *   tableFeatures({ ...DEFAULT_BP_TABLE_FEATURES, rowPaginationFeature, paginatedRowModel: createPaginatedRowModel() })
 */
export const DEFAULT_BP_TABLE_FEATURES = tableFeatures({
  columnSizingFeature,
  columnResizingFeature,
  columnOrderingFeature,
  columnVisibilityFeature,
  columnPinningFeature,
  rowExpandingFeature,
  rowPinningFeature,
  rowSelectionFeature,
  cellSelectionFeature,
  rowSortingFeature,
  expandedRowModel: createExpandedRowModel(),
  sortedRowModel: createSortedRowModel(),
  sortFns,
});

function mergeColumnMeta<TData extends BP_RowData>(
  columns: readonly ColumnDef<BP_TableFeatures, TData>[],
  defaultMeta: ColumnMeta<BP_TableFeatures, TData>,
): readonly ColumnDef<BP_TableFeatures, TData>[] {
  return columns.map((column) => {
    const resolvedColumn = {
      ...column,
      meta: column.meta === undefined ? defaultMeta : { ...defaultMeta, ...column.meta },
    };
    if ('columns' in resolvedColumn && resolvedColumn.columns !== undefined) {
      resolvedColumn.columns = mergeColumnMeta(resolvedColumn.columns, defaultMeta);
    }
    return resolvedColumn;
  });
}

export const useBPTableInstance = <TData extends BP_RowData>(
  definedTableOptions: BP_TableOptions<BP_TableFeatures, TData>,
): BP_TableInstance<TData> => {
  const { columns, defaultColumn } = definedTableOptions;
  const defaultMeta = defaultColumn?.meta;
  const resolvedColumns = useMemo(
    () => defaultMeta === undefined ? columns : mergeColumnMeta(columns, defaultMeta),
    [columns, defaultMeta],
  );
  const table = useTable({
    ...definedTableOptions,
    columns: resolvedColumns,
    initialState: definedTableOptions.initialState ?? {},
    features: definedTableOptions.features ?? DEFAULT_BP_TABLE_FEATURES,
    columnResizeMode: definedTableOptions.columnResizeMode ?? 'onEnd',
  });

  return table as BP_TableInstance<TData>;
};
