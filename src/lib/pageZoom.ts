// Owner, 2026-11-28: on wide screens the whole app is drawn at 90 % (CSS `zoom: 0.9` on the root,
// src/styles/global.css), the way it looked at 90 % browser zoom. Measurements from the browser
// (getBoundingClientRect, pointer positions, the window size) are in screen pixels, but sizes
// written back into CSS are zoomed once more; these helpers turn screen pixels into CSS pixels.

/** The root's CSS zoom: 0.9 on wide screens, 1 elsewhere (and in tests). */
export function pageZoom(): number {
  if (typeof window === 'undefined' || typeof getComputedStyle !== 'function') return 1;
  const zoom = parseFloat(getComputedStyle(document.documentElement).zoom);
  return Number.isFinite(zoom) && zoom > 0 ? zoom : 1;
}

/** An element's box in CSS pixels (getBoundingClientRect divided by the page zoom). */
export function cssRect(el: Element): { left: number; top: number; width: number; height: number } {
  const r = el.getBoundingClientRect();
  const z = pageZoom();
  return { left: r.left / z, top: r.top / z, width: r.width / z, height: r.height / z };
}

/** The window's size in CSS pixels. */
export function viewportCss(): { width: number; height: number } {
  const z = pageZoom();
  return { width: window.innerWidth / z, height: window.innerHeight / z };
}
