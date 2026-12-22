import {
  HttpRequest, build, buildError, buildRedirect, buildStreamingHeader, contentTypeFor,
  determineKeepAlive, htmlEscape, insertSetCookie, statusText, toSizeT,
} from './http.js';
import { INADDR_ANY, ListenTable, ipToString, parseConfig } from './config.js';

const MAX_REQUEST_LINE_LENGTH = 8192;
const MAX_HEADER_BLOCK_SIZE = 65536;
const DEFAULT_CLIENT_MAX_BODY_SIZE = 1048576;
const CGI_STREAM_THRESHOLD = 1048576;
export const CGI_TIMEOUT_SECONDS = 5;
export const HEADER_RECEIVE_TIMEOUT_SECONDS = 30;

export class CgiUnsupported extends Error {
  constructor(interpreter) {
    super(`CGI yorumlayıcısı tarayıcıda çalıştırılamıyor: ${interpreter}`);
    this.interpreter = interpreter;
  }
}

function hasDotDotSegment(path) {
  return path.split('/').includes('..');
}

function isPathPrefixMatch(path, locPath) {
  if (!path.startsWith(locPath)) return false;
  if (locPath.length === path.length) return true;
  if (locPath && locPath.endsWith('/')) return true;
  return path[locPath.length] === '/';
}

function selectLocation(cfg, path) {
  let best = null;
  for (const loc of cfg.locations) {
    if (isPathPrefixMatch(path, loc.path) && (!best || loc.path.length > best.path.length)) best = loc;
  }
  return best;
}

function joinPath(base, loc, path) {
  let relative = path.slice(loc.path.length);
  if (relative.startsWith('/')) relative = relative.slice(1);
  if (hasDotDotSegment(relative)) return '';
  let fullPath = base;
  if (fullPath && !fullPath.endsWith('/')) fullPath += '/';
  return fullPath + relative;
}

function buildAutoindex(vfs, dirPath, requestPath) {
  const names = vfs.readdir(dirPath);
  if (!names) return null;
  let html = `<html><body><h1>Index of ${htmlEscape(requestPath)}</h1><ul>`;
  for (const name of names) {
    if (name === '.') continue;
    const escaped = htmlEscape(name);
    html += `<li><a href="${escaped}">${escaped}</a></li>`;
  }
  return html + '</ul></body></html>';
}

function buildCgiEnv(req, cfg, scriptFile, bodySize) {
  const env = [];
  const add = (k, v) => env.push([k, v]);
  add('PATH', '/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin');
  add('GATEWAY_INTERFACE', 'CGI/1.1');
  add('SERVER_PROTOCOL', req.version || 'HTTP/1.1');
  add('REQUEST_METHOD', req.method);
  add('SCRIPT_NAME', req.path);
  add('SCRIPT_FILENAME', scriptFile);
  add('PATH_INFO', req.path);
  add('PATH_TRANSLATED', scriptFile);
  add('QUERY_STRING', req.query);
  add('REQUEST_URI', req.query ? `${req.path}?${req.query}` : req.path);
  add('REDIRECT_STATUS', '200');
  add('CONTENT_LENGTH', String(bodySize));
  add('CONTENT_TYPE', req.getHeader('Content-Type'));
  if (cfg) {
    add('SERVER_NAME', cfg.hasServerName ? cfg.serverName : 'localhost');
    if (cfg.listens.length) add('SERVER_PORT', String(cfg.listens[0].port));
  }
  for (const name of [...req.headers.keys()].sort()) {
    if (name === 'Content-Type' || name === 'Content-Length') continue;
    add('HTTP_' + name.replace(/-/g, '_').replace(/[a-z]/g, (c) => c.toUpperCase()), req.headers.get(name));
  }
  return env;
}

function parseCgiOutput(raw) {
  const out = { statusCode: 200, statusText: 'OK', contentType: 'text/html', location: '', setCookie: '', body: '' };
  let sep = raw.indexOf('\r\n\r\n');
  let sepLen = 4;
  if (sep === -1) {
    sep = raw.indexOf('\n\n');
    sepLen = 2;
  }
  const headerBlock = sep === -1 ? '' : raw.slice(0, sep);
  out.body = sep === -1 ? raw : raw.slice(sep + sepLen);

  for (let line of headerBlock.split('\n')) {
    if (line.endsWith('\r')) line = line.slice(0, -1);
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const name = line.slice(0, colon);
    const value = line.slice(colon + 1).replace(/^ +/, '');
    if (name === 'Status') {
      out.statusCode = parseInt(value, 10) || 0;
      const sp = value.indexOf(' ');
      if (sp !== -1) out.statusText = value.slice(sp + 1);
    } else if (name === 'Content-Type') out.contentType = value;
    else if (name === 'Location') out.location = value;
    else if (name === 'Set-Cookie') out.setCookie = value;
  }
  return out;
}

