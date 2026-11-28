import { Classes } from '@blueprintjs/core';
import type { VirtualItem } from '@tanstack/react-virtual';
import {
  TABLE_CELL_GHOST,
  TABLE_CELL_GHOST_ROW,
  TABLE_QUADRANT_STACK,
  rowCellIndexClass,
} from '../common/classes.ts';

const ns = Classes.getClassNamespace();

/** Match the same rendered row across quadrants when any of its cells is hovered. */
export function getRowHoverStyles({
  hoverScope,
  rowCount,
  frozenRowCount,
  virtualRows,
}: {
  hoverScope: string;
  rowCount: number;
  frozenRowCount: number;
  virtualRows?: readonly VirtualItem[];
}): string | undefined {
  const rowIndices = Array.from(
    { length: virtualRows == null ? rowCount : frozenRowCount },
    (_, rowIndex) => rowIndex,
  );
  virtualRows?.forEach(({ index }) => rowIndices.push(frozenRowCount + index));
  if (rowIndices.length === 0) {
    return undefined;
  }

  const stack = `[data-table-hover-scope=${hoverScope}]`;
  // Exclude nested stacks so their row indices are independent of this table.
  const excluded = `.${TABLE_CELL_GHOST}, .${TABLE_CELL_GHOST_ROW}, .${Classes.LOADING}, ${stack} .${TABLE_QUADRANT_STACK} *`;
  const selectors = rowIndices.map((rowIndex) => {
    const row = `.${rowCellIndexClass(rowIndex)}:not(:where(${excluded}))`;
    return `:where(${stack}:has(${row}:hover)) ${row}`;
  });

  return `@media (hover: hover) {
    ${selectors.join(',\n')} {
      --${ns}-table-row-hover-image: linear-gradient(var(--${ns}-table-row-hover-background, var(--${ns}-table-default-row-hover-background)) 0 0);
      background-image: var(--${ns}-table-row-hover-image);
    }
  }`;
}
