const mongoose = require('mongoose');

const STATUSES = ['Pending', 'Under Review', 'Investigating', 'Resolved'];
const INCIDENT_TYPES = [
  'Phishing', 'Malware', 'Data Breach', 'Identity Theft',
  'Account Hack', 'Financial Fraud', 'Harassment', 'Other'
];

const ComplaintSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.ObjectId, ref: 'User', required: true, index: true },
  incidentType: { type: String, required: true, enum: INCIDENT_TYPES },
  description: { type: String, required: true, trim: true, maxlength: 5000 },
  platform: { type: String, trim: true, maxlength: 200 },
  loss: { type: Number, min: 0 },
  evidenceCount: { type: Number, min: 0, max: 5 },
  consentedAt: Date,
  evidence: { type: [new mongoose.Schema({
    name: String, type: String, size: Number, sha256: String, readable: Boolean,
    method: { type: String, enum: ['text', 'pdf', 'ocr', 'mixed'] },
    assessment: { type: String, enum: ['matched', 'uncertain', 'unreadable', 'limited', 'unchecked'] },
    skippedPages: { type: [Number], default: undefined }
  })], default: undefined },
  // Save originals and metadata atomically. Ordinary queries skip file bytes.
  evidenceBytes: { type: [Buffer], select: false, default: undefined },
  status: { type: String, enum: STATUSES, default: 'Pending', index: true },
  statusHistory: [{
    _id: false,
    status: { type: String, enum: STATUSES, required: true },
    changedAt: { type: Date, required: true }
  }],
  analysis: {
    state: { type: String, enum: ['scored', 'review'] },
    basis: { type: String, enum: ['combined', 'partial', 'description'] },
    score: { type: Number, min: 0, max: 100 },
    model: String,
    rubric: String,
    category: String,
    risk: String,
    explanation: String,
    action: String
  },
  aiConfidenceScore: { type: Number, min: 0, max: 100 },
  createdAt: { type: Date, default: Date.now, index: true },
  submissionId: { type: String, select: false }
});

// A retry of a submitted form must not file another complaint. Old records have no key.
ComplaintSchema.index({ user: 1, submissionId: 1 }, {
  unique: true, partialFilterExpression: { submissionId: { $type: 'string' } }
});

ComplaintSchema.statics.statuses = STATUSES;
ComplaintSchema.statics.incidentTypes = INCIDENT_TYPES;

// One stable, collision-free reference for old and new cases. No backfill required.
ComplaintSchema.statics.present = (doc) => {
  const data = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  delete data.submissionId;
  delete data.evidenceBytes;
  data.caseId = 'CY-' + String(data._id).toUpperCase();
  return data;
};

module.exports = mongoose.model('Complaint', ComplaintSchema);
