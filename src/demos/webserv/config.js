import { isNumeric, toLower } from './http.js';

const DEFAULT_HOST = '0.0.0.0';
const DEFAULT_PORT = '8080';
const DEFAULT_ROOT = './www';
const DEFAULT_INDEX = 'index.html';
const DEFAULT_CLIENT_MAX_BODY_SIZE = 1048576;
const MAX_CLIENT_BODY_SIZE = 1073741824;
const PATH_MAX = 4096;
const NAME_MAX = 255;
export const INADDR_ANY = 0;

export class ConfigError extends Error {}

function newLocation() {
  return {
    path: '',
    hasRoot: false, root: '',
    hasIndex: false, index: [],
    hasAutoindex: false, autoindex: false,
    hasClientMaxBodySize: false, clientMaxBodySize: 0,
    hasAllowMethods: false, methods: ['GET'],
    hasUploadPath: false, uploadPath: '',
    cgiExtension: new Map(),
    hasRedirect: false, redirectCode: 0, redirectTarget: '',
  };
}

function newServer(id) {
  return {
    id,
    listens: [],
    errorPages: new Map(),
    hasServerName: false, serverName: '',
    hasRoot: false, root: DEFAULT_ROOT,
    hasIndex: false, index: [DEFAULT_INDEX],
    hasClientMaxBodySize: false, clientMaxBodySize: DEFAULT_CLIENT_MAX_BODY_SIZE,
    hasAutoindex: false, autoindex: false,
    locations: [],
  };
}

function isValidDirPath(path) {
  if (!path || path.length >= PATH_MAX) return false;
  if (path.includes('\0')) return false;
  return path[0] === '/' || path.startsWith('./') || path.startsWith('../');
}

function isValidFilename(name) {
  if (!name || name.length > NAME_MAX) return false;
  if (name.includes('\0')) return false;
  return !name.includes('/') && !name.includes('..');
}

function isValidLocationPath(uri) {
  return !!uri && uri[0] === '/' && !uri.includes('\0');
}

function isValidServerName(name) {
  return /^[A-Za-z0-9._-]*$/.test(name);
}

const ERROR_PAGE_CODES = new Set([400, 401, 403, 404, 405, 406, 408, 411, 413, 414, 415, 429, 431, 500, 501, 502, 503, 504, 505, 507, 508]);

function parseSizeValue(raw) {
  if (!raw) throw new ConfigError('Config: empty size value');
  const unit = raw[raw.length - 1];
  let mult = 1;
  if (unit === 'K' || unit === 'k') mult = 1024;
  else if (unit === 'M' || unit === 'm') mult = 1024 * 1024;
  else if (unit === 'G' || unit === 'g') mult = 1024 * 1024 * 1024;

  const numPart = mult > 1 ? raw.slice(0, -1) : raw;
  if (!numPart || numPart[0] === '-') throw new ConfigError('Config: invalid size value');
  if (!/^\+?[0-9]+$/.test(numPart) || BigInt(numPart) > (1n << 64n) - 1n) throw new ConfigError('Config: invalid size value');
  const value = Number(numPart);
  if (value === 0 || value > MAX_CLIENT_BODY_SIZE / mult) throw new ConfigError('Config: size value out of range (max 1G)');
  return value * mult;
}

export function resolveIPv4(host) {
  if (host === 'localhost') return ipToNumber(127, 0, 0, 1);
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!m) return null;
  const parts = m.slice(1).map(Number);
  if (parts.some((p) => p > 255)) return null;
  return ipToNumber(...parts);
}

function ipToNumber(a, b, c, d) {
  return ((a << 24) | (b << 16) | (c << 8) | d) >>> 0;
}

export function ipToString(ip) {
  return [(ip >>> 24) & 255, (ip >>> 16) & 255, (ip >>> 8) & 255, ip & 255].join('.');
}

