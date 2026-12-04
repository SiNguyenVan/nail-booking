const express = require('express');
const dashboardController = require('../controllers/dashboard.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { Role } = require('../enums');

const router = express.Router();

router.use(authenticate, authorize(Role.ADMIN));

router.get('/overview', dashboardController.getOverview);
router.get('/kpis', dashboardController.getKpis);
router.get('/weekly-revenue', dashboardController.getWeeklyRevenue);
router.get('/pending-appointments', dashboardController.getPendingAppointments);
router.get('/upcoming-appointments', dashboardController.getUpcomingAppointments);

module.exports = router;
