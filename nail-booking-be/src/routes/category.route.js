const express = require('express');
const categoryController = require('../controllers/category.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { validateBody } = require('../middlewares/validate.middleware');
const { createCategorySchema } = require('../schemas');
const { Role } = require('../enums');

const router = express.Router();

router.get('/', categoryController.listCategories);
router.post(
  '/',
  authenticate,
  authorize(Role.ADMIN),
  validateBody(createCategorySchema),
  categoryController.createCategory
);

module.exports = router;
