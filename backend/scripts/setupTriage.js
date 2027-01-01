// Run npm run setup:triage once on the backend host. No training or user data is used.
// all-MiniLM-L6-v2, Apache-2.0, ONNX conversion by Xenova.
// https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2
const fs = require('node:fs/promises');
const path = require('node:path');
const { hashes, verify, read, root, revision } = require('../utils/triageModel');

async function install() {
  for (const name of Object.keys(hashes)) {
    if (await read(name).then(() => true, () => false)) continue;
    console.log('Downloading MiniLM ' + name);
    const base = 'https://huggingface.co/Xenova/all-MiniLM-L6-v2/resolve/';
    const response = await fetch(base + revision + '/' + name, { signal: AbortSignal.timeout(60000) });
    if (!response.ok) throw new Error('Model download returned HTTP ' + response.status);
    const bytes = verify(name, Buffer.from(await response.arrayBuffer()));
    const target = path.join(root, name);
    await fs.mkdir(path.dirname(target), { recursive: true });
    const partial = target + '.' + process.pid + '.tmp';
    await fs.writeFile(partial, bytes, { mode: 0o600 });
    await fs.rename(partial, target);
    await read(name);
  }
  console.log('Local MiniLM files verified. Complaint analysis is ready.');
}
install().catch(err => {
  console.error('Setup failed. ' + err.message + '. Run npm run setup:triage again when online.');
  process.exitCode = 1;
});
