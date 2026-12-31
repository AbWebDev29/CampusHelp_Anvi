// Encrypts Aadhaar numbers saved before encryption was added: npm run encrypt:aadhaar
require('dotenv').config();
const mongoose = require('mongoose');
const Data = require('../models/data');
const { hasKey, encrypt } = require('../security/crypto');

(async () => {
  if (!hasKey()) throw new Error('Set DATA_KEY first (the same value the website uses)');
  await mongoose.connect(process.env.MONGODB_URI);
  let count = 0;
  for await (const entry of Data.find({ adharNumber: { $exists: true, $not: /^enc1:/, $ne: '' } }).cursor()) {
    await Data.updateOne({ _id: entry._id }, { adharNumber: encrypt(entry.adharNumber) });
    count += 1;
  }
  console.log(`Encrypted ${count} saved number(s).`);
  await mongoose.disconnect();
})().catch((err) => {
  console.error('Encryption failed:', err.message);
  process.exit(1);
});
