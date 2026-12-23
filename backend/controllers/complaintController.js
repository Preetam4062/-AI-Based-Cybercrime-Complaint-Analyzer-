const Complaint = require('../models/Complaint');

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
      data: complaints
    });
  } catch (err) {
    console.error('[COMPLAINTS] Get complaints error:', err);

    res.status(500).json({
      success: false,
      error: 'Server Error'
    });
  }
};


// @desc    Submit a new complaint
// @route   POST /api/complaints
// @access  Private
exports.createComplaint = async (req, res) => {
  try {
    const { incidentType, description } = req.body;

    if (!incidentType) {
      return res.status(400).json({
        success: false,
        error: 'Incident type is required'
      });
    }

    if (!description || !description.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Complaint description is required'
      });
    }

    const complaint = await Complaint.create({
      user: req.user.id,
      incidentType,
      description: description.trim(),
      status: 'Under Review'
    });

    res.status(201).json({
      success: true,
      data: complaint
    });
  } catch (err) {
    console.error('[COMPLAINTS] Create complaint error:', err);

    res.status(400).json({
      success: false,
      error: err.message
    });
  }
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


// @desc    Analyze a security complaint
// @route   POST /api/complaints/analyze
// @access  Private
exports.analyzeComplaint = async (req, res) => {
  try {
    const { description } = req.body;

    if (!description || !description.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Complaint description is required'
      });
    }

    const text = description.toLowerCase();

    let category = 'Suspicious Activity';
    let risk = 'MEDIUM';

    let explanation =
      'The submitted complaint contains potentially suspicious security-related content.';

    let action =
      'Do not interact with suspicious links or files. Preserve the evidence and report the incident.';

    // Phishing / Credential Theft
    if (
      text.includes('password') ||
      text.includes('otp') ||
      text.includes('verify account') ||
      text.includes('login')
    ) {
      category = 'Phishing / Credential Theft';
      risk = 'HIGH';

      explanation =
        'The complaint contains indicators commonly associated with phishing or attempts to obtain account credentials.';

      action =
        'Do not provide passwords or OTPs. Avoid clicking links and report the message to the relevant service provider.';
    }

    // Malware
    else if (
      text.includes('virus') ||
      text.includes('malware') ||
      text.includes('ransomware') ||
      text.includes('trojan')
    ) {
      category = 'Malware';
      risk = 'HIGH';

      explanation =
        'The complaint mentions potentially malicious software or activity that may compromise a device or system.';

      action =
        'Disconnect the affected device from the network if necessary, preserve evidence, and run a trusted security scan.';
    }

    // Financial Fraud
    else if (
      text.includes('money') ||
      text.includes('payment') ||
      text.includes('bank') ||
      text.includes('transaction')
    ) {
      category = 'Financial / Fraud';
      risk = 'HIGH';

      explanation =
        'The complaint contains financial or transaction-related indicators that may be associated with fraud.';

      action =
        'Contact your bank or payment provider immediately and do not share financial credentials or verification codes.';
    }

    res.status(200).json({
      success: true,
      data: {
        category,
        risk,
        explanation,
        action
      }
    });
  } catch (err) {
    console.error('[COMPLAINTS] Analyze complaint error:', err);

    res.status(500).json({
      success: false,
      error: err.message
    });
  }
};