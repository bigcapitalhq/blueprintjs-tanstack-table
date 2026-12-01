import { createContext, type PointerEvent } from 'react';

export type RowReorderContextValue = {
  canReorder: (rowIndex: number) => boolean;
  start: (rowIndex: number, event: PointerEvent<HTMLButtonElement>) => void;
  move: (rowIndex: number, direction: -1 | 1, handle: HTMLButtonElement) => void;
  targetRowIndex: number | undefined;
};

export const TableRowReorderContext = createContext<RowReorderContextValue | undefined>(undefined);
