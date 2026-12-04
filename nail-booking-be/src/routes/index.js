const express = require('express');
const authRoutes = require('./auth.route');
const categoryRoutes = require('./category.route');
const serviceRoutes = require('./service.route');
const appointmentRoutes = require('./appointment.route');
const staffRoutes = require('./staff.route');
const dashboardRoutes = require('./dashboard.route');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/categories', categoryRoutes);
router.use('/services', serviceRoutes);
router.use('/appointments', appointmentRoutes);
router.use('/staff', staffRoutes);
router.use('/dashboard', dashboardRoutes);

module.exports = router;
