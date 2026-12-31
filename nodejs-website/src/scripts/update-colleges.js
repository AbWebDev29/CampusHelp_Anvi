// Manual or cron run: npm run update:colleges [-- --force]
require('dotenv').config();
const mongoose = require('mongoose');
const { runUpdates } = require('../services/updater');

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const results = await runUpdates({ force: process.argv.includes('--force') });
  console.log(results.length ? results.join('\n') : 'Nothing is due.');
  await mongoose.disconnect();
  process.exit(results.some((line) => line.includes('failed')) ? 1 : 0);
})().catch((err) => {
  console.error('Update failed:', err.message);
  process.exit(1);
});
