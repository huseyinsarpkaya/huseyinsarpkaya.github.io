import { runNodeScript } from './cgiShim.js';

self.onmessage = ({ data }) => {
  self.postMessage(runNodeScript(data.source, data.env, data.body));
};
