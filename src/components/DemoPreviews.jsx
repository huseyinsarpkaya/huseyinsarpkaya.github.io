import { useEffect, useRef, useState } from 'react';
import { whenNear } from '../lib/whenNear';
import { runPushSwap, applyOp, randomInput } from '../demos/pushswap/pushswap';
import { toRanks } from '../demos/pushswap/drawStacks';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function FractolPreview() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    let worker;
    const stop = whenNear(canvas, () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(canvas.clientWidth * dpr) || 640;
      const h = Math.round((w * 10) / 16);
      const width = 4.2;
      const height = (width * h) / w;
      worker = new Worker(new URL('../demos/fractol/fractol.worker.js', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }) => {
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').putImageData(new ImageData(data.buf, w, h), 0, 0);
        worker.terminate();
      };
      worker.postMessage({
        id: 0,
        fractal: { kind: 'julia', re: -0.38, im: -0.61 },
        view: { minRe: -width / 2, maxRe: width / 2, minIm: -height / 2, maxIm: height / 2 },
        width: w,
        height: h,
        palette: 'glow',
      });
    });
    return () => {
      stop();
      worker?.terminate();
    };
  }, []);
  return <canvas ref={ref} className="demo-card__canvas" aria-label="Julia kümesi önizlemesi" />;
}

const N = 32;
const OPS_PER_SECOND = 14;
const HL = '#4ade80';
const touched = { sa: [['a', 0], ['a', 1]], sb: [['b', 0], ['b', 1]], pa: [['a', 0]], pb: [['b', 0]], ra: [['a', -1]], rb: [['b', -1]], rra: [['a', 0]] };

function drawPreview(canvas, state, lastOp) {
  const dpr = window.devicePixelRatio || 1;
  const W = canvas.clientWidth;
  const H = canvas.clientHeight;
  if (canvas.width !== Math.round(W * dpr)) {
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);

  const pad = 18;
  const gap = 16;
  const head = 26;
  const colW = (W - pad * 2 - gap) / 2;
  const rowH = (H - pad - head - pad) / N;
  const barH = Math.max(2, rowH - 2.5);

  const hl = { a: new Set(), b: new Set() };
  for (const [s, pos] of touched[lastOp] ?? []) {
    const len = state[s].length;
    if (len) hl[s].add(pos < 0 ? len - 1 : pos);
  }

  [['a', pad], ['b', pad + colW + gap]].forEach(([s, x0]) => {
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    ctx.beginPath();
    ctx.roundRect(x0, pad, colW, H - pad * 2, 8);
    ctx.fill();
    ctx.fillStyle = '#6d6f7a';
    ctx.font = '500 10.5px "JetBrains Mono", ui-monospace, monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(`STACK ${s.toUpperCase()}`, x0 + 10, pad + 13);
    ctx.textAlign = 'right';
    ctx.fillText(String(state[s].length), x0 + colW - 10, pad + 13);
    ctx.textAlign = 'left';
    const inner = colW - 20;
    state[s].forEach((rank, i) => {
      const t = rank / (N - 1);
      const w = 6 + t * (inner - 6);
      const y = pad + head + i * rowH;
      ctx.fillStyle = hl[s].has(i) ? HL : `hsl(240 5% ${34 + t * 54}%)`;
      ctx.beginPath();
      ctx.roundRect(x0 + 10, y, w, barH, Math.min(3, barH / 2));
      ctx.fill();
    });
  });
}

