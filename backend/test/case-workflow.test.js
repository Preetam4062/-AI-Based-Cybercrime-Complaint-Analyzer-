// Integration tests use only a unique local database. No .env files or deployed services.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const mongoose = require('mongoose');
const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Complaint = require('../models/Complaint');

const database = 'cybersense_test_' + randomBytes(12).toString('hex');
const port = Number(process.env.CASE_TEST_MONGO_PORT || 27017);
let server, base, owner, second, admin, ownerId;
process.env.JWT_SECRET = randomBytes(32).toString('hex');

before(async () => {
  assert(Number.isInteger(port) && port > 0 && port < 65536);
  await mongoose.connect('mongodb://127.0.0.1:' + port + '/' + database,
    { serverSelectionTimeoutMS: 4000 });
  await Promise.all([User.init(), Complaint.init()]);
  const users = await User.create(['user', 'user', 'admin'].map((role, i) => ({
    name: 'Test ' + i, email: 'fixture' + i + '@example.com', role
  })));
  ownerId = users[0]._id;
  [owner, second, admin] = users.map(user => jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '5m' }));
  const app = express();
  app.use(express.json());
  app.use('/api/complaints', require('../routes/complaintRoutes'));
  app.use('/api/admin', require('../routes/adminRoutes'));
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port + '/api';
});

after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  if (mongoose.connection.readyState === 1 && mongoose.connection.name === database) {
    await mongoose.connection.dropDatabase();
  }
  await mongoose.disconnect();
});

const bankNote = 'Your bank account has been debited for a successful UPI payment without permission.';
const bankStory = 'A fraudulent UPI payment appeared in my transaction list and money was taken from my bank account.';
const file = (content = bankNote, name = 'proof.txt', type = 'text/plain') =>
  ({ content, name, type });

function form(overrides = {}) {
  const { files, ...fields } = {
    incidentType: 'Financial Fraud', platform: 'Bank app', description: bankStory,
    loss: '0', consent: 'true', submissionId: randomBytes(16).toString('hex'),
    files: [file()], ...overrides
  };
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) data.append(key, String(value));
  }
  for (const item of files) data.append('evidence', new Blob([item.content], { type: item.type }), item.name);
  return data;
}

async function request(path, token, status, body, method = body ? 'POST' : 'GET') {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const multipart = path === '/complaints' && method === 'POST';
  if (multipart) delete headers['Content-Type'];
  const res = await fetch(base + path, { method, headers, body: multipart ? form(body) : JSON.stringify(body) });
  const json = await res.json();
  assert.equal(res.status, status, path + ' ' + JSON.stringify(json));
  assert.equal(json.success, status < 400);
  return json.data;
}

test('registration uses authenticated identity, saves proof and hides original bytes from JSON', async () => {
  const preview = await request('/complaints/analyze', owner, 200, { description: bankStory });
  assert.equal(preview.incidentType, 'Financial Fraud');
  assert.equal(await Complaint.countDocuments(), 0);
  const item = await request('/complaints', owner, 201, {});
  assert.equal(item.user, String(ownerId));
  assert.equal(item.status, 'Under Review');
  assert.equal(item.evidenceCount, 1);
  assert.equal(item.evidence[0].readable, true);
  assert.equal(item.evidenceBytes, undefined);
  assert.ok(item.consentedAt);
  assert.equal(item.caseId, 'CY-' + item._id.toUpperCase());
  assert.deepEqual(item.statusHistory.map(row => row.status), ['Under Review']);
  const listed = (await request('/complaints', owner, 200))[0];
  assert.equal(listed.caseId, item.caseId);
  assert.equal(listed.evidenceBytes, undefined);
  const path = '/complaints/' + item._id + '/evidence/' + item.evidence[0]._id;
  await request(path, second, 404);
  await request(path, null, 401);
  for (const token of [owner, admin]) {
    const response = await fetch(base + path, { headers: { Authorization: 'Bearer ' + token } });
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-disposition'), /attachment/);
    assert.match(response.headers.get('cache-control'), /no-store/);
    assert.equal(await response.text(), bankNote);
  }
  const adminResult = await request('/admin/cases/' + item._id, admin, 200);
  assert.equal(adminResult.evidenceBytes, undefined);
  assert.equal(adminResult.evidence[0].sha256, require('node:crypto').createHash('sha256').update(bankNote).digest('hex'));
});