function newClient(port, localIp) {
  return {
    listenPort: port,
    localIp,
    readBuffer: '',
    writeBuffer: '',
    headersParsed: false,
    request: new HttpRequest(),
    contentLength: 0,
    isChunked: false,
    keepAlive: false,
    matchedConfig: null,
    closeAfterWrite: true,
    chunkParseOffset: 0,
    chunkedBody: '',
    pendingSetCookie: '',
  };
}

function resetForNextRequest(client) {
  client.headersParsed = false;
  client.request = new HttpRequest();
  client.contentLength = 0;
  client.isChunked = false;
  client.keepAlive = false;
  client.matchedConfig = null;
  client.chunkParseOffset = 0;
  client.chunkedBody = '';
  client.pendingSetCookie = '';
}

export class Webserv {
  constructor(configText, vfs, { runCgi, now = () => Math.floor(Date.now() / 1000) } = {}) {
    this.servers = parseConfig(configText);
    this.listenTable = new ListenTable(this.servers);
    this.vfs = vfs;
    this.runCgi = runCgi;
    this.now = now;
    this.sessionCounter = 0;
  }

  startupLog() {
    return [`Config OK: ${this.servers.length} server block(s) parsed.`, ...this.listenTable.summary()];
  }

  connect(ip, port) {
    const listening = this.listenTable.realSockets.some((s) => s.port === port && (s.isWildcard || s.ip === ip));
    return listening ? new Connection(this, ip, port) : null;
  }

  generateSessionId() {
    this.sessionCounter++;
    const rand = Math.floor(Math.random() * 1000000);
    return this.now().toString(16) + this.sessionCounter.toString(16) + rand.toString(16);
  }
}

export class Connection {
  constructor(server, localIp, port) {
    this.server = server;
    this.vfs = server.vfs;
    this.client = newClient(port, localIp);
    this.output = [];
    this.trace = [];
    this.closed = false;
  }

  log(text) {
    this.trace.push(text);
  }

  async send(data) {
    if (this.closed) return;
    this.client.readBuffer += data;
    for (;;) {
      await this.processClient();
      if (!this.client.writeBuffer) break;
      this.output.push(this.client.writeBuffer);
      this.client.writeBuffer = '';
      if (this.client.closeAfterWrite) {
        this.closed = true;
        this.log('bağlantı kapatıldı');
        break;
      }
    }
  }

  get waiting() {
    return !this.closed && (this.client.headersParsed || this.client.readBuffer.length > 0);
  }

  sendResponseAndCleanup(response) {
    const client = this.client;
    client.writeBuffer += client.pendingSetCookie ? insertSetCookie(response, client.pendingSetCookie) : response;
    client.closeAfterWrite = !client.keepAlive;
    if (client.keepAlive) resetForNextRequest(client);
  }

  sendErrorAndCleanup(statusCode) {
    const cfg = this.client.matchedConfig;
    this.client.keepAlive = false;
    const custom = cfg && cfg.errorPages.has(statusCode);
    this.log(`${statusCode} ${statusText(statusCode)}${custom ? ` → özel hata sayfası ${cfg.errorPages.get(statusCode)}` : ''}`);
    this.sendResponseAndCleanup(buildError(statusCode, cfg, false, this.vfs));
  }

  selectServerConfig() {
    const { listenTable } = this.server;
    const bucket = listenTable.resolve(this.client.listenPort, this.client.localIp);
    if (!bucket) return null;
    let host = this.client.request.getHeader('Host');
    const colon = host.indexOf(':');
    if (colon !== -1) host = host.slice(0, colon);
    return listenTable.chooseByHost(bucket, host);
  }

  effectiveMaxBodySize() {
    const client = this.client;
    if (!client.matchedConfig) return DEFAULT_CLIENT_MAX_BODY_SIZE;
    const loc = selectLocation(client.matchedConfig, client.request.path);
    return loc ? loc.clientMaxBodySize : client.matchedConfig.clientMaxBodySize;
  }

