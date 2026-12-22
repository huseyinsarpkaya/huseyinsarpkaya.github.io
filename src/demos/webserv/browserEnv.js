import { Vfs } from './vfs.js';
import { binToUtf8, bytesToBin, utf8ToBin } from './http.js';
import { CGI_TIMEOUT_SECONDS, CgiUnsupported } from './server.js';

const textFiles = import.meta.glob(['./www/**/*', '!./www/**/*.{png,jpg,jpeg,gif,ico,pdf}'], { query: '?raw', import: 'default', eager: true });
const binaryFiles = import.meta.glob('./www/**/*.{png,jpg,jpeg,gif,ico,pdf}', { query: '?url', import: 'default', eager: true });

export async function loadVfs() {
  const vfs = new Vfs();
  for (const [path, text] of Object.entries(textFiles)) vfs.addFile(path, utf8ToBin(text));
  await Promise.all(
    Object.entries(binaryFiles).map(async ([path, url]) => {
      const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
      vfs.addFile(path, bytesToBin(bytes));
    }),
  );
  vfs.mkdirp('./www/uploads');
  return vfs;
}

export function runCgi({ interpreter, scriptDir, scriptFile, env, body, vfs }) {
  const name = interpreter.slice(interpreter.lastIndexOf('/') + 1);
  if (name !== 'node' && name !== 'nodejs') throw new CgiUnsupported(interpreter);

  const dir = vfs.stat(scriptDir);
  const source = dir && dir.isDir ? vfs.readWholeFile(`${scriptDir}/${scriptFile}`) : null;
  if (source === null) return Promise.resolve({ exitCode: 1, output: '' });

  return new Promise((resolve) => {
    const worker = new Worker(new URL('./cgi.worker.js', import.meta.url), { type: 'module' });
    const timer = setTimeout(() => {
      worker.terminate();
      resolve({ timedOut: true, exitCode: 1, output: '' });
    }, CGI_TIMEOUT_SECONDS * 1000);
    worker.onmessage = ({ data }) => {
      clearTimeout(timer);
      worker.terminate();
      resolve(data);
    };
    worker.onerror = () => {
      clearTimeout(timer);
      worker.terminate();
      resolve({ exitCode: 1, output: '' });
    };
    worker.postMessage({ source: binToUtf8(source), env, body });
  });
}