test('guided submission survives retries with the same ID and preserves required details', async () => {
  const draft = {
    incidentType: 'Harassment', description: 'I keep getting repeated abusive messages on my profile after blocking the sender.',
    platform: 'App', loss: 0, files: [file('Abusive messages on my social media profile.'), file('Repeated abusive comments after I blocked the sender.', 'another.txt')], submissionId: 'a'.repeat(32)
  };
  const first = await request('/complaints', owner, 201, draft);
  const repeat = await request('/complaints', owner, 200, draft);
  assert.deepEqual(repeat, first);
  assert.equal(first.submissionId, undefined);
  assert.equal(first.incidentType, draft.incidentType);
  assert.equal(first.platform, draft.platform);
  assert.equal(first.loss, 0);
  assert.equal(first.evidenceCount, 2);
  await request('/complaints', owner, 409, { ...draft, description: bankStory });
  await request('/complaints', owner, 409, { ...draft, files: [file('Different file content')] });
  assert.equal(await Complaint.countDocuments({ submissionId: draft.submissionId }), 1);
});

test('owner-only lookup and administrator-only updates share the same record', async () => {
  const item = await request('/complaints', owner, 201, { description: 'I lost access to my email after an unexpected login from another device.', incidentType: 'Account Hack' });
  const track = '/complaints/track/' + item.caseId.toLowerCase();
  const change = '/admin/cases/' + item._id + '/status';
  await request(track, null, 401);
  await request(track, second, 404);
  await request('/complaints/track/CY-' + item._id.slice(-8), second, 404);
  assert.deepEqual(await request('/complaints', second, 200), []);
  await request(change, owner, 403, { status: 'Resolved' }, 'PATCH');
  await request(change, admin, 400, { status: 'Unknown' }, 'PATCH');
  const seen = await request('/admin/cases?search=' + item.caseId, admin, 200);
  assert.deepEqual(seen.map(c => c.caseId), [item.caseId]);
  assert.equal(seen[0].evidenceBytes, undefined);
  for (const status of ['Investigating', 'Investigating', 'Resolved']) {
    const updated = await request(change, admin, 200, { status }, 'PATCH');
    assert.equal(updated.caseId, item.caseId);
    assert.equal(updated.evidenceBytes, undefined);
    assert.equal((await request(track, owner, 200)).status, status);
  }
  const final = (await request('/complaints', owner, 200)).find(c => c.caseId === item.caseId);
  assert.deepEqual(final.statusHistory.map(row => row.status), ['Under Review', 'Investigating', 'Resolved']);
  assert(final.statusHistory.every(row => Number.isFinite(Date.parse(row.changedAt))));
});

test('legacy IDs work when unambiguous and do not invent history', async () => {
  const old = { user: ownerId, incidentType: 'Other', description: 'Legacy', status: 'Pending', createdAt: new Date() };
  const a = new mongoose.Types.ObjectId('6000000000000000aabbccdd');
  const b = new mongoose.Types.ObjectId('7000000000000000aabbccdd');
  await Complaint.collection.insertOne({ ...old, _id: a });
  const path = '/complaints/track/CY-AABBCCDD';
  const record = await request(path, owner, 200);
  assert.equal(record.caseId, 'CY-' + String(a).toUpperCase());
  assert.equal(record.statusHistory, undefined);
  assert.equal(record.evidence, undefined);
  assert.equal(record.analysis?.score, undefined);
  await Complaint.collection.insertOne({ ...old, _id: b });
  await request(path, owner, 409);
  assert.equal((await request('/complaints/track/' + record.caseId, owner, 200))._id, String(a));
});

test('invalid fields do not save a case', async () => {
  const count = await Complaint.countDocuments();
  for (const invalid of [
    { incidentType: undefined }, { incidentType: 'unsupported' }, { platform: '    ' }, { platform: '***' }, { description: '.'.repeat(60) }, { platform: undefined },
    { description: '  ' }, { description: 'short' }, { description: 'a'.repeat(5001) },
    { loss: undefined }, { loss: '' }, { loss: -1 }, { loss: '0.009' }, { loss: '1e4' },
    { consent: false }, { consent: undefined }, { submissionId: 'invalid' }, { files: [] },
    { files: [file('')] }, { files: [file('    ')] }, { files: [file('test', 'proof.jpg', 'image/jpeg')] },
    { files: [file('test', 'proof.exe')] }, { files: [file(), file()] },
    { files: [file(Buffer.from([0, 1, 2]))] }, { files: [file('x'.repeat(65537))] },
    { files: [file('test', 'proof.png', 'text/plain')] }, { files: Array(6).fill(file()) }
  ]) await request('/complaints', owner, 400, invalid);
  await request('/complaints', owner, 413, { files: [file('a'.repeat(3 * 1024 * 1024 + 1))] });
  const jsonAttempt = await fetch(base + '/complaints', { method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + owner },
    body: JSON.stringify({ evidenceCount: 1, description: bankStory, analysis: { score: 100 } }) });
  assert.equal(jsonAttempt.status, 400);
  await request('/complaints/track/malformed', owner, 400);
  assert.equal(await Complaint.countDocuments(), count);
});

