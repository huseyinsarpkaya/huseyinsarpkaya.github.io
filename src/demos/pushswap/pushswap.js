const INT_MAX = 2147483647;
const INT_MIN = -2147483648;

function sa(s) {
  const tmp = s.a[0];
  s.a[0] = s.a[1];
  s.a[1] = tmp;
  s.ops.push('sa');
}

function sb(s) {
  const tmp = s.b[0];
  s.b[0] = s.b[1];
  s.b[1] = tmp;
  s.ops.push('sb');
}

function ra(s) {
  s.a.push(s.a.shift());
  s.ops.push('ra');
}

function rb(s) {
  s.b.push(s.b.shift());
  s.ops.push('rb');
}

function rra(s) {
  s.a.unshift(s.a.pop());
  s.ops.push('rra');
}

function pa(s) {
  if (s.b.length > 0) {
    s.a.unshift(s.b.shift());
    s.ops.push('pa');
  }
}

function pb(s) {
  if (s.a.length > 0) {
    s.b.unshift(s.a.shift());
    s.ops.push('pb');
  }
}

function ftEvenControl(a) {
  for (let i = 0; i < a.length - 1; i++)
    for (let j = i + 1; j < a.length; j++)
      if (a[i] === a[j]) return true;
  return false;
}

function ftBitControl(s) {
  let size = s.a.length;
  let i = 0;
  while (size > 1) {
    size = Math.trunc(size / 2);
    i++;
  }
  return i;
}

function ftOrderControl(s) {
  for (let i = 0; i < s.a.length - 1; i++)
    for (let j = i + 1; j < s.a.length; j++)
      if (s.a[i] > s.a[j]) return false;
  return true;
}

function ftIsNumber(argv) {
  for (const arg of argv) {
    for (let j = 0; j < arg.length; j++) {
      if ((arg[j] === '-' || arg[j] === '+') && j === 0) continue;
      if (arg[j] < '0' || arg[j] > '9') return false;
    }
  }
  return true;
}

function ftSpaceControl(str) {
  if (str.length === 0) return false;
  for (const ch of str) if (ch !== ' ') return false;
  return true;
}

function ftAtoi(str) {
  let i = 0;
  let sign = 1;
  let result = 0n;
  while ((str.charCodeAt(i) >= 9 && str.charCodeAt(i) <= 13) || str[i] === ' ') i++;
  if (str[i] === '+' || str[i] === '-') {
    if (str[i] === '-') sign = -1;
    i++;
  }
  while (str[i] >= '0' && str[i] <= '9') {
    result = result * 10n + BigInt(str.charCodeAt(i) - 48);
    i++;
  }
  return sign < 0 ? -result : result;
}

function ftSplit(s, c) {
  return s.split(c).filter((w) => w.length > 0);
}

function ftThreeSortA(s) {
  const a = s.a;
  if (a.length <= 2 && a[0] > a[1]) sa(s);
  else if (a[0] > a[1] && a[0] < a[2] && a[1] < a[2]) sa(s);
  else if (a[0] < a[1] && a[0] > a[2] && a[1] > a[2]) rra(s);
  else if (a[0] > a[1] && a[0] > a[2] && a[1] < a[2]) ra(s);
  else if (a[0] > a[1] && a[0] > a[2] && a[1] > a[2]) {
    sa(s);
    rra(s);
  } else if (a[0] < a[1] && a[0] < a[2] && a[1] > a[2]) {
    rra(s);
    sa(s);
  }
}

function sortedCopy(a) {
  return [...a].sort((x, y) => x - y);
}

function sortFour(s) {
  const pivot = sortedCopy(s.a)[1];
  let len = s.a.length;
  while (len >= 3) {
    if (s.a[0] <= pivot) {
      pb(s);
      len--;
    } else ra(s);
  }
  if (s.a[0] > s.a[1]) sa(s);
  if (s.b[0] < s.b[1]) sb(s);
  pa(s);
  pa(s);
}

function sortFive(s) {
  const pivot = sortedCopy(s.a)[2];
  let len = s.a.length;
  while (len > 3) {
    if (s.a[0] < pivot) {
      pb(s);
      len--;
    } else ra(s);
  }
  ftThreeSortA(s);
  if (s.b[0] < s.b[1]) sb(s);
  pa(s);
  pa(s);
}

function ftNumberSort(s) {
  const sorted = sortedCopy(s.a);
  s.a = s.a.map((v) => sorted.indexOf(v));
}

function ftRadixB(s, i, bSize, maxBit) {
  while (bSize-- && i <= maxBit) {
    if (((s.b[0] >> i) & 1) === 0) rb(s);
    else pa(s);
  }
}

function ftRadixA(s, i) {
  if (ftOrderControl(s)) return;
  if (((s.a[0] >> i) & 1) === 0) pb(s);
  else ra(s);
}

function ftRadixSort(s) {
  let i = 0;
  while (i <= s.maxBit) {
    const size = s.a.length;
    for (let j = 0; j < size; j++) ftRadixA(s, i);
    i++;
    ftRadixB(s, i, s.b.length, s.maxBit);
  }
  while (s.b.length) pa(s);
}

function ftSizeSort(s) {
  if (s.a.length <= 3) return ftThreeSortA(s);
  if (s.a.length === 4) return sortFour(s);
  if (s.a.length === 5) return sortFive(s);
  ftNumberSort(s);
  s.maxBit = ftBitControl(s);
  ftRadixSort(s);
}

export function runPushSwap(input) {
  if (ftSpaceControl(input)) return { error: true };
  const argv = ftSplit(input, ' ');
  if (argv.length === 0) return { values: [], ops: [] };
  if (!ftIsNumber(argv)) return { error: true };

  const values = [];
  for (const arg of argv) {
    const value = ftAtoi(arg);
    if (value === 0n && arg[0] === '-') return { error: true };
    if (value > INT_MAX || value < INT_MIN) return { error: true };
    values.push(Number(value));
  }
  if (ftEvenControl(values)) return { error: true };

  const s = { a: [...values], b: [], ops: [], maxBit: 0 };
  if (!ftOrderControl(s)) ftSizeSort(s);
  return { values, ops: s.ops };
}

export function applyOp(state, op) {
  const { a, b } = state;
  switch (op) {
    case 'sa': [a[0], a[1]] = [a[1], a[0]]; break;
    case 'sb': [b[0], b[1]] = [b[1], b[0]]; break;
    case 'ra': a.push(a.shift()); break;
    case 'rb': b.push(b.shift()); break;
    case 'rra': a.unshift(a.pop()); break;
    case 'rrb': b.unshift(b.pop()); break;
    case 'pa': if (b.length) a.unshift(b.shift()); break;
    case 'pb': if (a.length) b.unshift(a.shift()); break;
  }
}

export const inverseOp = { sa: 'sa', sb: 'sb', ra: 'rra', rra: 'ra', rb: 'rrb', pa: 'pb', pb: 'pa' };

export function randomInput(count, range = Math.max(count * 4, 50)) {
  const set = new Set();
  while (set.size < count) set.add(Math.floor(Math.random() * (2 * range + 1)) - range);
  return [...set].join(' ');
}
