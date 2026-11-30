import { useVirtualizer, type Rect, type Virtualizer } from '@tanstack/react-virtual';
import { useLayoutEffect, useMemo, type MutableRefObject } from 'react';
import type { BP_RowData, BP_TableInstance } from '../types.ts';

export const DEFAULT_OVERSCAN_ROW_COUNT = 5;

export type BP_RowVirtualizer = Virtualizer<HTMLDivElement, HTMLDivElement>;

export type RowVirtualizerOptions<TData extends BP_RowData> = {
  table: BP_TableInstance<TData>;
  /** Effective height of the column-header area above the scrollable body. */
  columnHeaderHeight: number;
  /** Number of frozen rows rendered above the scrollable body. */
  frozenRowCount: number;
  /** Resolved height of the frozen rows rendered above the scrollable body. */
  frozenRowsHeight: number;
  /** Resolved height of the row at the given absolute index (used to estimate item sizes). */
  getRowHeight: (index: number) => number;
  scrollContainerRef: MutableRefObject<HTMLDivElement | null>;
  enableRowVirtualization: boolean;
  /** Whether the table grows with its rows and scrolls the page vertically. */
  autoHeight?: boolean;
  overscanRowCount: number;
};

/**
 * Observers for auto-height mode. The table no longer scrolls vertically on
 * its own, so the row virtualizer is fed the page scroll position instead:
 * `scrollMargin` puts measurements in the table's content coordinate space,
 * and shifting them by the viewport's top edge (which is what
 * `getBoundingClientRect().top` gives us) yields the rows currently in view.
 */
function useAutoHeightVirtualizerObservers(
  scrollContainerRef: MutableRefObject<HTMLDivElement | null>,
  enabled: boolean,
) {
  return useMemo(() => {
    if (!enabled) {
      return undefined;
    }

    const observeRect = (
      _instance: Virtualizer<HTMLDivElement, HTMLDivElement>,
      callback: (rect: Rect) => void,
    ) => {
      const notify = () => {
        const element = scrollContainerRef.current;
        if (element == null) {
          return;
        }
        callback({ height: window.innerHeight, width: element.clientWidth });
      };
      notify();

      const resizeObserver = new ResizeObserver(notify);
      resizeObserver.observe(document.documentElement);
      if (document.body != null) {
        resizeObserver.observe(document.body);
      }
      window.addEventListener('resize', notify);

      return () => {
        resizeObserver.disconnect();
        window.removeEventListener('resize', notify);
      };
    };

    const observeOffset = (
      _instance: Virtualizer<HTMLDivElement, HTMLDivElement>,
      callback: (offset: number, isScrolling: boolean) => void,
    ) => {
      const notify = () => {
        const element = scrollContainerRef.current;
        if (element == null) {
          return;
        }
        // The scroll container's top edge is the table content's y-origin, so
        // the viewport top in that space is the negated viewport offset.
        callback(-element.getBoundingClientRect().top, false);
      };
      notify();

      // Capture catches scroll events from any scrolling ancestor, including
      // the document and overflow containers between the table and the root.
      window.addEventListener('scroll', notify, true);
      window.addEventListener('resize', notify);

      return () => {
        window.removeEventListener('scroll', notify, true);
        window.removeEventListener('resize', notify);
      };
    };

    return { observeOffset, observeRect };
  }, [enabled, scrollContainerRef]);
}

/**
 * Virtualizes the scrollable ("center") rows only. Frozen rows are always
 * rendered (they are expected to be few) and are excluded from the virtualizer,
 * so virtual item indices are offsets into the center rows; callers map them to
 * absolute row indices with `getFrozenRowCount`.
 */
export function useRowVirtualizer<TData extends BP_RowData>({
  table,
  columnHeaderHeight,
  frozenRowCount,
  frozenRowsHeight,
  getRowHeight,
  scrollContainerRef,
  enableRowVirtualization,
  autoHeight = false,
  overscanRowCount,
}: RowVirtualizerOptions<TData>): BP_RowVirtualizer | undefined {
  const centerRowCount = Math.max(0, table.getRowModel().rows.length - frozenRowCount);
  const autoHeightObservers = useAutoHeightVirtualizerObservers(
    scrollContainerRef,
    enableRowVirtualization && autoHeight,
  );

  const virtualizer = useVirtualizer<HTMLDivElement, HTMLDivElement>({
    count: centerRowCount,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: (index) => getRowHeight(frozenRowCount + index),
    overscan: overscanRowCount,
    /**
     * The scrollable body sits below the column-header area and the frozen
     * rows inside the shared scroll container; this offset aligns virtual item
     * offsets with the absolute positioning used by body cells.
     */
    scrollMargin: columnHeaderHeight + frozenRowsHeight,
    enabled: enableRowVirtualization,
    ...(autoHeightObservers
      ? {
          observeElementOffset: autoHeightObservers.observeOffset,
          observeElementRect: autoHeightObservers.observeRect,
        }
      : {}),
  });

  // Changing `estimateSize` alone does not invalidate the virtualizer's
  // memoized measurements, so item offsets would lag behind live row height
  // changes (e.g. during a resize drag) and frozen row count changes. Bump the
  // measurement cache whenever those change.
  useLayoutEffect(() => {
    virtualizer.measure();
  }, [frozenRowCount, getRowHeight, virtualizer]);

  return enableRowVirtualization ? virtualizer : undefined;
}