test('concurrent retries create one case per owner and share one receipt', async () => {
  const draft = { description: bankStory, submissionId: 'b'.repeat(32) };
  const submit = async () => {
    const response = await fetch(base + '/complaints', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + owner },
      body: form(draft)
    });
    return { code: response.status, data: (await response.json()).data };
  };
  const attempts = await Promise.all([submit(), submit(), submit()]);
  assert.deepEqual(attempts.map(r => r.code).sort(), [200, 200, 201]);
  assert.equal(new Set(attempts.map(r => r.data.caseId)).size, 1);
  const other = await request('/complaints', second, 201, draft);
  assert.notEqual(other.caseId, attempts[0].data.caseId);
  assert.equal(await Complaint.countDocuments({ submissionId: draft.submissionId }), 2);
});

test('dashboard counts match the stored cases and include zero when none are open', async () => {
  const viewer = await User.create({ name: 'Totals test', email: 'totals@example.com', role: 'user' });
  const account = jwt.sign({ id: viewer.id }, process.env.JWT_SECRET, { expiresIn: '5m' });
  const example = await request('/complaints', account, 201, { description: bankStory });
  assert.equal((await request('/complaints/stats', account, 200)).pending, 1);
  await request('/admin/cases/' + example._id + '/status', admin, 200, { status: 'Resolved' }, 'PATCH');
  const stats = await request('/complaints/stats', account, 200);
  assert.equal(stats.total, 1);
  assert.equal(stats.pending, 0);
  assert.equal(stats.resolved, 1);
  const all = await request('/admin/stats', admin, 200);
  assert.equal(all.totalCases, await Complaint.countDocuments());
  assert.equal(all.resolvedCases, await Complaint.countDocuments({ status: 'Resolved' }));
});

test('a client cannot submit its own score or force a status', async () => {
  await request('/complaints', owner, 400, { score: '100', status: 'Resolved' });
});

test('local AI uses both inputs and defers unrelated evidence without inventing percentages', async t => {
  const unrelated = await request('/complaints', owner, 201, {
    files: [file('A recipe for apple cake with flour, milk, eggs and butter.')]
  });
  assert.equal(unrelated.analysis.state, 'review');
  assert.equal(unrelated.analysis.score, undefined);
  const example = await request('/complaints', owner, 201, { loss: '125.50' });
  const model = require('../utils/triageModel');
  if (!await model.read('tokenizer.json').then(() => true, () => false)) {
    assert.equal(example.analysis.state, 'review');
    assert.equal(example.analysis.score, undefined);
    return t.skip('Run npm run setup:triage to exercise real model inference.');
  }
  assert.equal(example.analysis.state, 'scored');
  assert.equal(example.loss, 125.5);
  assert.ok(example.analysis.score >= 0 && example.analysis.score <= 100);
  const differentProof = await request('/complaints', owner, 201, {
    loss: '125.50', files: [file('An unknown seller requested a payment, but I have not paid anything.')]
  });
  assert.ok(differentProof.analysis.state === 'review' || differentProof.analysis.score !== example.analysis.score);
  const readBack = await request('/complaints/track/' + example.caseId, owner, 200);
  assert.deepEqual(readBack.analysis, example.analysis);
  assert.equal(readBack.evidenceBytes, undefined);
});

