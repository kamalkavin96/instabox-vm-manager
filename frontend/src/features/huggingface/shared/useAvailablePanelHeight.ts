import { useLayoutEffect, useRef, useState } from 'react';

/** Fit the panel between its actual top and the visible workspace bottom. */
export function useAvailablePanelHeight(minimum = 280, enabled = true) {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | undefined>(undefined);

  useLayoutEffect(() => {
    const panel = ref.current;
    if (!panel || !enabled) return;
    let frame = 0;
    let workspace: HTMLElement | null = null;
    const ancestors: HTMLElement[] = [];
    for (let parent = panel.parentElement; parent; parent = parent.parentElement) {
      ancestors.push(parent);
    }
    const measure = () => {
      // A merely auto-sized ancestor with overflow:auto must not be treated as
      // a fixed viewport (its bottom would move when we change panel height).
      // Once a genuinely constrained scroller is found, keep it as the boundary.
      if (!workspace) {
        workspace = ancestors.find(parent =>
          parent !== document.body && parent !== document.documentElement &&
          /^(auto|scroll|overlay)$/.test(getComputedStyle(parent).overflowY) &&
          parent.scrollHeight > parent.clientHeight + 1
        ) ?? null;
      }
      const rect = panel.getBoundingClientRect();
      const viewportBottom = window.visualViewport
        ? window.visualViewport.offsetTop + window.visualViewport.height
        : window.innerHeight;
      const bounds = workspace?.getBoundingClientRect();
      const bottom = Math.min(viewportBottom, bounds?.bottom ?? viewportBottom);
      const top = Math.max(rect.top, bounds?.top ?? 0);
      const available = Math.max(minimum, Math.floor(bottom - top - 12));
      setHeight(previous => previous === available ? previous : available);
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    // Observe the surrounding layout rather than the scrolling rows themselves.
    const observer = new ResizeObserver(schedule);
    ancestors.forEach(parent => observer.observe(parent));
    observer.observe(panel);
    measure();
    window.addEventListener('resize', schedule);
    window.visualViewport?.addEventListener('resize', schedule);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', schedule);
      window.visualViewport?.removeEventListener('resize', schedule);
    };
  }, [minimum, enabled]);

  return { ref, height };
}
