// Lists accounts unused for 24 months: npm run retention. It deletes nothing unless run with -- --delete.
// Tell the students before deleting; the law expects notice.
require('dotenv').config();
const mongoose = require('mongoose');
const { deleteStudent, inactiveSince } = require('../services/account');

const MONTHS = 24;
(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const accounts = await inactiveSince(MONTHS);
  accounts.forEach((account) => console.log(String(account._id), 'last used', (account.lastLoginAt || account.createdAt).toISOString().slice(0, 10)));
  if (process.argv.includes('--delete')) for (const account of accounts) await deleteStudent(account._id);
  console.log(`${accounts.length} accounts unused for ${MONTHS} months${process.argv.includes('--delete') ? ', deleted' : '. Nothing was deleted'}`);
  await mongoose.disconnect();
})().catch((err) => { console.error(err.message); process.exit(1); });
