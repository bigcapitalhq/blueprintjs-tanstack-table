import { TABLE_AUTO_HEIGHT_STICKY_HEADER, TABLE_QUADRANT_STACK } from './classes.ts';

/** The sticky header can move independently of the main body in auto-height mode. */
export function getStickyHeaderRect(viewport: HTMLElement): DOMRect | undefined {
  return viewport
    .closest(`.${TABLE_QUADRANT_STACK}`)
    ?.querySelector(`:scope > .${TABLE_AUTO_HEIGHT_STICKY_HEADER}`)
    ?.getBoundingClientRect();
}

/** Returns the nearest ancestor that scrolls, or null when the document scrolls. */
export function getVerticalScrollParent(element: HTMLElement): HTMLElement | null {
  for (let parent = element.parentElement; parent != null; parent = parent.parentElement) {
    const { overflowY } = getComputedStyle(parent);
    if (
      (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') &&
      parent.scrollHeight > parent.clientHeight
    ) {
      return parent;
    }
  }
  return null;
}

export function scrollVerticallyBy(scrollParent: HTMLElement | null, delta: number): void {
  if (Math.abs(delta) < 1) {
    return;
  }
  if (scrollParent != null) {
    scrollParent.scrollTop += delta;
  } else {
    window.scrollBy(0, delta);
  }
}