function parseListenValue(raw) {
  let hostPart;
  let portPart;
  const colon = raw.indexOf(':');
  if (colon === -1) {
    if (isNumeric(raw)) {
      hostPart = DEFAULT_HOST;
      portPart = raw;
    } else {
      hostPart = raw;
      portPart = DEFAULT_PORT;
    }
  } else {
    hostPart = raw.slice(0, colon);
    portPart = raw.slice(colon + 1);
  }
  const portVal = /^[+-]?[0-9]+$/.test(portPart) ? Number(portPart) : NaN;
  if (!(portVal > 0 && portVal <= 65535)) throw new ConfigError("Config: 'listen' invalid port (1-65535)");

  const ip = resolveIPv4(hostPart);
  if (ip === null) throw new ConfigError("Config: 'listen' unresolvable host");
  if (ip >>> 24 >= 224) throw new ConfigError("Config: 'listen' multicast/reserved (Class D/E) address not allowed");
  return { ip, port: portVal, raw };
}

function tokenize(content) {
  const tokens = [];
  let buff = '';
  const flush = () => {
    if (buff) {
      tokens.push(buff);
      buff = '';
    }
  };
  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    if (ch === '#') {
      while (i < content.length && content[i] !== '\n') i++;
      continue;
    }
    if (ch === '{' || ch === '}' || ch === ';') {
      flush();
      tokens.push(ch);
    } else if (' \t\n\v\f\r'.includes(ch)) flush();
    else buff += ch;
  }
  flush();
  return tokens;
}

