import { useEffect, useRef, useState } from 'react';

export function useFractalRenderer(canvasRef, fractal, view, size, palette) {
  const workerRef = useRef(null);
  const busy = useRef(false);
  const queued = useRef(null);
  const [ms, setMs] = useState(null);

  useEffect(() => {
    const worker = new Worker(new URL('./fractol.worker.js', import.meta.url), { type: 'module' });
    busy.current = false;
    queued.current = null;
    worker.onmessage = ({ data }) => {
      const canvas = canvasRef.current;
      if (canvas) {
        if (canvas.width !== data.size) {
          canvas.width = data.size;
          canvas.height = data.size;
        }
        canvas.getContext('2d').putImageData(new ImageData(data.buf, data.size, data.size), 0, 0);
      }
      setMs(data.ms);
      busy.current = false;
      if (queued.current) {
        const next = queued.current;
        queued.current = null;
        busy.current = true;
        worker.postMessage(next);
      }
    };
    workerRef.current = worker;
    return () => worker.terminate();
  }, [canvasRef]);

  useEffect(() => {
    if (!fractal) return;
    const msg = { id: Date.now(), fractal, view, size, palette };
    if (busy.current) queued.current = msg;
    else {
      busy.current = true;
      workerRef.current.postMessage(msg);
    }
  }, [fractal, view, size, palette]);

  return ms;
}
