const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function utf8ToBin(str) {
  const bytes = encoder.encode(str);
  let out = '';
  for (let i = 0; i < bytes.length; i += 8192) out += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return out;
}

export function binToBytes(bin) {
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export function binToUtf8(bin) {
  return decoder.decode(binToBytes(bin));
}

export function bytesToBin(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 8192) out += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return out;
}

export function toLower(str) {
  return str.replace(/[A-Z]/g, (c) => c.toLowerCase());
}

export function trimLeadingSpaces(str) {
  let i = 0;
  while (i < str.length && str[i] === ' ') i++;
  return str.slice(i);
}

export function isNumeric(str) {
  return /^[0-9]+$/.test(str);
}

const SIZE_MAX = (1n << 64n) - 1n;

export function toSizeT(str) {
  if (!isNumeric(str)) return null;
  const value = BigInt(str);
  if (value > SIZE_MAX) return null;
  return Number(value);
}

const STATUS = {
  200: 'OK', 201: 'Created', 301: 'Moved Permanently', 302: 'Found', 303: 'See Other',
  307: 'Temporary Redirect', 308: 'Permanent Redirect', 400: 'Bad Request', 403: 'Forbidden',
  404: 'Not Found', 405: 'Method Not Allowed', 411: 'Length Required', 413: 'Payload Too Large',
  414: 'URI Too Long', 431: 'Request Header Fields Too Large', 500: 'Internal Server Error',
  501: 'Not Implemented', 502: 'Bad Gateway', 504: 'Gateway Timeout', 505: 'HTTP Version Not Supported',
};

export function statusText(code) {
  return STATUS[code] ?? 'Error';
}

const MIME = {
  html: 'text/html', htm: 'text/html', css: 'text/css', js: 'application/javascript',
  txt: 'text/plain', json: 'application/json', png: 'image/png', jpg: 'image/jpeg',
  jpeg: 'image/jpeg', gif: 'image/gif', svg: 'image/svg+xml', ico: 'image/x-icon', pdf: 'application/pdf',
};

export function contentTypeFor(path) {
  const dot = path.lastIndexOf('.');
  if (dot === -1) return 'application/octet-stream';
  return Object.hasOwn(MIME, path.slice(dot + 1)) ? MIME[path.slice(dot + 1)] : 'application/octet-stream';
}

function hexDigitValue(ch) {
  if (ch >= '0' && ch <= '9') return ch.charCodeAt(0) - 48;
  if (ch >= 'a' && ch <= 'f') return ch.charCodeAt(0) - 87;
  if (ch >= 'A' && ch <= 'F') return ch.charCodeAt(0) - 55;
  return -1;
}

export function urlDecode(encoded) {
  let decoded = '';
  for (let i = 0; i < encoded.length; ++i) {
    const ch = encoded[i];
    if (ch !== '%') {
      decoded += ch;
      continue;
    }
    if (i + 2 >= encoded.length) return null;
    const hi = hexDigitValue(encoded[i + 1]);
    const lo = hexDigitValue(encoded[i + 2]);
    if (hi < 0 || lo < 0) return null;
    const code = (hi << 4) | lo;
    if (code === 0) return null;
    decoded += String.fromCharCode(code);
    i += 2;
  }
  return decoded;
}

export function htmlEscape(raw) {
  let out = '';
  for (const ch of raw) {
    if (ch === '&') out += '&amp;';
    else if (ch === '<') out += '&lt;';
    else if (ch === '>') out += '&gt;';
    else if (ch === '"') out += '&quot;';
    else if (ch === "'") out += '&#39;';
    else out += ch;
  }
  return out;
}

export function determineKeepAlive(req) {
  const conn = req.getHeader('Connection');
  if (req.version === 'HTTP/1.1') return conn !== 'close' && conn !== 'Close';
  return conn === 'keep-alive' || conn === 'Keep-Alive';
}

export function insertSetCookie(response, cookie) {
  if (!cookie) return response;
  const headerEnd = response.indexOf('\r\n\r\n');
  if (headerEnd === -1) return response;
  return response.slice(0, headerEnd) + '\r\nSet-Cookie: ' + cookie + response.slice(headerEnd);
}

const WS = /[ \t\n\v\f\r]+/;

export class HttpRequest {
  constructor() {
    this.method = '';
    this.path = '';
    this.query = '';
    this.version = '';
    this.headers = new Map();
  }

  parseRequestLine(line) {
    const parts = line.split(WS).filter(Boolean);
    if (parts.length < 3) return false;
    [this.method, , this.version] = parts;
    if (parts.length > 3) return false;
    const rawTarget = parts[1];

    const qpos = rawTarget.indexOf('?');
    let rawPath;
    if (qpos !== -1) {
      this.query = rawTarget.slice(qpos + 1);
      rawPath = rawTarget.slice(0, qpos);
    } else {
      this.query = '';
      rawPath = rawTarget;
    }
    const decoded = urlDecode(rawPath);
    if (decoded === null) return false;
    this.path = decoded;
    if (this.path.includes('\0')) return false;
    return true;
  }

  parseHeaderLines(headerBlock) {
    let lineStart = headerBlock.indexOf('\r\n');
    if (lineStart === -1) return true;
    lineStart += 2;
    while (lineStart < headerBlock.length) {
      let lineEnd = headerBlock.indexOf('\r\n', lineStart);
      if (lineEnd === -1) lineEnd = headerBlock.length;
      const line = headerBlock.slice(lineStart, lineEnd);
      const colon = line.indexOf(':');
      if (colon === -1) return false;
      const name = line.slice(0, colon);
      if (!name || /[ \t]/.test(name)) return false;
      this.headers.set(name, trimLeadingSpaces(line.slice(colon + 1)));
      lineStart = lineEnd + 2;
    }
    return true;
  }

  getHeader(name) {
    return this.headers.get(name) ?? '';
  }
}

export function build(statusCode, text, body, keepAlive, contentType = 'text/html') {
  return (
    `HTTP/1.1 ${statusCode} ${text}\r\n` +
    `Content-Length: ${body.length}\r\n` +
    `Content-Type: ${contentType}\r\n` +
    `Connection: ${keepAlive ? 'keep-alive' : 'close'}\r\n` +
    '\r\n' +
    body
  );
}

export function buildStreamingHeader(statusCode, text, contentType, setCookie) {
  let r = `HTTP/1.1 ${statusCode} ${text}\r\nContent-Type: ${contentType}\r\n`;
  if (setCookie) r += `Set-Cookie: ${setCookie}\r\n`;
  return r + 'Connection: close\r\n\r\n';
}

export function buildRedirect(code, location, keepAlive) {
  return (
    `HTTP/1.1 ${code} ${statusText(code)}\r\n` +
    `Location: ${location}\r\n` +
    'Content-Length: 0\r\n' +
    `Connection: ${keepAlive ? 'keep-alive' : 'close'}\r\n` +
    '\r\n'
  );
}

export function buildError(statusCode, cfg, keepAlive, vfs) {
  const text = statusText(statusCode);
  if (cfg && cfg.errorPages.has(statusCode)) {
    let relative = cfg.errorPages.get(statusCode);
    if (relative.startsWith('/')) relative = relative.slice(1);
    let fullPath = cfg.root;
    if (fullPath && !fullPath.endsWith('/')) fullPath += '/';
    fullPath += relative;
    const content = vfs.readWholeFile(fullPath);
    if (content !== null) return build(statusCode, text, content, keepAlive);
  }
  return build(statusCode, text, `<html><body><h1>${statusCode} ${text}</h1></body></html>`, keepAlive);
}
