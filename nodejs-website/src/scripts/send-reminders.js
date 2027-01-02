// Sends the deadline reminders that are due, for a scheduled job: npm run send:reminders
require('dotenv').config();
const mongoose = require('mongoose');
const { sendReminders } = require('../services/reminders');

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`${await sendReminders()} reminders sent`);
  await mongoose.disconnect();
})().catch((err) => { console.error(err.message); process.exit(1); });
