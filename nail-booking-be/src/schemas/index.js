const { createServiceSchema, updateServiceStaffSchema } = require('./service.schema');
const { createCategorySchema } = require('./category.schema');
const {
  createStaffSchema,
  updateStaffSchema,
  updateStaffWorkingHoursSchema,
  updateStaffServicesSchema,
} = require('./staff.schema');

const {
  createAppointmentSchema,
  updateAppointmentStatusSchema,
} = require('./appointment.schema');

module.exports = {
  createServiceSchema,
  updateServiceStaffSchema,
  createCategorySchema,
  createStaffSchema,
  updateStaffSchema,
  updateStaffWorkingHoursSchema,
  updateStaffServicesSchema,
  createAppointmentSchema,
  updateAppointmentStatusSchema,
};
