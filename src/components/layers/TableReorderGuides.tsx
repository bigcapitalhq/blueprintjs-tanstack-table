import classNames from 'classnames';
import {
  TABLE_OVERLAY,
  TABLE_OVERLAY_LAYER,
  TABLE_RESIZE_GUIDES,
  TABLE_VERTICAL_GUIDE,
} from '../common/classes.ts';
import {
  getColumnDisplayOffset,
  getDisplayOrderedColumns,
  type ColumnViewport,
} from '../common/pinning.ts';
import type {
  BP_RowData,
  BP_TableInstance,
} from '../../types.ts';

export type TableReorderGuidesProps<TData extends BP_RowData> = {
  table: BP_TableInstance<TData>;
  reorderingColumnId: string | null;
  guideIndex: number | null;
  columnViewport: ColumnViewport;
};

/**
 * Preview guide shown while a column is being dragged. `guideIndex` is a
 * boundary in the display order (0..numColumns); the guide is drawn at
 * the display offset of that boundary. Boundaries inside the frozen region are
 * fixed, while boundaries in the scrollable region follow the main quadrant's
 * horizontal scroll offset — mirroring Blueprint's quadrant-aware guide.
 */
export function TableReorderGuides<TData extends BP_RowData>({
  table,
  reorderingColumnId,
  guideIndex,
  columnViewport,
}: TableReorderGuidesProps<TData>) {
  if (reorderingColumnId == null || guideIndex == null) {
    return null;
  }

  const columns = getDisplayOrderedColumns(table);
  const column = columns[guideIndex];
  let guideX: number;
  if (column == null) {
    const last = columns[guideIndex - 1];
    if (last == null) return null;
    guideX = getColumnDisplayOffset(table, last, columnViewport) + last.getSize();
  } else if (column === table.getCenterVisibleLeafColumns()[0]) {
    // Keep the first drop target visible when the center has scrolled under the left edge.
    guideX = columnViewport.rowHeaderWidth + table.getStartTotalSize();
  } else {
    guideX = getColumnDisplayOffset(table, column, columnViewport);
  }

  return (
    <div className={classNames(TABLE_RESIZE_GUIDES, TABLE_OVERLAY_LAYER)}>
      <div
        className={classNames(TABLE_OVERLAY, TABLE_VERTICAL_GUIDE)}
        style={{ left: guideX }}
      />
    </div>
  );
}
