import { binToBytes, binToUtf8, utf8ToBin } from './http.js';

export const LOCALHOST = ((127 << 24) | 1) >>> 0;

export function buildRequest({ method, path, port, body = '', cookie = '' }) {
  const target = encodeURI(path || '/');
  const bodyBin = utf8ToBin(body);
  let raw = `${method} ${target} HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nUser-Agent: portfolyo-demo/1.0\r\n`;
  if (cookie) raw += `Cookie: ${cookie}\r\n`;
  if (method === 'POST') raw += `Content-Type: text/plain\r\nContent-Length: ${bodyBin.length}\r\n`;
  return raw + 'Connection: close\r\n\r\n' + (method === 'POST' ? bodyBin : '');
}

export function rawTextToBin(text) {
  return utf8ToBin(text.replace(/\r\n/g, '\n').replace(/\n/g, '\r\n'));
}

export function parseResponses(bin) {
  const messages = [];
  let pos = 0;
  while (pos < bin.length) {
    const headerEnd = bin.indexOf('\r\n\r\n', pos);
    if (headerEnd === -1) break;
    const lines = bin.slice(pos, headerEnd).split('\r\n');
    const statusLine = lines[0];
    const status = Number(statusLine.split(' ')[1]) || 0;
    const headers = lines.slice(1).map((l) => {
      const i = l.indexOf(':');
      return [l.slice(0, i), l.slice(i + 1).trim()];
    });
    const header = (name) => headers.find(([k]) => k.toLowerCase() === name.toLowerCase())?.[1] ?? '';
    const bodyStart = headerEnd + 4;
    const length = header('Content-Length');
    const bodyEnd = status < 200 ? bodyStart : length !== '' ? bodyStart + Number(length) : bin.length;
    messages.push({
      statusLine,
      status,
      headers,
      header,
      body: bin.slice(bodyStart, bodyEnd),
      raw: bin.slice(pos, bodyEnd),
      contentType: header('Content-Type'),
    });
    pos = bodyEnd;
  }
  return messages;
}

export function isTextType(contentType) {
  return /^text\/|json|javascript|xml/.test(contentType);
}

export function toDataUrl(bin, contentType) {
  const bytes = binToBytes(bin);
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return `data:${contentType || 'application/octet-stream'};base64,${btoa(s)}`;
}

export function resolveHref(href, currentPath) {
  try {
    const url = new URL(href, `http://demo.local${currentPath}`);
    if (url.host !== 'demo.local') return null;
    return decodeURI(url.pathname) + url.search;
  } catch {
    return null;
  }
}

export async function prepareHtml(bodyBin, currentPath, fetchSub) {
  const doc = new DOMParser().parseFromString(binToUtf8(bodyBin), 'text/html');
  const subrequests = [];

  const load = async (url) => {
    const path = resolveHref(url, currentPath);
    if (!path) return null;
    const msg = await fetchSub(path);
    subrequests.push({ path, status: msg ? msg.status : 0 });
    return msg && msg.status === 200 ? msg : null;
  };

  for (const link of [...doc.querySelectorAll('link[rel~="stylesheet"][href]')]) {
    const msg = await load(link.getAttribute('href'));
    const style = doc.createElement('style');
    style.textContent = msg ? binToUtf8(msg.body) : '';
    link.replaceWith(style);
  }
  for (const img of [...doc.querySelectorAll('img[src]')]) {
    const msg = await load(img.getAttribute('src'));
    if (msg) img.setAttribute('src', toDataUrl(msg.body, msg.contentType));
  }
  for (const el of [...doc.querySelectorAll('script')]) el.remove();

  return { html: '<!doctype html>' + doc.documentElement.outerHTML, subrequests };
}
