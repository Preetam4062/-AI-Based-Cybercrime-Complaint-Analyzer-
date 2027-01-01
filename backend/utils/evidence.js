const multer = require('multer');
const { createHash } = require('node:crypto');
const { Worker } = require('node:worker_threads');
const { join, extname } = require('node:path');

const MAX_BYTES = 3 * 1024 * 1024;
const types = {
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.pdf': 'application/pdf', '.txt': 'text/plain'
};
const parse = multer({
  storage: multer.memoryStorage(),
  limits: { fields: 6, fieldSize: 24000, files: 5, parts: 12, fileSize: MAX_BYTES + 1 }
}).array('evidence', 5);

function upload(req, res, next) {
  const fail = (status, error) => res.status(status).json({ success: false, error });
  if (!req.is('multipart/form-data')) return fail(400, 'Attach at least one evidence file.');
  if (Number(req.headers['content-length']) > MAX_BYTES + 65536) {
    return fail(413, 'Attachments must total 3 MB or less.');
  }
  parse(req, res, err => {
    if (err) return fail(err.code === 'LIMIT_FILE_SIZE' ? 413 : 400,
      'Upload 1 to 5 files, up to 3 MB in total. Check the form fields.');
    if (!req.files?.length) return fail(400, 'Attach at least one evidence file.');
    if (req.files.reduce((n, file) => n + file.size, 0) > MAX_BYTES) {
      return fail(413, 'Attachments must total 3 MB or less.');
    }
    const seen = new Set();
    for (const file of req.files) {
      const { buffer: b, originalname: name, mimetype: type } = file;
      const ext = extname(name).toLowerCase();
      if (!b.length || name.length > 160 || /[\x00-\x1f\x7f/\\]/.test(name) ||
          types[ext] !== type ||
          (type === 'image/png' && b.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') ||
          (type === 'image/jpeg' && b.subarray(0, 3).toString('hex') !== 'ffd8ff') ||
          (type === 'application/pdf' && (!b.subarray(0, 5).equals(Buffer.from('%PDF-')) ||
            !b.subarray(-1024).includes('%%EOF'))) ||
          (type === 'text/plain' && b.length > 65536)) {
        return fail(400, 'Use a valid PNG, JPG, PDF or UTF-8 TXT file. Text files can be up to 64 KB.');
      }
      file.sha256 = createHash('sha256').update(b).digest('hex');
      if (seen.has(file.sha256)) return fail(400, 'Remove duplicate evidence files.');
      seen.add(file.sha256);
    }
    next();
  });
}

// Serialise heavy work and bound queued memory. A stuck parser cannot block later submissions.
let worker;
let queued = 0;
let chain = Promise.resolve();
function run(data) {
  return new Promise(resolve => {
    worker ||= new Worker(join(__dirname, 'evidenceWorker.js'), {
      resourceLimits: { maxOldGenerationSizeMb: 256 }
    });
    const current = worker;
    const stop = () => {
      if (worker === current) worker = null;
      void current.terminate();
    };
    const abort = () => {
      stop();
      complete({ busy: true });
    };
    const timer = setTimeout(abort, 20000);
    function complete(value) {
      clearTimeout(timer);
      current.off('error', abort);
      current.off('exit', abort);
      current.off('message', complete);
      current.unref();
      resolve(value);
    }
    current.ref();
    current.once('message', complete);
    current.once('error', abort);
    current.once('exit', abort);
    current.postMessage(data);
  });
}

function examine(description, loss, files, quick = false) {
  if (queued >= 3) return Promise.resolve({ busy: true });
  queued++;
  const work = chain.then(() => run({
    quick, description, loss, files: files.map(f => ({ type: f.mimetype, bytes: f.buffer }))
  })).catch(() => ({ busy: true })).finally(() => { queued--; });
  chain = work.then(() => {});
  return work;
}

module.exports = { upload, examine };
