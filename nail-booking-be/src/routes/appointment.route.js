const express = require('express');
const appointmentController = require('../controllers/appointment.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { validateBody } = require('../middlewares/validate.middleware');
const {
  createAppointmentSchema,
  updateAppointmentStatusSchema,
} = require('../schemas');
const { Role } = require('../enums');

const router = express.Router();

router.get('/', authenticate, authorize(Role.ADMIN), appointmentController.listAppointments);
router.get('/calendar-summary', authenticate, authorize(Role.ADMIN), appointmentController.getCalendarSummary);
router.get('/staff', authenticate, authorize(Role.ADMIN), appointmentController.listStaff);
router.get('/:id/services', authenticate, authorize(Role.ADMIN), appointmentController.getAppointmentServices);
router.get('/:id', authenticate, authorize(Role.ADMIN), appointmentController.getAppointmentById);
router.post('/', validateBody(createAppointmentSchema), appointmentController.createAppointment);
router.patch(
  '/:id/status',
  authenticate,
  authorize(Role.ADMIN),
  validateBody(updateAppointmentStatusSchema),
  appointmentController.updateAppointmentStatus
);

module.exports = router;