  contentLengthCheck() {
    const client = this.client;
    const clHeader = client.request.getHeader('Content-Length');
    if (clHeader) {
      const value = toSizeT(clHeader);
      if (value === null) {
        this.sendErrorAndCleanup(400);
        return false;
      }
      client.contentLength = value;
    }

    if (client.request.getHeader('Transfer-Encoding').includes('chunked')) client.isChunked = true;

    client.matchedConfig = this.selectServerConfig();
    if (client.matchedConfig) {
      const cfg = client.matchedConfig;
      this.log(`sunucu bloğu: ${cfg.serverName || '(varsayılan)'} (${ipToString(cfg.listens[0].ip)}:${cfg.listens[0].port})`);
    }
    const maxBodySize = this.effectiveMaxBodySize();
    if (!client.isChunked && maxBodySize > 0 && client.contentLength > maxBodySize) {
      this.log(`gövde ${client.contentLength} bayt, sınır ${maxBodySize} bayt`);
      this.sendErrorAndCleanup(413);
      return false;
    }

    if (client.request.version === 'HTTP/1.1' && !client.request.getHeader('Host')) {
      this.log('HTTP/1.1 isteğinde Host başlığı yok');
      this.sendErrorAndCleanup(400);
      return false;
    }

    const expect = client.request.getHeader('Expect');
    if ((client.contentLength > 0 || client.isChunked) && (expect === '100-continue' || expect === '100-Continue')) {
      client.closeAfterWrite = false;
      client.writeBuffer += 'HTTP/1.1 100 Continue\r\n\r\n';
    }
    return true;
  }

  tryParseHeaders() {
    const client = this.client;
    const headerEnd = client.readBuffer.indexOf('\r\n\r\n');
    if (headerEnd === -1) {
      if (client.readBuffer.length > MAX_HEADER_BLOCK_SIZE) this.sendErrorAndCleanup(431);
      return false;
    }

    const headerBlock = client.readBuffer.slice(0, headerEnd);
    if (headerBlock.length > MAX_HEADER_BLOCK_SIZE) {
      client.readBuffer = client.readBuffer.slice(headerEnd + 4);
      this.sendErrorAndCleanup(431);
      return false;
    }

    const firstLineEnd = headerBlock.indexOf('\r\n');
    const requestLine = firstLineEnd === -1 ? headerBlock : headerBlock.slice(0, firstLineEnd);
    if (requestLine.length > MAX_REQUEST_LINE_LENGTH) {
      client.readBuffer = client.readBuffer.slice(headerEnd + 4);
      this.sendErrorAndCleanup(414);
      return false;
    }

    const requestLineOk = client.request.parseRequestLine(requestLine);
    const headersOk = client.request.parseHeaderLines(headerBlock);
    client.readBuffer = client.readBuffer.slice(headerEnd + 4);

    if (!requestLineOk || !headersOk) {
      this.log(requestLineOk ? 'başlık satırı ayrıştırılamadı' : 'istek satırı ayrıştırılamadı');
      this.sendErrorAndCleanup(400);
      return false;
    }
    this.log(`istek: ${client.request.method} ${client.request.path}${client.request.query ? `?${client.request.query}` : ''} ${client.request.version}`);

    const version = client.request.version;
    if (version !== 'HTTP/1.1' && version !== 'HTTP/1.0') {
      this.sendErrorAndCleanup(505);
      return false;
    }

    client.keepAlive = determineKeepAlive(client.request);
    if (!this.contentLengthCheck()) return false;

    if (!client.request.getHeader('Cookie').includes('sid='))
      client.pendingSetCookie = `sid=${this.server.generateSessionId()}; Path=/`;

    client.headersParsed = true;
    return true;
  }

  tryUnchunk() {
    const client = this.client;
    const raw = client.readBuffer;
    let pos = client.chunkParseOffset;
    for (;;) {
      const lineEnd = raw.indexOf('\r\n', pos);
      if (lineEnd === -1) return 'incomplete';
      let sizeLine = raw.slice(pos, lineEnd);
      const semicolon = sizeLine.indexOf(';');
      if (semicolon !== -1) sizeLine = sizeLine.slice(0, semicolon);
      if (!sizeLine || !/^[0-9a-fA-F]+$/.test(sizeLine)) return 'invalid';

      const chunkSize = parseInt(sizeLine, 16);
      const dataStart = lineEnd + 2;
      if (chunkSize === 0) {
        if (dataStart + 2 > raw.length) return 'incomplete';
        if (raw.slice(dataStart, dataStart + 2) !== '\r\n') return 'invalid';
        return dataStart + 2;
      }
      if (dataStart + chunkSize + 2 > raw.length) return 'incomplete';
      if (raw.slice(dataStart + chunkSize, dataStart + chunkSize + 2) !== '\r\n') return 'invalid';
      client.chunkedBody += raw.slice(dataStart, dataStart + chunkSize);
      pos = dataStart + chunkSize + 2;
      client.chunkParseOffset = pos;
    }
  }

