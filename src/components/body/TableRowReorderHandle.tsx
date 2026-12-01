import { Icon } from '@blueprintjs/core';
import { useContext } from 'react';
import { TABLE_ROW_REORDER_HANDLE } from '../common/classes.ts';
import { TableRowReorderContext } from './table-row-reorder-context.ts';

export function TableRowReorderHandle({ rowIndex }: { rowIndex: number }) {
  const reorder = useContext(TableRowReorderContext);

  return (
    <button
      type="button"
      className={TABLE_ROW_REORDER_HANDLE}
      aria-label={`Reorder row ${rowIndex + 1}`}
      aria-keyshortcuts="ArrowUp ArrowDown"
      title="Drag to reorder, or use the Up and Down arrow keys"
      onMouseDown={(event) => event.stopPropagation()}
      onPointerDown={(event) => reorder?.start(rowIndex, event)}
      onKeyDown={(event) => {
        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
          event.preventDefault();
          event.stopPropagation();
          reorder?.move(rowIndex, event.key === 'ArrowUp' ? -1 : 1, event.currentTarget);
        }
      }}
    >
      <Icon icon="drag-handle-vertical" size={12} aria-hidden />
    </button>
  );
}
