function dir() {
  return { type: 'dir', children: new Map() };
}

export class Vfs {
  constructor() {
    this.root = dir();
  }

  static split(path) {
    const parts = [];
    for (const seg of path.split('/')) {
      if (seg === '' || seg === '.') continue;
      if (seg === '..') parts.pop();
      else parts.push(seg);
    }
    return parts;
  }

  lookup(path) {
    if (path === '') return null;
    let node = this.root;
    for (const seg of Vfs.split(path)) {
      if (node.type !== 'dir') return null;
      node = node.children.get(seg);
      if (!node) return null;
    }
    if (node.type !== 'dir' && path.endsWith('/')) return null;
    return node;
  }

  stat(path) {
    const node = this.lookup(path);
    return node ? { isDir: node.type === 'dir', isFile: node.type === 'file' } : null;
  }

  readWholeFile(path) {
    const node = this.lookup(path);
    return node && node.type === 'file' ? node.content : null;
  }

  readdir(path) {
    const node = this.lookup(path);
    if (!node || node.type !== 'dir') return null;
    return ['.', '..', ...[...node.children.keys()].sort()];
  }

  writeFile(path, content) {
    if (path.endsWith('/')) return false;
    const parts = Vfs.split(path);
    const name = parts.pop();
    if (name === undefined) return false;
    let node = this.root;
    for (const seg of parts) {
      node = node.type === 'dir' ? node.children.get(seg) : null;
      if (!node) return false;
    }
    if (node.type !== 'dir') return false;
    const existing = node.children.get(name);
    if (existing && existing.type === 'dir') return false;
    node.children.set(name, { type: 'file', content });
    return true;
  }

  remove(path) {
    const parts = Vfs.split(path);
    const name = parts.pop();
    let node = this.root;
    for (const seg of parts) {
      node = node.type === 'dir' ? node.children.get(seg) : null;
      if (!node) return false;
    }
    return node.type === 'dir' && node.children.delete(name);
  }

  mkdirp(path) {
    let node = this.root;
    for (const seg of Vfs.split(path)) {
      if (!node.children.has(seg)) node.children.set(seg, dir());
      node = node.children.get(seg);
    }
  }

  addFile(path, content) {
    const parts = Vfs.split(path);
    this.mkdirp(parts.slice(0, -1).join('/'));
    this.writeFile(path, content);
  }

  tree(path = '') {
    const out = [];
    const walk = (node, prefix, depth) => {
      for (const name of [...node.children.keys()].sort()) {
        const child = node.children.get(name);
        const full = prefix ? `${prefix}/${name}` : name;
        out.push({ path: full, name, depth, isDir: child.type === 'dir', size: child.type === 'file' ? child.content.length : 0 });
        if (child.type === 'dir') walk(child, full, depth + 1);
      }
    };
    const start = path === '' ? this.root : this.lookup(path);
    if (start && start.type === 'dir') walk(start, Vfs.split(path).join('/'), 0);
    return out;
  }
}
