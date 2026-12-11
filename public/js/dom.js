export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(kid));
  return el;
}
const SVG = 'http://www.w3.org/2000/svg';
/** Build SVG from a trusted static string (never user data). */
export function svg(markup, attrs = {}) {
  const t = document.createElementNS(SVG, 'svg');
  for (const [k, v] of Object.entries(attrs)) t.setAttribute(k, v);
  t.innerHTML = markup;
  return t;
}