  async processClient() {
    const client = this.client;
    if (!client.headersParsed && !this.tryParseHeaders()) return;

    if (client.isChunked) {
      const result = this.tryUnchunk();
      if (result === 'invalid') {
        this.log('chunked gövde hatalı');
        this.sendErrorAndCleanup(400);
        return;
      }
      if (client.chunkedBody.length > this.effectiveMaxBodySize()) {
        this.sendErrorAndCleanup(413);
        return;
      }
      if (result === 'incomplete') return;
      this.log(`chunked gövde çözüldü: ${client.chunkedBody.length} bayt`);
      client.readBuffer = client.chunkedBody + client.readBuffer.slice(result);
      client.contentLength = client.chunkedBody.length;
    } else if (client.readBuffer.length < client.contentLength) return;

    const bodyLength = client.contentLength;
    await this.finalizeRequest();
    client.readBuffer = client.readBuffer.slice(bodyLength);
  }

  async finalizeRequest() {
    const client = this.client;
    const loc = client.matchedConfig ? selectLocation(client.matchedConfig, client.request.path) : null;
    if (!loc) {
      this.log('eşleşen location yok');
      this.sendErrorAndCleanup(404);
      return;
    }
    this.log(`location: ${loc.path}`);

    if (loc.hasRedirect) {
      this.log(`yönlendirme: ${loc.redirectCode} → ${loc.redirectTarget}`);
      this.sendResponseAndCleanup(buildRedirect(loc.redirectCode, loc.redirectTarget, client.keepAlive));
      return;
    }

    if (!loc.methods.includes(client.request.method)) {
      this.log(`${client.request.method} bu location'da kapalı (izinli: ${loc.methods.join(' ')})`);
      this.sendErrorAndCleanup(405);
      return;
    }
    await this.controlMethod(loc);
  }

  isCgiRequest(loc, path) {
    if (!loc.cgiExtension.size) return false;
    const dot = path.lastIndexOf('.');
    if (dot === -1) return false;
    return loc.cgiExtension.has(path.slice(dot));
  }

  async controlMethod(loc) {
    const client = this.client;
    if (this.isCgiRequest(loc, client.request.path)) return this.cgiHandle(loc);

    const method = client.request.method;
    let result;
    if (method === 'GET') result = this.handleGet(loc);
    else if (method === 'POST') result = this.handlePost(loc);
    else if (method === 'DELETE') result = this.handleDelete(loc);
    else return this.sendErrorAndCleanup(501);

    if (result.response !== undefined) this.sendResponseAndCleanup(result.response);
    else this.sendErrorAndCleanup(result.errorCode);
  }

  handleGet(loc) {
    const client = this.client;
    const requestPath = client.request.path;
    let fullPath = joinPath(loc.root, loc, requestPath);

    let st = this.vfs.stat(fullPath);
    let exists = st !== null;
    const isDir = exists && st.isDir;

    if (isDir && !requestPath.endsWith('/')) {
      this.log(`${fullPath} bir dizin → sonuna "/" eklenerek yönlendiriliyor`);
      return { response: buildRedirect(301, requestPath + '/', client.keepAlive) };
    }

    let dirPath = '';
    if (isDir) {
      if (fullPath && !fullPath.endsWith('/')) fullPath += '/';
      dirPath = fullPath;
      exists = false;
      for (const index of loc.index) {
        const candidate = dirPath + index;
        const candSt = this.vfs.stat(candidate);
        if (candSt && candSt.isFile) {
          fullPath = candidate;
          st = candSt;
          exists = true;
          this.log(`dizin → index dosyası ${candidate}`);
          break;
        }
      }
    }

    if (exists && st.isFile) {
      const content = this.vfs.readWholeFile(fullPath);
      if (content !== null) {
        this.log(`dosya: ${fullPath} (${content.length} bayt, ${contentTypeFor(fullPath)})`);
        return { response: build(200, statusText(200), content, client.keepAlive, contentTypeFor(fullPath)) };
      }
    }

    if (isDir && loc.autoindex) {
      const listing = buildAutoindex(this.vfs, dirPath, requestPath);
      if (listing !== null) {
        this.log(`index dosyası yok, autoindex açık → ${dirPath} listeleniyor`);
        return { response: build(200, statusText(200), listing, client.keepAlive) };
      }
    }

    this.log(isDir ? `${dirPath} içinde index dosyası yok, autoindex kapalı` : `${fullPath || requestPath} bulunamadı`);
    return { errorCode: 404 };
  }

