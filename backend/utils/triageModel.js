// Public pretrained MiniLM weights. Only setupTriage.js performs network I/O.
const { createHash } = require('node:crypto');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const revision = '751bff37182d3f1213fa05d7196b954e230abad9';
const root = path.join(os.homedir(), '.cache', 'cybersense', 'minilm', revision);
const hashes = {
  'tokenizer.json': 'da0e79933b9ed51798a3ae27893d3c5fa4a201126cef75586296df9b4d2c62a0',
  'tokenizer_config.json': '9261e7d79b44c8195c1cada2b453e55b00aeb81e907a6664974b4d7776172ab3',
  'onnx/model_quantized.onnx': 'afdb6f1a0e45b715d0bb9b11772f032c399babd23bfc31fed1c170afc848bdb1'
};

function verify(name, bytes) {
  if (createHash('sha256').update(bytes).digest('hex') !== hashes[name]) {
    throw new Error('Model file failed verification: ' + name);
  }
  return bytes;
}

async function read(name) {
  return verify(name, await fs.readFile(path.join(root, name)));
}

module.exports = { hashes, verify, read, root, revision };