test('OCR reads screenshots and a blank image never contributes to a score', async () => {
  const sharp = require('sharp');
  const img = await sharp(Buffer.from('<svg width="1200" height="175" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="white"/><text x="40" y="100" font-family="sans-serif" font-size="38" fill="black">UPI payment successful. Your account was debited.</text></svg>')).png().toBuffer();
  const item = await request('/complaints', owner, 201, { files: [file(img, 'proof.png', 'image/png')] });
  assert.equal(item.evidence[0].readable, true);
  if (await require('../utils/triageModel').read('tokenizer.json').then(() => true, () => false)) {
    assert.equal(item.analysis.state, 'scored');
  }
  const blank = await sharp({ create: { width: 320, height: 180, channels: 3, background: 'white' } }).jpeg().toBuffer();
  const other = await request('/complaints', owner, 201, { files: [file(blank, 'blank.jpg', 'image/jpeg')] });
  assert.equal(other.evidence[0].readable, false);
  assert.equal(other.evidence[0].assessment, 'unreadable');
  if (item.analysis.state === 'scored') {
    assert.equal(other.analysis.basis, 'description');
    assert.equal(other.analysis.state, 'scored');
    assert.match(other.analysis.explanation, /Only the description/);
    const withLoss = await request('/complaints', owner, 201, { loss: '20000', files: [file(blank, 'blank.jpg', 'image/jpeg')] });
    assert.equal(withLoss.analysis.score, other.analysis.score);
  } else assert.equal(other.analysis.score, undefined);
  await request('/complaints', owner, 400, { description: 'x'.repeat(70), files: [file(blank, 'blank.jpg', 'image/jpeg')] });
  const neither = await request('/complaints', owner, 201, { description: 'The wooden table in the kitchen has blue plates and a green tablecloth.', files: [file(blank, 'blank.jpg', 'image/jpeg')] });
  assert.equal(neither.analysis.state, 'review');
  assert.equal(neither.analysis.score, undefined);
});

// Tiny in-memory receipt with a real text layer, no external documents.
function makePdf() {
  const stream = 'BT /F1 10 Tf 20 100 Td (' + bankNote + ') Tj ET';
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Count 1 /Kids [3 0 R] >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 640 160] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream'];
  let pdf = '%PDF-1.4\n';
  let offsets = '0000000000 65535 f \n';
  objects.forEach((obj, i) => {
    offsets += String(pdf.length).padStart(10, '0') + ' 00000 n \n';
    pdf += (i + 1) + ' 0 obj\n' + obj + '\nendobj\n';
  });
  return pdf + 'xref\n0 6\n' + offsets + 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + pdf.length + '\n%%EOF';
}

test('text PDF analysis, file integrity checks and malformed PDF rejection', async () => {
  const pdf = text => file(text, 'receipt.pdf', 'application/pdf');
  const item = await request('/complaints', owner, 201, { files: [pdf(makePdf())] });
  assert.equal(item.evidence[0].readable, true);
  if (await require('../utils/triageModel').read('tokenizer.json').then(() => true, () => false)) {
    assert.equal(item.analysis.state, 'scored');
  }
  const path = '/complaints/' + item._id + '/evidence/' + item.evidence[0]._id;
  await Complaint.updateOne({ _id: item._id }, { $set: { 'evidenceBytes.0': Buffer.from('different') } });
  await request(path, owner, 409);
  await request('/complaints', owner, 400, { files: [pdf('%PDF-1.4\nmissing pages\n%%EOF')] });
});

test('missing model files never produce a made-up AI score', async () => {
  const { execFileSync } = require('node:child_process');
  const os = require('node:os');
  const path = require('node:path');
  const empty = path.join(os.tmpdir(), 'cybersense-no-cache-' + randomBytes(12).toString('hex'));
  const output = execFileSync(process.execPath, ['-e',
    "require('./utils/triage').assess('Someone has taken money from my account.', ['Money has been taken.'], 20).then(x => console.log(JSON.stringify(x)))"
  ], { cwd: path.resolve(__dirname, '..'), env: { ...process.env, HOME: empty, USERPROFILE: empty } });
  const result = JSON.parse(output.toString());
  assert.equal(result.state, 'review');
  assert.equal(result.score, undefined);
  assert.match(result.explanation, /unavailable/);
});

async function preview(files, { token = owner, consent = 'true', status = 200, report = bankStory } = {}) {
  const data = new FormData();
  data.append('description', report);
  data.append('checkConsent', consent);
  for (const f of files) data.append('evidence', new Blob([f.content], { type: f.type }), f.name);
  const response = await fetch(base + '/complaints/evidence/check', {
    method: 'POST', headers: token ? { Authorization: 'Bearer ' + token } : {}, body: data
  });
  assert.equal(response.status, status);
  if (status === 200) assert.match(response.headers.get('Cache-Control'), /no-store/);
  return (await response.json()).data;
}

