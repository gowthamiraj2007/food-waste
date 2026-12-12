const mongoose = require('mongoose');
const pickupSchema = new mongoose.Schema({
  reservationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Reservation', required: true },
  volunteerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  pickupLocation: { type: String, required: true },
  destination: { type: String, default: '' },
  pickupStatus: { type: String, enum: ['PENDING', 'ACCEPTED', 'PICKED_UP', 'DELIVERED', 'COMPLETED'], default: 'PENDING' },
  completedAt: Date
}, { timestamps: true });
module.exports = mongoose.model('PickupTask', pickupSchema);

