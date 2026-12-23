const Complaint = require('../models/Complaint');
const User = require('../models/User');

const ALLOWED_STATUSES = [
  'Pending',
  'Under Review',
  'Investigating',
  'Resolved'
];


// @desc    Get admin dashboard statistics
// @route   GET /api/admin/stats
// @access  Private/Admin
exports.getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalCases,
      resolvedCases,
      underReviewCases,
      investigatingCases,
      pendingCases
    ] = await Promise.all([
      User.countDocuments(),
      Complaint.countDocuments(),
      Complaint.countDocuments({ status: 'Resolved' }),
      Complaint.countDocuments({ status: 'Under Review' }),
      Complaint.countDocuments({ status: 'Investigating' }),
      Complaint.countDocuments({ status: 'Pending' })
    ]);

    const typeAggregation = await Complaint.aggregate([
      {
        $group: {
          _id: '$incidentType',
          count: { $sum: 1 }
        }
      },
      {
        $sort: {
          count: -1
        }
      }
    ]);

    const chartData = typeAggregation.map(item => ({
      name: item._id,
      value: item.count
    }));

    res.status(200).json({
      success: true,
      data: {
        totalUsers,
        totalCases,
        resolvedCases,
        underReviewCases,
        investigatingCases,
        pendingCases,
        chartData
      }
    });
  } catch (err) {
    console.error('[ADMIN] Dashboard stats error:', err);

    res.status(500).json({
      success: false,
      error: 'Server Error'
    });
  }
};


// @desc    Get all cases
// @route   GET /api/admin/cases
// @access  Private/Admin
exports.getCases = async (req, res) => {
  try {
    const {
      search = '',
      status = '',
      incidentType = ''
    } = req.query;

    const query = {};

    if (status) {
      query.status = status;
    }

    if (incidentType) {
      query.incidentType = incidentType;
    }

    let cases = await Complaint.find(query)
      .populate('user', 'name email profilePicture createdAt')
      .sort('-createdAt')
      .lean();

    if (search.trim()) {
      const searchText = search.trim().toLowerCase();

      cases = cases.filter(caseItem => {
        const userName = caseItem.user?.name?.toLowerCase() || '';
        const userEmail = caseItem.user?.email?.toLowerCase() || '';
        const incident = caseItem.incidentType?.toLowerCase() || '';
        const description = caseItem.description?.toLowerCase() || '';
        const caseId = caseItem._id?.toString().toLowerCase() || '';

        return (
          userName.includes(searchText) ||
          userEmail.includes(searchText) ||
          incident.includes(searchText) ||
          description.includes(searchText) ||
          caseId.includes(searchText)
        );
      });
    }

    res.status(200).json({
      success: true,
      count: cases.length,
      data: cases
    });
  } catch (err) {
    console.error('[ADMIN] Get cases error:', err);

    res.status(500).json({
      success: false,
      error: 'Server Error'
    });
  }
};


// @desc    Get single case
// @route   GET /api/admin/cases/:id
// @access  Private/Admin
exports.getCaseById = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id)
      .populate('user', 'name email profilePicture createdAt')
      .lean();

    if (!complaint) {
      return res.status(404).json({
        success: false,
        error: 'Case not found'
      });
    }

    res.status(200).json({
      success: true,
      data: complaint
    });
  } catch (err) {
    console.error('[ADMIN] Get case error:', err);

    res.status(500).json({
      success: false,
      error: 'Invalid case ID'
    });
  }
};


// @desc    Update case status
// @route   PATCH /api/admin/cases/:id/status
// @access  Private/Admin
exports.updateCaseStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid case status'
      });
    }

    const complaint = await Complaint.findByIdAndUpdate(
      req.params.id,
      { status },
      {
        new: true,
        runValidators: true
      }
    )
      .populate('user', 'name email profilePicture createdAt');

    if (!complaint) {
      return res.status(404).json({
        success: false,
        error: 'Case not found'
      });
    }

    res.status(200).json({
      success: true,
      data: complaint
    });
  } catch (err) {
    console.error('[ADMIN] Update case status error:', err);

    res.status(400).json({
      success: false,
      error: err.message
    });
  }
};


// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private/Admin
exports.getUsers = async (req, res) => {
  try {
    const { search = '' } = req.query;

    const query = {};

    if (search.trim()) {
      query.$or = [
        {
          name: {
            $regex: search.trim(),
            $options: 'i'
          }
        },
        {
          email: {
            $regex: search.trim(),
            $options: 'i'
          }
        }
      ];
    }

    const users = await User.find(query)
      .select('name email role profilePicture createdAt')
      .sort('-createdAt')
      .lean();

    const userIds = users.map(user => user._id);

    const complaintCounts = await Complaint.aggregate([
      {
        $match: {
          user: {
            $in: userIds
          }
        }
      },
      {
        $group: {
          _id: '$user',
          count: {
            $sum: 1
          }
        }
      }
    ]);

    const countMap = new Map(
      complaintCounts.map(item => [
        item._id.toString(),
        item.count
      ])
    );

    const data = users.map(user => ({
      ...user,
      complaintCount: countMap.get(user._id.toString()) || 0
    }));

    res.status(200).json({
      success: true,
      count: data.length,
      data
    });
  } catch (err) {
    console.error('[ADMIN] Get users error:', err);

    res.status(500).json({
      success: false,
      error: 'Server Error'
    });
  }
};