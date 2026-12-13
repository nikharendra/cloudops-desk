
const User = require('../models/User');

async function listEngineers(req, res, next) {
  try {
    const engineers = await User.find({ role: 'ENGINEER' })
      .select('name email')
      .sort({ name: 1 });

    return res.status(200).json({
      success: true,
      data: { engineers },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { listEngineers };
