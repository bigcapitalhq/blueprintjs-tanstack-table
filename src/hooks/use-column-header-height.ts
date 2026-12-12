import { useLayoutEffect, useState, type RefCallback } from 'react';
import { DEFAULT_COLUMN_HEADER_HEIGHT } from '../components/common/dimensions.ts';
import type { ColumnRegion } from '../components/common/pinning.ts';

export type ColumnHeaderHeightOptions = {
  /** Minimum height for the column-header area (the `columnHeaderHeight` prop). */
  minHeight: number;
  /** Number of header rows, used for the pre-measurement estimate. */
  headerRowCount: number;
};

export type ColumnHeaderHeightResult = {
  /** Measure the natural height of the header rows in each mounted region. */
  refs: Record<ColumnRegion, RefCallback<HTMLDivElement>>;
  /** Effective height of the column-header area. */
  height: number;
};

/**
 * Resolves the effective height of the column-header area.
 *
 * Column headers can be taller than a single row (grouped columns render
 * additional header rows, and custom header content can grow a row), so the
 * rendered height is measured with a `ResizeObserver` and used as the source of
 * truth for layout. Until the first measurement, an estimate of
 * `headerRowCount * DEFAULT_COLUMN_HEADER_HEIGHT` keeps the layout stable, and
 * the `minHeight` prop continues to act as a floor.
 */
export function useColumnHeaderHeight({
  minHeight,
  headerRowCount,
}: ColumnHeaderHeightOptions): ColumnHeaderHeightResult {
  const [start, setStart] = useState<HTMLDivElement | null>(null);
  const [center, setCenter] = useState<HTMLDivElement | null>(null);
  const [end, setEnd] = useState<HTMLDivElement | null>(null);
  const [measuredHeight, setMeasuredHeight] = useState(minHeight);

  useLayoutEffect(() => {
    const headers = [start, center, end].filter((header): header is HTMLDivElement => header != null);
    if (headers.length === 0) return;
    const measure = () => {
      setMeasuredHeight(Math.max(...headers.map(header => header.getBoundingClientRect().height)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    headers.forEach(header => observer.observe(header));
    return () => observer.disconnect();
  }, [start, center, end]);

  const estimatedHeight = Math.max(0, headerRowCount) * DEFAULT_COLUMN_HEADER_HEIGHT;
  return {
    refs: { start: setStart, center: setCenter, end: setEnd },
    height: Math.max(minHeight, estimatedHeight, measuredHeight),
  };
}
