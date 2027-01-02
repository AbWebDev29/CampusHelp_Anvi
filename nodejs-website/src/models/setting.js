const mongoose = require('mongoose');

// Values the site makes for itself, such as the key pair for browser notifications.
module.exports = mongoose.model('Setting', new mongoose.Schema({ _id: String, value: mongoose.Schema.Types.Mixed }));