export function parseConfig(content) {
  const tokens = tokenize(content);
  let pos = 0;
  const servers = [];

  const atEnd = () => pos >= tokens.length;
  const peek = () => (atEnd() ? '' : tokens[pos]);
  const next = () => {
    if (atEnd()) throw new ConfigError('Config: unexpected EOF');
    return tokens[pos++];
  };
  const expect = (token) => {
    const tok = next();
    if (tok !== token) throw new ConfigError(`Config: expected '${token}', found '${tok}'`);
  };

  function parseLocationDirective(location) {
    const key = next();
    if (key === 'root') {
      if (location.hasRoot) throw new ConfigError("Config: location 'root' already defined");
      const path = next();
      if (!isValidDirPath(path)) throw new ConfigError("Config: location 'root' invalid path");
      location.root = path;
      location.hasRoot = true;
      expect(';');
    } else if (key === 'index') {
      if (location.hasIndex) throw new ConfigError("Config: location 'index' already defined");
      location.index = [];
      while (!atEnd() && peek() !== ';') {
        const file = next();
        if (!isValidFilename(file)) throw new ConfigError("Config: location 'index' invalid filename");
        if (location.index.includes(file)) throw new ConfigError("Config: location 'index' duplicate filename");
        location.index.push(file);
      }
      if (!location.index.length) throw new ConfigError("Config: location 'index' empty");
      location.hasIndex = true;
      expect(';');
    } else if (key === 'autoindex') {
      if (location.hasAutoindex) throw new ConfigError("Config: location 'autoindex' already defined");
      const value = next();
      if (value === 'on') location.autoindex = true;
      else if (value === 'off') location.autoindex = false;
      else throw new ConfigError("Config: location 'autoindex' expected on/off");
      location.hasAutoindex = true;
      expect(';');
    } else if (key === 'client_max_body_size') {
      if (location.hasClientMaxBodySize) throw new ConfigError("Config: location 'client_max_body_size' already defined");
      location.clientMaxBodySize = parseSizeValue(next());
      location.hasClientMaxBodySize = true;
      expect(';');
    } else if (key === 'allow_methods') {
      if (location.hasAllowMethods) throw new ConfigError("Config: location 'allow_methods' already defined");
      location.methods = [];
      while (!atEnd() && peek() !== ';') {
        const method = next();
        if (method !== 'GET' && method !== 'POST' && method !== 'DELETE') throw new ConfigError("Config: location 'allow_methods' unsupported method");
        if (location.methods.includes(method)) throw new ConfigError("Config: location 'allow_methods' duplicate method");
        location.methods.push(method);
      }
      if (!location.methods.length) throw new ConfigError("Config: location 'allow_methods' empty");
      location.hasAllowMethods = true;
      expect(';');
    } else if (key === 'upload_dir') {
      if (location.hasUploadPath) throw new ConfigError("Config: location 'upload_dir' already defined");
      const path = next();
      if (!isValidDirPath(path)) throw new ConfigError("Config: location 'upload_dir' invalid path");
      location.uploadPath = path;
      location.hasUploadPath = true;
      expect(';');
    } else if (key === 'cgi_extension') {
      const ext = next();
      const cgiPath = next();
      if (!ext || ext[0] !== '.') throw new ConfigError("Config: location 'cgi_extension' must start with '.'");
      if (!isValidDirPath(cgiPath)) throw new ConfigError("Config: location 'cgi_extension' invalid path");
      if (location.cgiExtension.has(ext)) throw new ConfigError("Config: location 'cgi_extension' duplicate");
      location.cgiExtension.set(ext, cgiPath);
      expect(';');
    } else if (key === 'return' || key === 'redirect') {
      if (location.hasRedirect) throw new ConfigError("Config: location 'return' already defined");
      const codeTok = next();
      if (!isNumeric(codeTok)) throw new ConfigError("Config: location 'return' code must be numeric");
      const code = Number(codeTok);
      if (![301, 302, 303, 307, 308].includes(code)) throw new ConfigError("Config: location 'return' unsupported code");
      const target = next();
      if (!target) throw new ConfigError("Config: location 'return' empty target");
      const isAbsolute = target.startsWith('http://') || target.startsWith('https://');
      if (!isAbsolute && !isValidLocationPath(target)) throw new ConfigError("Config: location 'return' invalid target path");
      location.redirectCode = code;
      location.redirectTarget = target;
      location.hasRedirect = true;
      expect(';');
    } else throw new ConfigError(`Config: unknown location directive '${key}'`);
  }

  function parseLocationBlock(server) {
    const location = newLocation();
    location.path = next();
    if (!isValidLocationPath(location.path)) throw new ConfigError('Config: location invalid path');
    if (server.locations.some((l) => l.path === location.path)) throw new ConfigError('Config: location duplicate path');
    expect('{');
    while (!atEnd() && peek() !== '}') parseLocationDirective(location);
    expect('}');
    server.locations.push(location);
  }

  function parseServerDirective(server) {
    const key = next();
    if (key === 'listen') {
      const listen = parseListenValue(next());
      if (server.listens.some((l) => l.ip === listen.ip && l.port === listen.port)) throw new ConfigError("Config: server 'listen' duplicate in server block");
      server.listens.push(listen);
      expect(';');
    } else if (key === 'server_name') {
      if (server.hasServerName) throw new ConfigError("Config: server 'server_name' already defined");
      const name = next();
      if (!isValidServerName(name)) throw new ConfigError("Config: server 'server_name' invalid characters");
      server.serverName = name;
      server.hasServerName = true;
      expect(';');
    } else if (key === 'root') {
      if (server.hasRoot) throw new ConfigError("Config: server 'root' already defined");
      const path = next();
      if (!isValidDirPath(path)) throw new ConfigError("Config: server 'root' invalid path");
      server.root = path;
      server.hasRoot = true;
      expect(';');
    } else if (key === 'index') {
      if (server.hasIndex) throw new ConfigError("Config: server 'index' already defined");
      server.index = [];
      while (!atEnd() && peek() !== ';') {
        const file = next();
        if (!isValidFilename(file)) throw new ConfigError("Config: server 'index' invalid filename");
        if (server.index.includes(file)) throw new ConfigError("Config: server 'index' duplicate filename");
        server.index.push(file);
      }
      if (!server.index.length) throw new ConfigError("Config: server 'index' empty");
      server.hasIndex = true;
      expect(';');
    } else if (key === 'autoindex') {
      if (server.hasAutoindex) throw new ConfigError("Config: server 'autoindex' already defined");
      const value = next();
      if (value === 'on') server.autoindex = true;
      else if (value === 'off') server.autoindex = false;
      else throw new ConfigError("Config: server 'autoindex' expected on/off");
      server.hasAutoindex = true;
      expect(';');
    } else if (key === 'client_max_body_size') {
      if (server.hasClientMaxBodySize) throw new ConfigError("Config: server 'client_max_body_size' already defined");
      server.clientMaxBodySize = parseSizeValue(next());
      server.hasClientMaxBodySize = true;
      expect(';');
    } else if (key === 'error_page') {
      const codes = [];
      while (!atEnd() && peek() !== ';') {
        const tok = next();
        if (!isNumeric(tok)) {
          if (!isValidDirPath(tok)) throw new ConfigError("Config: server 'error_page' invalid path");
          if (!codes.length) throw new ConfigError("Config: server 'error_page' missing code");
          for (const code of codes) {
            if (server.errorPages.has(code)) throw new ConfigError("Config: server 'error_page' duplicate code");
            server.errorPages.set(code, tok);
          }
          expect(';');
          return;
        }
        const code = Number(tok);
        if (!Number.isSafeInteger(code) || code > 2147483647) throw new ConfigError("Config: server 'error_page' invalid code format");
        if (!ERROR_PAGE_CODES.has(code)) throw new ConfigError("Config: server 'error_page' unsupported code");
        codes.push(code);
      }
      throw new ConfigError("Config: server 'error_page' missing path or ';'");
    } else if (key === 'location') parseLocationBlock(server);
    else throw new ConfigError(`Config: unknown server directive '${key}'`);
  }

  function applyInheritance(server) {
    for (const location of server.locations) {
      if (!location.hasRoot) location.root = server.root;
      if (!location.hasIndex) location.index = server.index;
      if (!location.hasAutoindex) location.autoindex = server.autoindex;
      if (!location.hasClientMaxBodySize) location.clientMaxBodySize = server.clientMaxBodySize;
    }
  }

  while (!atEnd()) {
    const server = newServer(servers.length);
    expect('server');
    expect('{');
    while (!atEnd() && peek() !== '}') parseServerDirective(server);
    expect('}');
    if (!server.listens.length) server.listens.push(parseListenValue(DEFAULT_PORT));
    applyInheritance(server);
    servers.push(server);
  }
  return servers;
}

