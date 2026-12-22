import { render } from './fractol';

self.onmessage = ({ data }) => {
  const { id, fractal, view, size, width = size, height = size, palette } = data;
  const t0 = performance.now();
  const buf = new Uint8ClampedArray(width * height * 4);
  render(buf, fractal, view, width, height, palette);
  self.postMessage({ id, size, width, height, buf, ms: performance.now() - t0 }, [buf.buffer]);
};
