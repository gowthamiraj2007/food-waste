const mongoose = require('mongoose');
const reportSchema = new mongoose.Schema({
  reporterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  donationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Donation', required: true },
  reason: { type: String, required: true },
  status: { type: String, enum: ['OPEN', 'REVIEWING', 'RESOLVED'], default: 'OPEN' }
}, { timestamps: true });
module.exports = mongoose.model('Report', reportSchema);
