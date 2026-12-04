require('dotenv').config();
const { initDb } = require('./db/init');
const { seed } = require('./db/seed');

initDb();
if (String(process.env.AUTO_SEED || 'true').toLowerCase() !== 'false') {
  seed({ reset: false });
}

const app = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is running on port ${PORT}`);
});
