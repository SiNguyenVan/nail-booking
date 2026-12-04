const express = require('express');
const staffController = require('../controllers/staff.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { validateBody } = require('../middlewares/validate.middleware');
const {
  createStaffSchema,
  updateStaffSchema,
  updateStaffWorkingHoursSchema,
  updateStaffServicesSchema,
} = require('../schemas');
const { Role } = require('../enums');

const router = express.Router();

router.get('/', staffController.listStaff);
router.get('/all', staffController.listAllStaff);
router.get('/:id', staffController.getStaffById);
router.post(
  '/',
  authenticate,
  authorize(Role.ADMIN),
  validateBody(createStaffSchema),
  staffController.createStaff
);
router.put(
  '/:id',
  authenticate,
  authorize(Role.ADMIN),
  validateBody(updateStaffSchema),
  staffController.updateStaff
);
router.put(
  '/:id/working-hours',
  authenticate,
  authorize(Role.ADMIN),
  validateBody(updateStaffWorkingHoursSchema),
  staffController.updateWorkingHours
);
router.put(
  '/:id/services',
  authenticate,
  authorize(Role.ADMIN),
  validateBody(updateStaffServicesSchema),
  staffController.updateStaffServices
);
router.delete(
  '/:id',
  authenticate,
  authorize(Role.ADMIN),
  staffController.deleteStaff
);

module.exports = router;
