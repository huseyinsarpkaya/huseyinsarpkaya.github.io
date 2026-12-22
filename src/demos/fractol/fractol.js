export const WIDTH = 400;
export const HEIGHT = 400;
export const MAX_ITER = 200;

export function color(iter) {
  const red = (iter * 9) % 256;
  const green = (iter * 7) % 256;
  const blue = (iter * 14) % 256;
  return (red << 16) | (green << 8) | blue;
}

export function mandelbrotIter(v, x, y, w = WIDTH, h = HEIGHT) {
  const cRe = v.minRe + (x / w) * (v.maxRe - v.minRe);
  const cIm = v.minIm + (y / h) * (v.maxIm - v.minIm);
  let zRe = 0;
  let zIm = 0;
  let iter = 0;
  while (zRe * zRe + zIm * zIm <= 4 && iter < MAX_ITER) {
    const tmp = zRe * zRe - zIm * zIm + cRe;
    zIm = 2 * zRe * zIm + cIm;
    zRe = tmp;
    iter++;
  }
  return iter;
}

export function juliaIter(v, x, y, re, im, w = WIDTH, h = HEIGHT) {
  let zRe = v.minRe + (x / w) * (v.maxRe - v.minRe);
  let zIm = v.minIm + (y / h) * (v.maxIm - v.minIm);
  let iter = 0;
  while (zRe * zRe + zIm * zIm <= 4 && iter < MAX_ITER) {
    const tmp = zRe * zRe - zIm * zIm + re;
    zIm = 2 * zRe * zIm + im;
    zRe = tmp;
    iter++;
  }
  return iter;
}

export function initialView() {
  return { minRe: -2.0, maxRe: 2.0, minIm: -2.0, maxIm: 2.0 };
}

export function zoomAt(v, x, y, button, w = WIDTH, h = HEIGHT) {
  const mouseRe = v.minRe + ((v.maxRe - v.minRe) * x) / w;
  const mouseIm = v.minIm + ((v.maxIm - v.minIm) * y) / h;
  let factor;
  if (button === 4) factor = 0.95;
  else if (button === 5) factor = 1.1;
  else return v;
  return {
    minRe: mouseRe + (v.minRe - mouseRe) * factor,
    maxRe: mouseRe + (v.maxRe - mouseRe) * factor,
    minIm: mouseIm + (v.minIm - mouseIm) * factor,
    maxIm: mouseIm + (v.maxIm - mouseIm) * factor,
  };
}

export function panByKey(v, key) {
  const d = { ...v };
  if (key === 'ArrowRight') { d.maxRe += 0.05; d.minRe += 0.05; }
  else if (key === 'ArrowLeft') { d.maxRe -= 0.05; d.minRe -= 0.05; }
  else if (key === 'ArrowUp') { d.maxIm -= 0.05; d.minIm -= 0.05; }
  else if (key === 'ArrowDown') { d.maxIm += 0.05; d.minIm += 0.05; }
  else return v;
  return d;
}

export function ftAtod(str) {
  let i = 0;
  let sign = 1;
  while (str[i] === ' ' || str[i] === '\t') i++;
  if (str[i] === '-') { sign = -1; i++; }
  else if (str[i] === '+') i++;
  if (i >= str.length) return null;
  let result = 0.0;
  while (str[i] >= '0' && str[i] <= '9') {
    result = result * 10.0 + (str.charCodeAt(i) - 48);
    i++;
  }
  if (str[i] === '.' && !(str[i + 1] >= '0' && str[i + 1] <= '9')) return null;
  let fraction = 0.0;
  if (str[i] === '.') {
    i++;
    let divisor = 10.0;
    while (str[i] >= '0' && str[i] <= '9') {
      fraction += (str.charCodeAt(i) - 48) / divisor;
      divisor *= 10.0;
      i++;
    }
  }
  if (i < str.length) return null;
  return sign * (result + fraction);
}

export function parseCommand(line) {
  const argv = line.trim().split(/\s+/);
  if (argv[0] === './fractol') argv.shift();
  if (argv.length === 1 && argv[0] === 'Mandelbrot') return { kind: 'mandelbrot' };
  if (argv.length === 3 && argv[0] === 'Julia') {
    const re = ftAtod(argv[1]);
    const im = ftAtod(argv[2]);
    if (re === null || im === null) return null;
    return { kind: 'julia', re, im };
  }
  return null;
}

const SMOOTH_BAILOUT = 256;

function smoothIter(zRe, zIm, cRe, cIm) {
  let iter = 0;
  while (zRe * zRe + zIm * zIm <= SMOOTH_BAILOUT && iter < MAX_ITER) {
    const tmp = zRe * zRe - zIm * zIm + cRe;
    zIm = 2 * zRe * zIm + cIm;
    zRe = tmp;
    iter++;
  }
  if (iter >= MAX_ITER) return -1;
  return iter + 1 - Math.log2(Math.log(Math.sqrt(zRe * zRe + zIm * zIm)));
}

const GLOW_STOPS = [
  [0, [0, 1, 6]],
  [0.5, [4, 8, 50]],
  [0.7, [22, 44, 215]],
  [0.84, [80, 120, 255]],
  [0.94, [190, 210, 255]],
  [1, [255, 255, 255]],
];
const GLOW_INSIDE = [255, 255, 255];
const LUT_SIZE = 1024;
const GLOW_LUT = (() => {
  const lut = new Uint8ClampedArray(LUT_SIZE * 3);
  for (let i = 0; i < LUT_SIZE; i++) {
    const t = i / (LUT_SIZE - 1);
    let k = 1;
    while (t > GLOW_STOPS[k][0]) k++;
    const [a, ca] = GLOW_STOPS[k - 1];
    const [b, cb] = GLOW_STOPS[k];
    const f = (t - a) / (b - a);
    for (let j = 0; j < 3; j++) lut[i * 3 + j] = ca[j] + (cb[j] - ca[j]) * f;
  }
  return lut;
})();
const LOG_MAX = Math.log(MAX_ITER);

function glowColor(buf, p, mu) {
  if (mu < 0) {
    buf[p] = GLOW_INSIDE[0];
    buf[p + 1] = GLOW_INSIDE[1];
    buf[p + 2] = GLOW_INSIDE[2];
    return;
  }
  const t = Math.min(1, Math.max(0, Math.log(Math.max(mu, 1)) / LOG_MAX));
  const i = Math.round(t * (LUT_SIZE - 1)) * 3;
  buf[p] = GLOW_LUT[i];
  buf[p + 1] = GLOW_LUT[i + 1];
  buf[p + 2] = GLOW_LUT[i + 2];
}

export function render(buf, fractal, v, w = WIDTH, h = HEIGHT, palette = 'original') {
  const isJulia = fractal.kind === 'julia';
  const glow = palette === 'glow';
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4;
      buf[p + 3] = 255;
      if (glow) {
        const re = v.minRe + (x / w) * (v.maxRe - v.minRe);
        const im = v.minIm + (y / h) * (v.maxIm - v.minIm);
        glowColor(buf, p, isJulia ? smoothIter(re, im, fractal.re, fractal.im) : smoothIter(0, 0, re, im));
        continue;
      }
      const iter = isJulia
        ? juliaIter(v, x, y, fractal.re, fractal.im, w, h)
        : mandelbrotIter(v, x, y, w, h);
      const c = color(iter);
      buf[p] = (c >> 16) & 255;
      buf[p + 1] = (c >> 8) & 255;
      buf[p + 2] = c & 255;
    }
  }
}
