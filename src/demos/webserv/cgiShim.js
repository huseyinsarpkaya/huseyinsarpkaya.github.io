import { binToBytes, bytesToBin, utf8ToBin } from './http.js';

class Buf extends Uint8Array {
  toString() {
    return new TextDecoder().decode(this);
  }
}

class Exit extends Error {
  constructor(code) {
    super('exit');
    this.code = code;
  }
}

export function runNodeScript(source, envPairs, bodyBin) {
  let output = '';
  let flowing = null;
  const listeners = {};
  const emit = (event, ...args) => (listeners[event] ?? []).slice().forEach((fn) => fn(...args));

  const stdin = {
    on(event, fn) {
      (listeners[event] ??= []).push(fn);
      if (event === 'data' && flowing === null) flowing = true;
      return stdin;
    },
    pause() {
      if (flowing !== false) {
        flowing = false;
        emit('pause');
      }
      return stdin;
    },
    resume() {
      flowing = true;
      return stdin;
    },
    setEncoding() {
      return stdin;
    },
  };

  const write = (chunk) => {
    output += chunk instanceof Uint8Array ? bytesToBin(chunk) : utf8ToBin(String(chunk));
    return true;
  };
  const process = {
    env: Object.fromEntries(envPairs),
    argv: ['node', 'script'],
    stdin,
    stdout: { write },
    stderr: { write: () => true },
    exit(code = 0) {
      throw new Exit(code);
    },
  };
  const Buffer = {
    concat(list) {
      const total = list.reduce((n, b) => n + b.length, 0);
      const out = new Buf(total);
      let offset = 0;
      for (const b of list) {
        out.set(b, offset);
        offset += b.length;
      }
      return out;
    },
    from: (value) => Buf.from(typeof value === 'string' ? new TextEncoder().encode(value) : value),
    byteLength: (str) => new TextEncoder().encode(str).length,
  };
  const console = { log: (...a) => write(a.join(' ') + '\n'), error: () => {} };
  const require = (name) => {
    throw new Error(`Cannot find module '${name}'`);
  };

  try {
    new Function('process', 'Buffer', 'console', 'require', source)(process, Buffer, console, require);
    if (flowing && bodyBin.length) emit('data', Buf.from(binToBytes(bodyBin)));
    if (flowing !== false) emit('end');
    emit('close');
    return { exitCode: 0, output };
  } catch (e) {
    return { exitCode: e instanceof Exit ? e.code : 1, output };
  }
}
