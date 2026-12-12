const mongoose = require('mongoose');

const donationSchema = new mongoose.Schema({
  donorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  foodName: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  category: { type: String, enum: ['Cooked Meal', 'Bakery', 'Vegetables', 'Fruit', 'Packaged', 'Other'], required: true },
  quantity: { type: Number, required: true, min: 0.1 },
  unit: { type: String, enum: ['kg', 'plates', 'packets'], required: true },
  image: { type: String, default: '' },
  preparationTime: { type: Date, required: true },
  expiryTime: { type: Date, required: true },
  pickupAddress: { type: String, required: true },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true }
  },
  status: { type: String, enum: ['AVAILABLE', 'RESERVED', 'PICKED_UP', 'DELIVERED', 'COMPLETED', 'EXPIRED', 'CANCELLED'], default: 'AVAILABLE', index: true }
}, { timestamps: true });
donationSchema.index({ location: '2dsphere' });
donationSchema.index({ status: 1, expiryTime: 1 });

module.exports = mongoose.model('Donation', donationSchema);

