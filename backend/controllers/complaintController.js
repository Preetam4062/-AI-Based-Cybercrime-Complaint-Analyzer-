const { createHash } = require('node:crypto');
const { extname } = require('node:path');
const { examine } = require('../utils/evidence');
const Complaint = require('../models/Complaint');
const analyze = require('../utils/complaintAnalysis');

const fail = (res, status, error) => res.status(status).json({ success: false, error });

function hasDetails(value) {
  const letters = value.match(/\p{L}/gu) || [];
  const words = value.toLowerCase().match(/\p{L}[\p{L}\p{M}]*/gu) || [];
  // Do not require spaces in scripts such as Chinese or Japanese.
  return letters.length >= 8 && (new Set(words).size >= 3 ||
    (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u.test(value) &&
      new Set(letters).size >= 5));
}

function readDescription(value) {
  return typeof value === 'string' && value.trim().length <= 5000 ? value.trim() : '';
}

// @desc    Get all complaints for logged-in user
// @route   GET /api/complaints
// @access  Private
exports.getComplaints = async (req, res) => {
  try {
    const complaints = await Complaint.find({
      user: req.user.id
    })
      .sort('-createdAt')
      .lean();

    res.status(200).json({
      success: true,
      count: complaints.length,
      data: complaints.map(item => Complaint.present(item))
    });
  } catch (err) {
    console.error('[COMPLAINTS] Get complaints error:', err);

    res.status(500).json({
      success: false,
      error: 'Server Error'
    });
  }
};


// GET /api/complaints/track/:reference. Always scope the lookup to the signed-in user.
exports.trackComplaint = async (req, res) => {
  const key = req.params.reference.trim().replace(/^CY-/i, '').toLowerCase();
  const owner = req.user.id;
  let complaint;
  if (/^[0-9a-f]{24}$/.test(key)) {
    complaint = await Complaint.findOne({ user: owner, _id: key }).lean();
  } else if (/^[0-9a-f]{8}$/.test(key)) {
    // Older Cases screens displayed only the last 8 characters of the Mongo ID.
    const matches = await Complaint.find({
      user: owner,
      $expr: { $eq: [{ $substrBytes: [{ $toString: '$_id' }, 16, 8] }, key] }
    }).limit(2).lean();
    if (matches.length > 1) {
      return fail(res, 409, 'More than one case matches. Copy the full reference from Cases.');
    }
    complaint = matches[0];
  } else {
    return fail(res, 400, 'Copy a valid reference from Cases.');
  }
  if (!complaint) return fail(res, 404, 'Case not found in your account.');
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, data: Complaint.present(complaint) });
};

async function checkFiles(req, res, description, loss) {
  const result = await examine(description, loss, req.files);
  if (result.invalid) {
    fail(res, 400, 'Use an intact image, plain text or unlocked PDF of up to five pages.');
    return;
  }
  if (result.busy) {
    fail(res, 503, 'The evidence check is busy. Please retry or use a smaller file.');
    return;
  }
  return result;
}

// The signed-in check saves no case and never returns extracted text.
// Submission checks the final bytes independently of the preview.
exports.previewEvidence = async (req, res) => {
  const description = readDescription(req.body?.description);
  if (req.body?.checkConsent !== 'true' || description.length < 50 ||
      !hasDetails(description)) {
    return fail(res, 400, 'Enter your description and choose Check files to continue.');
  }
  const result = await checkFiles(req, res, description, 0);
  if (!result) return;
  const { evidence, analysis } = result;
  res.json({ success: true, data: {
    evidence, basis: analysis.basis,
    warning: analysis.state === 'review' ? analysis.explanation : undefined
  } });
};

