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

const NS = 'http://www.w3.org/2000/svg';
/** Draw a lasting path through waypoints: teal where the packet arrived, red where it died. */
export function trail(layer, pts, ok, ms = 450) {
  const l = document.createElementNS(NS, 'polyline');
  l.setAttribute('points', pts.map((q) => `${q.x},${q.y}`).join(' '));
  l.setAttribute('pathLength', '1');
  l.setAttribute('class', 'trail ' + (ok ? 'ok' : 'bad'));
  l.style.setProperty('--d', ms + 'ms');
  layer.append(l);
}
/** One expanding ring at a point: the result of the test lands here. */
export function ring(layer, pt, ok) {
  const c = document.createElementNS(NS, 'circle');
  c.setAttribute('cx', pt.x); c.setAttribute('cy', pt.y); c.setAttribute('r', 18);
  c.setAttribute('class', 'ring ' + (ok ? 'ok' : 'bad'));
  c.addEventListener('animationend', () => c.remove());
  layer.append(c);
}
/** Count a number up to its value; instant under reduced motion. */
export function countUp(el, to, ms = 700) {
  if (reduced || to <= 0) { el.textContent = to; return; }
  const t0 = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - t, 4);
    el.textContent = Math.round(to * e);
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
