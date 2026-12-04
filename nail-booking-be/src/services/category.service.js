const categoryRepository = require('../repositories/category.repository');
const { ConflictError } = require('../responses');

function getAllCategories() {
  const rows = categoryRepository.findAll();

  return rows.map((row) => ({
    ...row,
    is_active: Boolean(row.is_active),
  }));
}

function createCategory(payload = {}) {
  const {
    name,
    description = null,
    display_order,
    is_active = 1,
    is_deleted = 0,
  } = payload;

  const existing = categoryRepository.findByName(name);
  if (existing) {
    throw new ConflictError('Category name already exists');
  }

  try {
    const created = categoryRepository.create({
      name,
      description: description || null,
      display_order,
      is_active,
      is_deleted,
    });

    return {
      id: created.id,
      name: created.name,
      description: created.description,
      display_order: created.display_order,
      is_active: Boolean(created.is_active),
      is_deleted: Boolean(created.is_deleted),
    };
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      throw new ConflictError('Category name already exists');
    }
    throw err;
  }
}

module.exports = {
  getAllCategories,
  createCategory,
};
