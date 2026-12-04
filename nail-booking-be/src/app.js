const express = require('express');
const cors = require('cors');
const apiRoutes = require('./routes');
const { OkResponse, NotFoundError, sendError } = require('./responses');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  return new OkResponse({ data: { status: 'ok' } }).send(res);
});

app.use('/api', apiRoutes);

app.use((req, _res, next) => {
  next(new NotFoundError(`Route ${req.method} ${req.originalUrl} not found`));
});

app.use((err, _req, res, _next) => {
  return sendError(res, err);
});

module.exports = app;
