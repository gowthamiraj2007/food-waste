const mongoose = require('mongoose');
const reservationSchema = new mongoose.Schema({
  donationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Donation', required: true },
  ngoId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  volunteerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  quantity: { type: Number, required: true, min: 0.1 },
  reservationStatus: { type: String, enum: ['RESERVED', 'CANCELLED', 'PICKED_UP', 'DELIVERED', 'COMPLETED'], default: 'RESERVED' }
}, { timestamps: true });
reservationSchema.index({ donationId: 1, reservationStatus: 1 });
reservationSchema.index({ donationId: 1, ngoId: 1 }, { unique: true, partialFilterExpression: { reservationStatus: 'RESERVED' } });
module.exports = mongoose.model('Reservation', reservationSchema);

