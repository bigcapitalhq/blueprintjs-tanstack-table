import classNames from 'classnames';
import type { RefCallback } from 'react';
import { TABLE_COLUMN_HEADERS } from '../common/classes.ts';
import { getRegionWidth, type ColumnRegion } from '../common/pinning.ts';
import { getGhostedTableWidth, type BP_GhostCells } from '../../hooks/use-ghost-cells.ts';
import type {
  BP_RowData,
  BP_TableInstance,
  HTMLPropsRef,
} from '../../types.ts';
import { TableHead } from './TableHead.tsx';

export type TableColumnHeadersProps<TData extends BP_RowData> = HTMLPropsRef<HTMLDivElement> & {
  table: BP_TableInstance<TData>;
  /** Which column region this header renders. */
  columnRegion: ColumnRegion;
  measureRef?: RefCallback<HTMLDivElement>;
  enableSorting?: boolean;
  areColumnHeadersLoading: boolean;
  ghosts?: BP_GhostCells;
};

export function TableColumnHeaders<TData extends BP_RowData>({
  table,
  columnRegion,
  measureRef,
  enableSorting = false,
  areColumnHeadersLoading,
  ghosts,
  className,
  ...restProps
}: TableColumnHeadersProps<TData>) {
  const headerGroups = columnRegion === 'start'
    ? table.getStartHeaderGroups()
    : columnRegion === 'end'
      ? table.getEndHeaderGroups()
      : table.getCenterHeaderGroups();
  // Ghost columns fill the space between the center and any right-pinned columns.
  const regionGhosts = columnRegion === 'center' ? ghosts : undefined;
  const totalWidth = getGhostedTableWidth(getRegionWidth(table, columnRegion), regionGhosts);

  return (
    <div {...restProps} className={classNames(TABLE_COLUMN_HEADERS, className)}>
      <div ref={measureRef} style={{ width: totalWidth }}>
        {headerGroups.map((headerGroup) => (
          <TableHead
            key={headerGroup.id}
            table={table}
            headerGroup={headerGroup}
            columnRegion={columnRegion}
            enableSorting={enableSorting}
            areColumnHeadersLoading={areColumnHeadersLoading}
            ghosts={regionGhosts}
          />
        ))}
      </div>
    </div>
  );
}