test('preview is private, temporary and discloses no extracted text, bytes or priority', async () => {
  const before = await Complaint.countDocuments();
  await preview([file()], { token: null, status: 401 });
  await preview([file()], { consent: 'false', status: 400 });
  await preview([], { status: 400 });
  await preview([file('corrupt', 'broken.pdf', 'application/pdf')], { status: 400 });
  const check = await preview([file()]);
  assert.equal(check.evidence.length, 1);
  assert.equal(check.evidence[0].readable, true);
  assert.deepEqual(Object.keys(check.evidence[0]).sort(), ['assessment', 'method', 'readable']);
  assert.equal(check.score, undefined);
  assert.equal(check.caseId, undefined);
  assert.ok(!JSON.stringify(check).includes(bankNote));
  assert.equal(await Complaint.countDocuments(), before);
});

const modelAvailable = () => require('../utils/triageModel').read('tokenizer.json').then(() => true, () => false);

test('the server reassesses changed evidence and defers a questionable connection', async t => {
  if (!await modelAvailable()) return t.skip('Set up the local model first.');
  const before = await preview([file()]);
  assert.equal(before.evidence[0].assessment, 'matched');
  const changed = await request('/complaints', owner, 201, {
    files: [file('A recipe for apple cake with flour, milk, eggs and butter.')]
  });
  assert.equal(changed.evidence[0].assessment, 'uncertain');
  assert.equal(changed.analysis.state, 'review');
  assert.equal(changed.analysis.score, undefined);
});

test('partial evidence includes only readable matches and survives tracking', async t => {
  if (!await modelAvailable()) return t.skip('Set up the local model first.');
  const image = await require('sharp')({ create: { width: 200, height: 100, channels: 3, background: 'white' } }).png().toBuffer();
  const files = [file(image, 'unclear.png', 'image/png'), file()];
  const check = await preview(files);
  assert.equal(check.basis, 'partial');
  assert.deepEqual(check.evidence.map(f => f.assessment), ['unreadable', 'matched']);
  const item = await request('/complaints', owner, 201, { files });
  assert.equal(item.analysis.basis, 'partial');
  const tracked = await request('/complaints/track/' + item.caseId, owner, 200);
  assert.deepEqual(tracked.evidence, item.evidence);
  assert.equal(tracked.analysis.score, (await request('/complaints', owner, 201, {})).analysis.score);
});

test('common Hindi payment terms can match English and unsupported descriptions still need review', async t => {
  if (!await modelAvailable()) return t.skip('Set up the local model first.');
  const hindi = 'मेरे बैंक खाते से मेरी अनुमति के बिना यूपीआई भुगतान के लिए पैसे काट लिए गए।';
  const check = await preview([file(hindi)]);
  assert.equal(check.evidence[0].assessment, 'matched');
  const item = await request('/complaints', owner, 201, { description: hindi });
  assert.equal(item.analysis.basis, 'combined');
  assert.match(item.analysis.explanation, /glossary/);
  const unclear = await preview([file()], { report: 'यह एक साधारण कहानी है जिसमें एक आदमी और उसके परिवार के बारे में लिखा हुआ है।' });
  assert.ok(unclear.warning);
  assert.equal(unclear.basis, undefined);
  const negation = await preview([file()], { report: 'मेरे बैंक खाते से यूपीआई भुगतान के लिए कोई भी पैसे नहीं काटे गए हैं।' });
  assert.ok(negation.warning);
  assert.equal(negation.basis, undefined);
});

// Binary JPEG image embedded in a small PDF without selectable text.
async function scanFixture() {
  const svg = '<svg width="1200" height="180" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#202020"/><text x="35" y="100" font-family="sans-serif" font-size="38" fill="#eeeeee">UPI payment successful. Your account was debited.</text></svg>';
  return require('sharp')(Buffer.from(svg)).jpeg().toBuffer();
}

function scannedPdf(image, blankPage = false) {
  const stream = 'q 600 0 0 90 0 0 cm /Im0 Do Q';
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Count ' + (blankPage ? '2 /Kids [3 0 R 6 0 R]' : '1 /Kids [3 0 R]') + ' >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 90] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /XObject /Subtype /Image /Width 1200 /Height 180 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' +
      image.length + ' >>\nstream\n' + image.toString('latin1') + '\nendstream',
    '<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream'];
  if (blankPage) objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 90] /Resources << >> >>');
  let doc = '%PDF-1.4\n';
  let offsets = '0000000000 65535 f \n';
  objects.forEach((obj, i) => {
    offsets += String(doc.length).padStart(10, '0') + ' 00000 n \n';
    doc += (i + 1) + ' 0 obj\n' + obj + '\nendobj\n';
  });
  const size = objects.length + 1;
  return Buffer.from(doc + 'xref\n0 ' + size + '\n' + offsets + 'trailer\n<< /Size ' + size +
    ' /Root 1 0 R >>\nstartxref\n' + doc.length + '\n%%EOF', 'latin1');
}

