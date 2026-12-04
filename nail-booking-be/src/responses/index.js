const successResponses = require('./success.response');
const errorResponses = require('./error.response');

module.exports = {
  ...successResponses,
  ...errorResponses,
};
