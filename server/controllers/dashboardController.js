const Incident = require('../models/Incident');

async function getStats(req, res, next) {
  try {
    const match = req.user.role === 'ENGINEER'
      ? { assignedTo: req.user._id }
      : {};

    const [stats] = await Incident.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          open: {
            $sum: { $cond: [{ $eq: ['$status', 'OPEN'] }, 1, 0] },
          },
          inProgress: {
            $sum: { $cond: [{ $eq: ['$status', 'IN_PROGRESS'] }, 1, 0] },
          },
          resolved: {
            $sum: { $cond: [{ $eq: ['$status', 'RESOLVED'] }, 1, 0] },
          },
        },
      },
    ]);

    return res.status(200).json({
      success: true,
      data: {
        total: stats ? stats.total : 0,
        open: stats ? stats.open : 0,
        inProgress: stats ? stats.inProgress : 0,
        resolved: stats ? stats.resolved : 0,
      },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getStats };