// Registration requires reviewed details and real attachments for both UI entry points.
exports.createComplaint = async (req, res) => {
  const { incidentType, platform, loss, consent, submissionId } = req.body || {};
  const description = readDescription(req.body?.description);
  if (!Complaint.incidentTypes.includes(incidentType)) return fail(res, 400, 'Choose an incident category.');
  if (typeof platform !== 'string' || !/[\p{L}\p{N}]/u.test(platform) || platform.trim().length > 200) {
    return fail(res, 400, 'Enter a platform of up to 200 characters.');
  }
  if (description.length < 50 || !hasDetails(description)) return fail(res, 400, 'Use 50 to 5,000 characters. Describe what happened in a few different words.');
  if (typeof loss !== 'string' || !/^\d{1,12}(?:\.\d{1,2})?$/.test(loss)) {
    return fail(res, 400, 'Enter the financial loss in rupees, or 0 for no loss.');
  }
  if (consent !== 'true') return fail(res, 400, 'Confirm the complaint and consent to review.');
  if (typeof submissionId !== 'string' || !/^[0-9a-f]{32}$/.test(submissionId)) {
    return fail(res, 400, 'Invalid submission reference.');
  }

  const fields = { description, incidentType, platform: platform.trim(), loss: Number(loss) };
  const user = req.user.id;
  const findPrevious = () => Complaint.findOne({ user, submissionId }).lean();
  const replay = item => {
    if (!item || Object.entries(fields).some(([k, v]) => item[k] !== v) ||
        item.evidence?.length !== req.files.length ||
        req.files.some((f, i) => item.evidence[i].sha256 !== f.sha256 || item.evidence[i].name !== f.originalname)) {
      return fail(res, 409, 'Submission reference already used. Check Cases before submitting again.');
    }
    return res.json({ success: true, data: Complaint.present(item) });
  };
  const previous = await findPrevious();
  if (previous) return replay(previous);

  const result = await checkFiles(req, res, description, fields.loss);
  if (!result) return;
  const evidence = req.files.map((f, i) => ({
    name: f.originalname, size: f.size, type: f.mimetype, sha256: f.sha256, ...result.evidence[i]
  }));
  const now = new Date();
  const status = 'Under Review';
  try {
    const item = await Complaint.create({
      ...fields, user, submissionId, status, createdAt: now, consentedAt: now,
      evidence, evidenceCount: evidence.length, evidenceBytes: req.files.map(f => f.buffer),
      analysis: result.analysis, statusHistory: [{ status, changedAt: now }]
    });
    return res.status(201).json({ success: true, data: Complaint.present(item) });
  } catch (err) {
    if (err.code !== 11000) throw err;
    return replay(await findPrevious());
  }
};

exports.downloadEvidence = async (req, res) => {
  const { id, fileId } = req.params;
  const missing = () => fail(res, 404, 'Attachment not found.');
  if (![id, fileId].every(v => /^[a-f0-9]{24}$/i.test(v))) return missing();
  const filter = { _id: id, 'evidence._id': fileId };
  if (req.user.role !== 'admin') filter.user = req.user.id;
  const item = await Complaint.findOne(filter).select('evidence +evidenceBytes');
  if (!item) return missing();
  const i = item.evidence.findIndex(f => String(f._id) === fileId.toLowerCase());
  const bytes = item.evidenceBytes?.[i];
  if (!bytes) return missing();
  const meta = item.evidence[i];
  if (createHash('sha256').update(bytes).digest('hex') !== meta.sha256) {
    return fail(res, 409, 'File integrity check failed. Contact the administrator.');
  }
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Content-Security-Policy', "default-src 'none'; sandbox");
  res.attachment('evidence-' + fileId + extname(meta.name).toLowerCase());
  res.type('application/octet-stream').send(Buffer.from(bytes));
};

// @desc    Get dashboard statistics for logged-in user
// @route   GET /api/complaints/stats
// @access  Private
exports.getStats = async (req, res) => {
  try {
    const complaints = await Complaint.find({
      user: req.user.id
    }).lean();

    const total = complaints.length;

    const resolved = complaints.filter(
      complaint => complaint.status === 'Resolved'
    ).length;

    const pending = complaints.filter(
      complaint => complaint.status !== 'Resolved'
    ).length;

    const typeCounts = complaints.reduce((acc, complaint) => {
      const type = complaint.incidentType || 'Other';

      acc[type] = (acc[type] || 0) + 1;

      return acc;
    }, {});

    const chartData = Object.entries(typeCounts).map(
      ([name, value]) => ({
        name,
        value
      })
    );

    res.status(200).json({
      success: true,
      data: {
        total,
        resolved,
        pending,
        chartData
      }
    });
  } catch (err) {
    console.error('[COMPLAINTS] Get stats error:', err);

    res.status(500).json({
      success: false,
      error: 'Server Error'
    });
  }
};


// Legacy text preview is read-only. It cannot register a case or set its AI priority.
exports.analyzeComplaint = (req, res) => {
  const description = readDescription(req.body?.description);
  if (!description) return fail(res, 400, 'Enter a description of up to 5,000 characters.');
  const { incidentType, analysis } = analyze(description);
  res.json({ success: true, data: { ...analysis, incidentType } });
};
