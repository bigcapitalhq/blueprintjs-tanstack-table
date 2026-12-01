import { TABLE_ROW_REORDER_TARGET } from '../common/classes.ts';

export function TableRowReorderPreview({ top = 0, height }: { top?: number; height?: number }) {
  return <div aria-hidden className={TABLE_ROW_REORDER_TARGET} style={{ top, height }} />;
}