test('dark JPEG and image-only PDF both yield text and an unreadable page is identified', async () => {
  const image = await scanFixture();
  const files = [file(image, 'dark.jpg', 'image/jpeg'), file(scannedPdf(image), 'scan.pdf', 'application/pdf')];
  const result = await preview(files);
  assert.deepEqual(result.evidence.map(f => f.method), ['ocr', 'ocr']);
  assert.deepEqual(result.evidence.map(f => f.readable), [true, true]);
  const pdf = file(scannedPdf(image, true), 'multiscan.pdf', 'application/pdf');
  const record = await request('/complaints', owner, 201, { files: [pdf] });
  assert.deepEqual(record.evidence[0].skippedPages, [2]);
  if (await modelAvailable()) {
    assert.equal(result.basis, 'combined');
    assert.equal(record.analysis.basis, 'partial');
  }
});

test('quick checks require login and never create cases or accept a supplied score', async () => {
  const before = await Complaint.countDocuments();
  const path = '/complaints/quick-check';
  await request(path, null, 401, { text: bankStory });
  await request(path, owner, 400, { text: 'short' });
  await request(path, owner, 400, { text: 'x'.repeat(5001) });
  const result = await request(path, owner, 200, { text: bankStory, score: -1 });
  if (await modelAvailable()) {
    assert.equal(result.analysis.state, 'scored');
    assert.ok(result.analysis.score >= 0 && result.analysis.score <= 100);
  } else assert.equal(result.analysis.score, undefined);
  const unknown = await request(path, owner, 200, { text: 'xxxxxxxxxxxxxxxxxxx' });
  assert.equal(unknown.analysis.score, undefined);
  assert.equal(await Complaint.countDocuments(), before);
});

test('quick file check accepts one JPEG, returns no raw proof and saves no case', async () => {
  const before = await Complaint.countDocuments();
  const image = new Blob([await scanFixture()], { type: 'image/jpeg' });
  const body = new FormData();
  const send = () => fetch(base + '/complaints/quick-check', {
    method: 'POST', headers: { Authorization: 'Bearer ' + owner }, body
  });
  body.append('evidence', image, 'example.jpg');
  const response = await send();
  assert.equal(response.status, 200);
  assert.match(response.headers.get('cache-control') || '', /no-store/);
  const { data } = await response.json();
  assert.ok(data.analysis && data.method);
  assert.equal(data.text, undefined);
  assert.equal(data.files, undefined);
  body.append('evidence', image, 'second.jpg');
  assert.equal((await send()).status, 400);
  assert.equal(await Complaint.countDocuments(), before);
});

test('combined OTP disclosure and unauthorised payment give both precautions without adding scores', async t => {
  if (!await modelAvailable()) return t.skip('Set up local model first.');
  const text = 'I received a fraudulent call from someone claiming to be a bank manager. He requested my OTP for KYC verification. After sharing it, an unauthorized UPI transaction of Rs 50000 was made from my bank account. My money was stolen and I am unable to access my banking account.';
  const { analysis } = await request('/complaints/quick-check', owner, 200, { text });
  assert.equal(analysis.score, 89);
  assert.match(analysis.category, /unauthorised transfer/);
  assert.match(analysis.category, /credential disclosure/);
  assert.match(analysis.action, /bank/);
  assert.match(analysis.action, /sessions/);
  const receipt = await request('/complaints', owner, 201, { description: text, loss: 50000 });
  assert.equal(receipt.analysis.category, analysis.category);
  assert.equal(receipt.analysis.rubric, 'triage-v3');
  assert.equal(receipt.analysis.basis, 'combined');
  const denied = await request('/complaints/quick-check', owner, 200,
    { text: 'The bank confirmed no unauthorized UPI payment was made from my account.' });
  assert.equal(denied.analysis.score, undefined);
  const requestOnly = await request('/complaints/quick-check', owner, 200,
    { text: 'A caller asked for my OTP and password for a bank account. I did not share any codes.' });
  assert.doesNotMatch(requestOnly.analysis.category || '', /credential disclosure/);
});

test('preview and submission reject repeated filler words', async () => {
  const report = 'testing '.repeat(10);
  await preview([file()], { report, status: 400 });
  await request('/complaints', owner, 400, { description: report });
});