export class ListenTable {
  constructor(servers) {
    this.buckets = new Map();
    this.realSockets = [];

    for (const server of servers) {
      for (const listen of server.listens) {
        if (!this.buckets.has(listen.port)) this.buckets.set(listen.port, new Map());
        const byIp = this.buckets.get(listen.port);
        if (!byIp.has(listen.ip)) byIp.set(listen.ip, []);
        byIp.get(listen.ip).push(server);
      }
    }
    this.checkServerNameConflicts();
    this.buildRealSockets();
  }

  checkServerNameConflicts() {
    for (const [port, byIp] of this.buckets) {
      for (const [ip, bucket] of byIp) {
        for (let a = 0; a < bucket.length; a++) {
          for (let b = a + 1; b < bucket.length; b++) {
            if (bucket[a].serverName === bucket[b].serverName) {
              throw new ConfigError(
                `Config: ${ipToString(ip)}:${port} duplicate server_name '${bucket[a].serverName}' (server id=${bucket[a].id + 1} and id=${bucket[b].id + 1})`,
              );
            }
          }
        }
      }
    }
  }

  buildRealSockets() {
    for (const port of [...this.buckets.keys()].sort((a, b) => a - b)) {
      const byIp = this.buckets.get(port);
      if (byIp.has(INADDR_ANY)) this.realSockets.push({ ip: INADDR_ANY, port, isWildcard: true });
      else for (const ip of [...byIp.keys()].sort((a, b) => a - b)) this.realSockets.push({ ip, port, isWildcard: false });
    }
  }

  resolve(port, localIp) {
    const byIp = this.buckets.get(port);
    if (!byIp) return null;
    return byIp.get(localIp) ?? byIp.get(INADDR_ANY) ?? null;
  }

  chooseByHost(bucket, hostHeader) {
    if (!bucket.length) return null;
    if (hostHeader) {
      for (const server of bucket) if (toLower(server.serverName) === toLower(hostHeader)) return server;
    }
    return bucket[0];
  }

  summary() {
    const names = (bucket) => bucket.map((s) => s.serverName || '(default)').join(', ');
    const lines = [];
    for (const rl of this.realSockets) {
      const byIp = this.buckets.get(rl.port);
      const head = `Listening on ${ipToString(rl.ip)}:${rl.port}`;
      if (!rl.isWildcard) lines.push(`${head} -> ${names(byIp.get(rl.ip) ?? [])}`);
      else if (byIp.size === 1) lines.push(`${head} -> ${names([...byIp.values()][0])}`);
      else {
        lines.push(head);
        for (const [ip, bucket] of byIp) lines.push(`    ${ipToString(ip)}:${rl.port} -> ${names(bucket)}`);
      }
    }
    return lines;
  }
}
