import { Vfs } from './vfs.js';
import { Webserv } from './server.js';
import { utf8ToBin } from './http.js';
import defaultConf from './default.conf?raw';

const textFiles = import.meta.glob(['./www/**/*', '!./www/**/*.{png,jpg,jpeg,gif,ico,pdf}'], { query: '?raw', import: 'default', eager: true });

export function createMiniServer() {
  const vfs = new Vfs();
  for (const [path, text] of Object.entries(textFiles)) vfs.addFile(path, utf8ToBin(text));
  vfs.mkdirp('./www/uploads');
  return new Webserv(defaultConf, vfs, { runCgi: async () => ({ exitCode: 1, output: '' }) });
}
