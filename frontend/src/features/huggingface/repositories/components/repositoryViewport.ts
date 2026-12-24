/**
 * Measure the route's available height from the resource tab bar, not from the
 * page header. The panel is independently scrollable; the outer route only
 * scrolls between the resource details and tab-aligned coding workspace.
 */
export function attachRepositoryViewport(panel: HTMLElement, onFocused: (value: boolean) => void) {
  const anchor = panel.closest<HTMLElement>('[data-slot="tabs"]') ?? panel;
  const ancestors: HTMLElement[] = [];
  for (let node = panel.parentElement; node; node = node.parentElement) ancestors.push(node);
  const scroller = ancestors.find(node =>
    node !== document.body && node !== document.documentElement &&
    /^(auto|scroll|overlay)$/.test(getComputedStyle(node).overflowY) &&
    node.clientHeight > 0
  ) ?? document.scrollingElement as HTMLElement | null;
  if (!scroller) return { focus() {}, showDetails() {}, dispose() {} };
  const documentScroll = scroller === document.scrollingElement;
  const originalScroll = scroller.scrollTop;
  const originalHeight = panel.style.height;
  let focused = false;
  let frame = 0;
  let disposed = false;

  const dimensions = () => {
    const css = getComputedStyle(scroller);
    const pt = parseFloat(css.paddingTop) || 0;
    const pb = parseFloat(css.paddingBottom) || 0;
    const vv = window.visualViewport;
    const viewportTop = vv?.offsetTop ?? 0;
    const viewportBottom = viewportTop + (vv?.height ?? window.innerHeight);
    const box = scroller.getBoundingClientRect();
    const top = documentScroll ? viewportTop + pt
      : Math.max(viewportTop, box.top + scroller.clientTop + pt);
    const bottom = documentScroll ? viewportBottom - pb
      : Math.min(viewportBottom, box.top + scroller.clientTop + scroller.clientHeight - pb);
    return { top, bottom };
  };

  const measure = () => {
    const {top, bottom} = dimensions();
    // Both rects move equally during route scrolling. This difference is stable.
    const tabAndGap = Math.max(0, panel.getBoundingClientRect().top - anchor.getBoundingClientRect().top);
    const height = Math.max(300, Math.floor(bottom - top - tabAndGap));
    if (panel.style.height !== height + 'px') panel.style.height = height + 'px';
  };

  const updateFocused = () => {
    const delta = anchor.getBoundingClientRect().top - dimensions().top;
    const next = Math.abs(delta) <= 3;
    if (next !== focused) { focused = next; onFocused(next); }
  };

  const focus = () => {
    if (disposed || !panel.isConnected) return;
    measure(); // Synchronous measured height, so scroll target is not clamped to the old small panel.
    const target = Math.max(0, scroller.scrollTop + anchor.getBoundingClientRect().top - dimensions().top);
    if (Math.abs(scroller.scrollTop - target) > 1) scroller.scrollTop = target;
    updateFocused();
  };

  const showDetails = () => {
    if (disposed) return;
    scroller.scrollTop = 0;
    updateFocused();
  };

  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (disposed || !panel.isConnected) return;
      const wasFocused = focused;
      measure();
      if (wasFocused) focus();
      else updateFocused();
    });
  };

  const scrollTarget = documentScroll ? window : scroller;
  scrollTarget.addEventListener('scroll', updateFocused, {passive: true});
  window.addEventListener('resize', schedule);
  window.visualViewport?.addEventListener('resize', schedule);
  const observer = new ResizeObserver(schedule);
  observer.observe(panel);
  if (anchor !== panel) observer.observe(anchor);
  if (!documentScroll) observer.observe(scroller);
  // Measure and align immediately on entry rather than waiting for a scroll event.
  focus();

  return {
    focus,
    showDetails,
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      scrollTarget.removeEventListener('scroll', updateFocused);
      window.removeEventListener('resize', schedule);
      window.visualViewport?.removeEventListener('resize', schedule);
      panel.style.height = originalHeight;
      if (focused && scroller.isConnected) scroller.scrollTop = originalScroll;
    },
  };
}
