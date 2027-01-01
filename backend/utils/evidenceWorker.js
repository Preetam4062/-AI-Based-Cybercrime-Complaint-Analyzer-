// Run decoding and inference away from the request thread. No OCR text is saved or returned.
const { parentPort } = require('node:worker_threads');
const { join, dirname } = require('node:path');
const { tmpdir } = require('node:os');
const { copyFile, mkdtemp, rm } = require('node:fs/promises');
const sharp = require('sharp');
const { compare } = require('./triage');
const { prepare } = require('./triageText');

const invalid = message => { throw new Error(message); };
const MAX_PIXELS = 12000000;
const hasWords = text => (text.match(/\p{L}/gu) || []).length >= 6 &&
  (text.match(/[\p{L}\p{M}]+/gu) || []).length >= 2;

// Tesseract needs one local path for both languages. Only public language
// files enter this temporary folder. User files stay in memory.
async function localWorker() {
  const { createWorker } = require('tesseract.js');
  const dir = await mkdtemp(join(tmpdir(), 'cybersense-langs-'));
  try {
    for (const code of ['eng', 'hin']) {
      const pkg = dirname(require.resolve('@tesseract.js-data/' + code));
      const name = code + '.traineddata.gz';
      await copyFile(join(pkg, '4.0.0_best_int', name), join(dir, name));
    }
    return await createWorker('eng+hin', 1, { langPath: dir, cacheMethod: 'none', errorHandler: () => {} });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

function createReader() {
  let worker;
  const deadline = Date.now() + 12500;
  return {
    async read(image) {
      if (Date.now() >= deadline) return '';
      try {
        const { PSM } = require('tesseract.js');
        // Keep originals intact. First try a high-contrast grayscale copy, including dark screenshots.
        const { channels } = await sharp(image).stats();
        if (channels[0].stdev < 1) return '';
        worker ||= await localWorker();
        const scan = async (bytes, mode) => {
          // Leave time for inference and saving even when an individual OCR job stalls.
          const remaining = deadline - Date.now();
          if (remaining <= 0) return '';
          let timer;
          try {
            const recognition = await Promise.race([
              worker.recognize(bytes, { tessedit_pageseg_mode: mode }),
              new Promise(resolve => { timer = setTimeout(() => resolve(null), remaining); })
            ]);
            if (!recognition) {
              await worker.terminate();
              worker = null;
              return '';
            }
            const { text, confidence } = recognition.data;
            return confidence >= 55 && hasWords(text) ? text.trim() : '';
          } finally {
            clearTimeout(timer);
          }
        };
        let cleaned = sharp(image);
        if (channels[0].mean < 115) cleaned = cleaned.negate();
        const processed = await cleaned.normalise().sharpen({ sigma: 1 }).png().toBuffer();
        const first = await scan(processed, PSM.AUTO);
        if (prepare(first) || !worker || Date.now() >= deadline) return first;
        // Sparse mode works better for short receipts and separated chat bubbles.
        const retry = await scan(image, PSM.SPARSE_TEXT);
        return prepare(retry) ? retry : first || retry;
      } catch {
        // A failed OCR pass must never imply that an incident was confirmed.
        return '';
      }
    },
    async close() { await worker?.terminate(); }
  };
}

async function imageForOcr(bytes, type) {
  const image = sharp(bytes, { failOn: 'error', limitInputPixels: MAX_PIXELS });
  const info = await image.metadata();
  if (info.format !== type.split('/')[1] || (info.pages || 1) > 1) invalid('Invalid image');
  const longSide = Math.max(info.width, info.height);
  const side = Math.min(2000, longSide < 1200 ? longSide * 2 : longSide);
  return image.rotate().resize({ width: side, height: side, fit: 'inside' })
    .flatten({ background: '#fff' }).greyscale().png().toBuffer();
}

async function scanPage(page, reader) {
  const { createCanvas } = require('@napi-rs/canvas');
  const size = page.getViewport({ scale: 1 });
  const scale = Math.min(3, 2000 / Math.max(size.width, size.height));
  const viewport = page.getViewport({ scale });
  const width = Math.ceil(viewport.width), height = Math.ceil(viewport.height);
  if (!(width > 0 && width <= 2000 && height > 0 && height <= 2000)) return '';
  const canvas = createCanvas(width, height);
  try {
    await page.render({ canvasContext: canvas.getContext('2d'), viewport, background: '#fff' }).promise;
    const image = await sharp(canvas.toBuffer('image/png')).greyscale().png().toBuffer();
    return await reader.read(image);
  } finally {
    canvas.width = canvas.height = 1;
  }
}

async function pdfText(bytes, reader) {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = getDocument({
    data: Uint8Array.from(bytes), isEvalSupported: false, useWorkerFetch: false,
    disableFontFace: true, useSystemFonts: false, stopAtErrors: true,
    maxImageSize: MAX_PIXELS, verbosity: 0
  });
  try {
    const doc = await task.promise;
    if (!doc.numPages || doc.numPages > 5) invalid('Select a PDF of 1 to 5 pages.');
    const pages = [], skippedPages = [];
    let scans = 0;
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      try {
        const content = await page.getTextContent().catch(() => null);
        let text = content?.items.map(item => item.str || '').join(' ').trim() || '';
        // A page number alone is not a usable text layer. Try OCR page by page.
        if (!hasWords(text) || (text.length < 12000 && !prepare(text))) {
          scans++;
          const ocr = await scanPage(page, reader).catch(() => '');
          if (ocr && (prepare(ocr) || !hasWords(text))) text = ocr;
        }
        if (!hasWords(text)) skippedPages.push(i);
        else pages.push(text);
      } finally {
        page.cleanup();
      }
    }
    return { text: pages.join(' '), skippedPages, method: !scans ? 'pdf' : scans === doc.numPages ? 'ocr' : 'mixed' };
  } finally {
    await task.destroy();
  }
}

async function extract({ bytes, type }, reader) {
  if (type === 'text/plain') {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes).trim();
    if (!/[\p{L}\p{N}]/u.test(text) || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text)) {
      invalid('Invalid plain text');
    }
    return { text, method: 'text' };
  }
  if (type === 'application/pdf') return pdfText(bytes, reader);
  return { text: await reader.read(await imageForOcr(bytes, type)), method: 'ocr' };
}

async function examine({ description, loss, files, quick }) {
  const reader = createReader();
  const results = [];
  try {
    for (const file of files) results.push(await extract(file, reader));
  } finally {
    await reader.close();
  }
  if (quick) {
    const file = results[0];
    const { analysis } = await compare(file ? file.text : description, [], 0, false, true);
    return { analysis, method: file?.method, skippedPages: file?.skippedPages };
  }
  const { analysis, checks } = await compare(description, results.map(r => r.text), loss,
    results.some(r => r.skippedPages?.length));
  const evidence = results.map(({ text, method, skippedPages }, i) => ({
    readable: !!text, method, assessment: checks[i],
    ...(skippedPages?.length ? { skippedPages } : {})
  }));
  return { analysis, evidence };
}

parentPort.on('message', async data => {
  try {
    parentPort.postMessage(await examine(data));
  } catch {
    parentPort.postMessage({ invalid: true });
  }
});
