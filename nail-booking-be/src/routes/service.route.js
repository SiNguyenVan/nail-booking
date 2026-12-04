const express = require('express');
const serviceController = require('../controllers/service.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { validateBody } = require('../middlewares/validate.middleware');
const { createServiceSchema, updateServiceStaffSchema } = require('../schemas');
const { Role } = require('../enums');

const router = express.Router();

router.get('/', serviceController.listServices);
router.get('/all', serviceController.listAllServices);
router.get('/:id', serviceController.getServiceById);
router.post(
  '/',
  authenticate,
  authorize(Role.ADMIN),
  validateBody(createServiceSchema),
  serviceController.createService
);
router.put(
  '/:id/staff',
  authenticate,
  authorize(Role.ADMIN),
  validateBody(updateServiceStaffSchema),
  serviceController.updateServiceStaff
);

module.exports = router;