export function PushSwapPreview({ hudRef }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const reduced = reducedMotion();
    let raf = 0;
    let visible = false;
    let run;
    let state;
    let step = 0;
    let carry = 0;
    let holdUntil = 0;
    let last = 0;

    const hud = (op) => {
      if (hudRef?.current) hudRef.current.textContent = `${op ?? '—'}  ·  ${step} / ${run.ops.length} hamle`;
    };
    const reset = (now = 0) => {
      run = runPushSwap(randomInput(N));
      state = { a: toRanks(run.values), b: [] };
      step = 0;
      carry = 0;
      holdUntil = now + 900;
      hud(null);
    };

    reset();
    if (reduced) for (; step < run.ops.length * 0.45; step++) applyOp(state, run.ops[step]);
    drawPreview(canvas, state, null);
    hud(null);

    const tick = (now) => {
      if (!visible) return;
      const dt = last ? now - last : 0;
      last = now;
      if (now >= holdUntil) {
        if (step < run.ops.length) {
          carry += (dt / 1000) * OPS_PER_SECOND;
          let op;
          while (carry >= 1 && step < run.ops.length) {
            applyOp(state, (op = run.ops[step++]));
            carry -= 1;
          }
          if (op) {
            drawPreview(canvas, state, op);
            hud(op);
          }
          if (step >= run.ops.length) holdUntil = now + 2200;
        } else {
          reset(now);
          drawPreview(canvas, state, null);
        }
      }
      raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && !reduced;
      cancelAnimationFrame(raf);
      last = 0;
      if (visible) raf = requestAnimationFrame(tick);
    });
    io.observe(canvas);
    const ro = new ResizeObserver(() => drawPreview(canvas, state, null));
    ro.observe(canvas);
    return () => {
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [hudRef]);
  return <canvas ref={ref} className="demo-card__canvas" aria-label="Push_swap sıralama animasyonu" />;
}

const WS_REQUESTS = [
  'GET / HTTP/1.1',
  'GET /old HTTP/1.1',
  'POST /uploads/not.txt HTTP/1.1',
  'GET /gallery/ HTTP/1.1',
  'DELETE /index.html HTTP/1.1',
  'GET /../etc/passwd HTTP/1.1',
];

export function WebservPreview() {
  const [exchanges, setExchanges] = useState([]);
  const [index, setIndex] = useState(0);
  const ref = useRef(null);

  useEffect(() => {
    let cancelled = false;
    const stop = whenNear(ref.current, async () => {
      const [{ createMiniServer }, { LOCALHOST, parseResponses }] = await Promise.all([
        import('../demos/webserv/miniEnv.js'),
        import('../demos/webserv/client.js'),
      ]);
      const server = createMiniServer();
      const out = [];
      for (const line of WS_REQUESTS) {
        const body = line.startsWith('POST') ? 'Merhaba webserv!' : '';
        const conn = server.connect(LOCALHOST, 8080);
        await conn.send(`${line}\r\nHost: localhost\r\n${body ? `Content-Length: ${body.length}\r\n` : ''}Connection: close\r\n\r\n${body}`);
        const msg = parseResponses(conn.output.join(''))[0];
        out.push({
          request: line,
          status: msg.status,
          lines: [msg.statusLine, ...msg.headers.filter(([k]) => k !== 'Set-Cookie').map(([k, v]) => `${k}: ${v}`)],
        });
      }
      if (!cancelled) setExchanges(out);
    });
    return () => {
      cancelled = true;
      stop();
    };
  }, []);

  useEffect(() => {
    if (!exchanges.length || reducedMotion()) return;
    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(ref.current);
    const id = setInterval(() => visible && setIndex((i) => (i + 1) % exchanges.length), 2800);
    return () => {
      clearInterval(id);
      io.disconnect();
    };
  }, [exchanges]);

  const ex = exchanges[index];
  return (
    <div ref={ref} className="ws-mini" aria-label="Webserv istek ve yanıt örnekleri">
      <div className="ws-mini__bar">
        <span /><span /><span />
        <em>127.0.0.1:8080</em>
      </div>
      {ex && (
        <pre key={index} className="ws-mini__body">
          <span className="ws-mini__req"><b>›</b> {ex.request}</span>
          {'\n\n'}
          {ex.lines.map((l, i) => (
            <span key={i} className={i === 0 ? `ws-mini__status ${ex.status >= 400 ? 'is-error' : ex.status >= 300 ? 'is-redirect' : 'is-ok'}` : 'ws-mini__header'} style={{ animationDelay: `${0.25 + i * 0.09}s` }}>
              {l}
              {'\n'}
            </span>
          ))}
        </pre>
      )}
    </div>
  );
}
