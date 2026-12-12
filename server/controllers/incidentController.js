const mongoose = require('mongoose');
const Incident = require('../models/Incident');
const User = require('../models/User');

const SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED'];

function sendError(res, statusCode, message) {
  return res.status(statusCode).json({
    success: false,
    message,
  });
}

function isValidText(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidObjectId(value) {
  return typeof value === 'string' && mongoose.isValidObjectId(value);
}

async function createIncident(req, res, next) {
  try {
    const { title, description, severity } = req.body || {};

    if (!isValidText(title) || !isValidText(description)) {
      return sendError(res, 400, 'Title and description are required.');
    }

    if (severity !== undefined && !SEVERITIES.includes(severity)) {
      return sendError(res, 400, 'Severity must be LOW, MEDIUM, HIGH, or CRITICAL.');
    }

    const incident = await Incident.create({
      title: title.trim(),
      description: description.trim(),
      ...(severity !== undefined ? { severity } : {}),
      createdBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      data: { incident },
    });
  } catch (error) {
    return next(error);
  }
}

async function listIncidents(req, res, next) {
  try {
    const { status, severity } = req.query;

    if (status !== undefined && !STATUSES.includes(status)) {
      return sendError(res, 400, 'Status must be OPEN, IN_PROGRESS, or RESOLVED.');
    }

    if (severity !== undefined && !SEVERITIES.includes(severity)) {
      return sendError(res, 400, 'Severity must be LOW, MEDIUM, HIGH, or CRITICAL.');
    }

    const filter = {};
    if (status !== undefined) filter.status = status;
    if (severity !== undefined) filter.severity = severity;

    const incidents = await Incident.find(filter)
      .populate('createdBy', 'name email role')
      .populate('assignedTo', 'name email role')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: { incidents },
    });
  } catch (error) {
    return next(error);
  }
}

async function getIncident(req, res, next) {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return sendError(res, 400, 'Invalid incident ID.');
    }

    const incident = await Incident.findById(id)
      .populate('createdBy', 'name email role')
      .populate('assignedTo', 'name email role');

    if (!incident) {
      return sendError(res, 404, 'Incident not found.');
    }

    return res.status(200).json({
      success: true,
      data: { incident },
    });
  } catch (error) {
    return next(error);
  }
}

async function assignIncident(req, res, next) {
  try {
    const { id } = req.params;
    const { assignedTo } = req.body || {};

    if (!isValidObjectId(id)) {
      return sendError(res, 400, 'Invalid incident ID.');
    }

    if (!isValidObjectId(assignedTo)) {
      return sendError(res, 400, 'A valid ENGINEER user ID is required.');
    }

    const [incident, engineer] = await Promise.all([
      Incident.findById(id),
      User.findById(assignedTo),
    ]);

    if (!incident) {
      return sendError(res, 404, 'Incident not found.');
    }

    if (!engineer || engineer.role !== 'ENGINEER') {
      return sendError(res, 400, 'Assignee must be an existing ENGINEER.');
    }

    incident.assignedTo = engineer._id;
    await incident.save();

    return res.status(200).json({
      success: true,
      data: { incident },
    });
  } catch (error) {
    return next(error);
  }
}

async function updateIncidentStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!isValidObjectId(id)) {
      return sendError(res, 400, 'Invalid incident ID.');
    }

    if (!STATUSES.includes(status)) {
      return sendError(res, 400, 'Status must be OPEN, IN_PROGRESS, or RESOLVED.');
    }

    const incident = await Incident.findById(id);

    if (!incident) {
      return sendError(res, 404, 'Incident not found.');
    }

    const isAdmin = req.user.role === 'ADMIN';
    const isAssignedEngineer =
      req.user.role === 'ENGINEER' &&
      incident.assignedTo &&
      String(incident.assignedTo) === String(req.user._id);

    if (!isAdmin && !isAssignedEngineer) {
      return sendError(
        res,
        403,
        'Only an ADMIN or the assigned ENGINEER can update this incident.',
      );
    }

    incident.status = status;
    await incident.save();

    return res.status(200).json({
      success: true,
      data: { incident },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createIncident,
  listIncidents,
  getIncident,
  assignIncident,
  updateIncidentStatus,
};