  handlePost(loc) {
    const client = this.client;
    if (!loc.uploadPath) {
      this.log("location'da upload_dir yok → gövde kaydedilmedi");
      return { response: build(200, statusText(200), '<html><body><h1>200 OK</h1></body></html>', client.keepAlive) };
    }

    const fullPath = joinPath(loc.uploadPath, loc, client.request.path);
    if (!fullPath || fullPath.endsWith('/')) return { errorCode: 400 };

    const alreadyExisted = this.vfs.stat(fullPath) !== null;
    const body = client.readBuffer.slice(0, client.contentLength);

    if (this.vfs.writeFile(fullPath, body)) {
      this.log(`${body.length} bayt ${fullPath} dosyasına yazıldı (${alreadyExisted ? 'üzerine yazıldı' : 'yeni dosya'})`);
      return alreadyExisted
        ? { response: build(200, statusText(200), '<html><body><h1>200 OK</h1></body></html>', client.keepAlive) }
        : { response: build(201, statusText(201), '<html><body><h1>201 Created</h1></body></html>', client.keepAlive) };
    }
    this.log(`${fullPath} yazılamadı`);
    return { errorCode: 500 };
  }

  handleDelete(loc) {
    const client = this.client;
    if (!loc.uploadPath) return { errorCode: 403 };

    const fullPath = joinPath(loc.uploadPath, loc, client.request.path);
    if (!fullPath || fullPath.endsWith('/')) return { errorCode: 400 };

    const st = this.vfs.stat(fullPath);
    if (!st || !st.isFile) {
      this.log(`${fullPath} bulunamadı`);
      return { errorCode: 404 };
    }
    if (!this.vfs.remove(fullPath)) return { errorCode: 500 };

    this.log(`${fullPath} silindi`);
    return { response: build(200, statusText(200), '<html><body><h1>200 OK</h1><p>Deleted</p></body></html>', client.keepAlive) };
  }

  async cgiHandle(loc) {
    const client = this.client;
    const scriptPath = joinPath(loc.root, loc, client.request.path);

    const dot = client.request.path.lastIndexOf('.');
    const ext = dot === -1 ? '' : client.request.path.slice(dot);
    const interpreter = loc.cgiExtension.get(ext) ?? '';
    const useInterpreter = interpreter !== '';

    if (!scriptPath) return this.sendErrorAndCleanup(400);
    if (!useInterpreter) {
      const st = this.vfs.stat(scriptPath);
      if (!st || !st.isFile) return this.sendErrorAndCleanup(404);
    }

    const slash = scriptPath.lastIndexOf('/');
    const scriptDir = slash === -1 ? '.' : scriptPath.slice(0, slash);
    const scriptFile = slash === -1 ? scriptPath : scriptPath.slice(slash + 1);

    const env = buildCgiEnv(client.request, client.matchedConfig, scriptFile, client.contentLength);
    const body = client.readBuffer.slice(0, client.contentLength);
    this.log(`CGI: ${interpreter} ${scriptFile} (dizin ${scriptDir}, stdin ${body.length} bayt)`);

    const result = await this.server.runCgi({ interpreter, scriptDir, scriptFile, env, body, vfs: this.vfs });

    if (result.timedOut) {
      this.log(`CGI ${CGI_TIMEOUT_SECONDS} saniyede bitmedi → süreç öldürüldü`);
      return this.sendErrorAndCleanup(500);
    }

    if (result.output.length > CGI_STREAM_THRESHOLD) {
      const cgiOut = parseCgiOutput(result.output);
      const cookie = cgiOut.setCookie || client.pendingSetCookie;
      client.writeBuffer += buildStreamingHeader(cgiOut.statusCode, cgiOut.statusText, cgiOut.contentType, cookie) + cgiOut.body;
      client.keepAlive = false;
      client.closeAfterWrite = true;
      return;
    }

    if (result.exitCode !== 0) {
      this.log(`CGI çıkış kodu ${result.exitCode}`);
      return this.sendErrorAndCleanup(500);
    }
    const cgiOut = parseCgiOutput(result.output);
    this.log(`CGI çıktısı: ${result.output.length} bayt, Content-Type ${cgiOut.contentType}`);
    if (cgiOut.setCookie) client.pendingSetCookie = '';

    if (cgiOut.location && cgiOut.statusCode === 200)
      this.sendResponseAndCleanup(insertSetCookie(buildRedirect(302, cgiOut.location, client.keepAlive), cgiOut.setCookie));
    else
      this.sendResponseAndCleanup(
        insertSetCookie(build(cgiOut.statusCode, cgiOut.statusText, cgiOut.body, client.keepAlive, cgiOut.contentType), cgiOut.setCookie),
      );
  }
}

export { INADDR_ANY };
