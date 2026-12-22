const palettes = new Map();

function palette(n) {
  if (!palettes.has(n)) {
    const colors = [];
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 1 : i / (n - 1);
      const l = Math.round(30 + t * 58);
      colors.push(`hsl(240 6% ${l}%)`);
    }
    palettes.set(n, colors);
  }
  return palettes.get(n);
}

const touched = {
  sa: [['a', 0], ['a', 1]],
  sb: [['b', 0], ['b', 1]],
  pa: [['a', 0]],
  pb: [['b', 0]],
  ra: [['a', -1]],
  rb: [['b', -1]],
  rra: [['a', 0]],
  rrb: [['b', 0]],
};

const HIGHLIGHT = '#4ade80';

export function drawStacks(canvas, state, n, lastOp, { labels = true } = {}) {
  const dpr = window.devicePixelRatio || 1;
  const cssW = canvas.clientWidth;
  const cssH = canvas.clientHeight;
  if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);

  const gap = 14;
  const top = labels ? 22 : 0;
  const colW = (cssW - gap) / 2;
  const rowH = (cssH - top) / Math.max(n, 1);
  const barH = rowH > 3 ? rowH - 1 : rowH;
  const colors = palette(n);

  const hl = { a: new Set(), b: new Set() };
  for (const [stack, pos] of touched[lastOp] ?? []) {
    const len = state[stack].length;
    if (len) hl[stack].add(pos < 0 ? len - 1 : pos);
  }

  for (const [stack, x0] of [['a', 0], ['b', colW + gap]]) {
    const items = state[stack];
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    ctx.fillRect(x0, top, colW, cssH - top);
    for (let i = 0; i < items.length; i++) {
      const rank = items[i];
      const w = Math.max(2, ((rank + 1) / n) * colW);
      ctx.fillStyle = hl[stack].has(i) ? HIGHLIGHT : colors[rank];
      ctx.fillRect(x0, top + i * rowH, w, barH);
    }
    if (labels) {
      ctx.fillStyle = '#888b97';
      ctx.font = '500 11px "JetBrains Mono", ui-monospace, monospace';
      ctx.textBaseline = 'top';
      ctx.fillText(`${stack.toUpperCase()}  ·  ${items.length}`, x0, 4);
    }
  }
}

export function toRanks(values) {
  const sorted = [...values].sort((x, y) => x - y);
  const index = new Map(sorted.map((v, i) => [v, i]));
  return values.map((v) => index.get(v));
}
