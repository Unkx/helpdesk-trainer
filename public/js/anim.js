export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const sleep = (ms) => new Promise((r) => setTimeout(r, reduced ? Math.min(ms, 30) : ms));

/** Move an SVG element (transform=translate) along waypoints [{x,y}...]. */
export function moveAlong(el, pts, msPerHop = 550) {
  return new Promise((resolve) => {
    const set = (p) => el.setAttribute('transform', `translate(${p.x} ${p.y})`);
    set(pts[0]);
    if (reduced || pts.length < 2) { set(pts[pts.length - 1]); return resolve(); }
    let seg = 0, t0 = performance.now();
    const ease = (t) => t * t * (3 - 2 * t);
    function frame(now) {
      const t = Math.min(1, (now - t0) / msPerHop);
      const a = pts[seg], b = pts[seg + 1], k = ease(t);
      set({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
      if (t < 1) return requestAnimationFrame(frame);
      seg++; t0 = now;
      if (seg >= pts.length - 1) return resolve();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
}
