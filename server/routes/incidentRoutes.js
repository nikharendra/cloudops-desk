const express = require('express');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const {
  createIncident,
  listIncidents,
  getIncident,
  assignIncident,
  updateIncidentStatus,
} = require('../controllers/incidentController');

const router = express.Router();

router.use(authenticate);
router.post('/', authorize('ADMIN', 'ENGINEER'), createIncident);
router.get('/', listIncidents);
router.get('/:id', getIncident);
router.patch('/:id/assign', authorize('ADMIN'), assignIncident);
router.patch('/:id/status', authorize('ADMIN', 'ENGINEER'), updateIncidentStatus);

module.exports = router;
