// Draws the arrows of an HTML architecture diagram as SVG, anchored to the icons
// after they load. Each page calls drawEdges(EDGES):
//   [from id, side, to id, side, label, opts]  side: l | r | t | b; '\n' in label = new line
//   opts: off (shift sideways, for request/response pairs), midX / midY (elbow),
//         at: 'last' (label on the last segment), below, side: 'left', dash,
//         toY: 'from', fromY: 'to', fromYAbs / fromXAbs (pin the start to a point on a group edge)
const canvas = document.getElementById('canvas');
const svg = document.getElementById('edges');
const NS = 'http://www.w3.org/2000/svg';
const INK = '#4a535c';

// icon box for nodes, element box for groups
function box(id) {
  const el = document.getElementById(id);
  const c = canvas.getBoundingClientRect();
  let r;
  if (el.classList.contains('node')) {
    const rs = [...el.querySelectorAll('.ic img')].map(i => i.getBoundingClientRect());
    r = { left: Math.min(...rs.map(x => x.left)), right: Math.max(...rs.map(x => x.right)),
          top: Math.min(...rs.map(x => x.top)), bottom: Math.max(...rs.map(x => x.bottom)) };
  } else r = el.getBoundingClientRect();
  const full = el.getBoundingClientRect();
  return { l: r.left - c.left, r: r.right - c.left, t: r.top - c.top, b: (el.classList.contains('node') ? full.bottom : r.bottom) - c.top,
           cx: (r.left + r.right) / 2 - c.left, cy: (r.top + r.bottom) / 2 - c.top };
}
const GAP = 10;
function anchor(id, side, off = 0) {
  const b = box(id);
  const isNode = document.getElementById(id).classList.contains('node');
  const g = isNode ? GAP : 0;
  // for nodes the icon is narrow; push horizontal anchors out a little
  return { l: [b.l - g, b.cy + off], r: [b.r + g, b.cy + off], t: [b.cx + off, b.t - g], b: [b.cx + off, b.b + (isNode ? 6 : 0)] }[side];
}

const defs = document.createElementNS(NS, 'defs');
defs.innerHTML = `<marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0,0.5 L10,5 L0,9.5 z" fill="${INK}"/></marker>`;
svg.appendChild(defs);


function drawEdges(EDGES) {
window.addEventListener('load', () => {
for (const [f, fs, t, ts, label, o = {}] of EDGES) {
  let a = anchor(f, fs, o.off || 0), b = anchor(t, ts, o.off || 0);
  if (o.toY === 'from') b = [b[0], a[1]];
  if (o.fromY === 'to') a = [a[0], b[1]];
  if (o.fromYAbs) a = [a[0], o.fromYAbs];
  if (o.fromXAbs) a = [o.fromXAbs, a[1]];
  const horiz = s => s === 'l' || s === 'r';
  let pts;
  if (horiz(fs) && horiz(ts)) {
    if (Math.abs(a[1] - b[1]) < 1) pts = [a, b];
    else { const mx = o.midX ?? (a[0] + b[0]) / 2; pts = [a, [mx, a[1]], [mx, b[1]], b]; }
  } else if (!horiz(fs) && !horiz(ts)) {
    if (Math.abs(a[0] - b[0]) < 1) pts = [a, b];
    else { const my = o.midY ?? (a[1] + b[1]) / 2; pts = [a, [a[0], my], [b[0], my], b]; }
  } else if (horiz(fs)) {
    pts = [a, [b[0], a[1]], b];
  } else {
    pts = [a, [a[0], b[1]], b];
  }
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', 'M' + pts.map(p => p.map(n => n.toFixed(1)).join(',')).join(' L'));
  path.setAttribute('fill', 'none'); path.setAttribute('stroke', INK); path.setAttribute('stroke-width', '1.6');
  if (o.dash) path.setAttribute('stroke-dasharray', o.dash);
  path.setAttribute('marker-end', 'url(#ah)');
  svg.appendChild(path);

  if (label) {
    const seg = o.at === 'last' ? [pts[pts.length - 2], pts[pts.length - 1]] : (pts.length === 3 ? [pts[0], pts[1]] : pts.length === 2 ? [pts[0], pts[1]] : [pts[0], pts[1]]);
    const [p, q] = seg;
    const txt = document.createElementNS(NS, 'text');
    const lines = label.split('\n'), LH = 17;
    let x, y;
    if (Math.abs(p[1] - q[1]) < 1) {
      x = (p[0] + q[0]) / 2;
      y = o.below ? p[1] + 20 : p[1] - 9 - (lines.length - 1) * LH;
      txt.setAttribute('text-anchor', 'middle');
    } else {
      x = p[0] + (o.side === 'left' ? -10 : 10);
      y = (p[1] + q[1]) / 2 + 4 - (lines.length - 1) * LH / 2;
      txt.setAttribute('text-anchor', o.side === 'left' ? 'end' : 'start');
    }
    txt.setAttribute('x', x);
    txt.setAttribute('y', y);
    if (lines.length === 1) txt.textContent = label;
    else lines.forEach((line, i) => {
      const t = document.createElementNS(NS, 'tspan');
      t.setAttribute('x', x);
      if (i) t.setAttribute('dy', LH);
      t.textContent = line;
      txt.appendChild(t);
    });
    svg.appendChild(txt);
  }
}
});
}
