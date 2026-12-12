const express = require('express');
const mongoose = require('mongoose');
const Donation = require('../models/Donation');
const Reservation = require('../models/Reservation');
const PickupTask = require('../models/PickupTask');
const Notification = require('../models/Notification');
const { protect, authorize } = require('../middleware/auth');
const router = express.Router();

router.get('/', protect, async (req, res, next) => {
  try {
    const filter = req.user.role === 'NGO' ? { ngoId: req.user._id }
      : req.user.role === 'DONOR' ? { donationId: { $in: await Donation.find({ donorId: req.user._id }).distinct('_id') } } : {};
    const reservations = await Reservation.find(filter).populate('donationId').populate('ngoId', 'name phone').populate('volunteerId', 'name phone').sort({ createdAt: -1 });
    res.json(reservations);
  } catch (error) { next(error); }
});

router.post('/', protect, authorize('NGO'), async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const { donationId, quantity } = req.body;
      const donation = await Donation.findOne({ _id: donationId, status: 'AVAILABLE', expiryTime: { $gt: new Date() } }).session(session);
      if (!donation) throw Object.assign(new Error('Donation is unavailable or has expired'), { statusCode: 409 });
      if (await Reservation.findOne({ donationId, reservationStatus: 'RESERVED' }).session(session)) throw Object.assign(new Error('This donation is already reserved'), { statusCode: 409 });
      const reservedQuantity = Number(quantity) || donation.quantity;
      if (reservedQuantity > donation.quantity) throw Object.assign(new Error('Requested quantity exceeds available quantity'), { statusCode: 400 });
      await Reservation.create([{ donationId, ngoId: req.user._id, quantity: reservedQuantity, reservationStatus: 'RESERVED' }], { session });
      donation.status = 'RESERVED';
      await donation.save({ session });
      await Notification.create([{ userId: donation.donorId, title: 'Food reserved', message: `${req.user.name} reserved ${donation.foodName}.`, type: 'RESERVATION' }], { session });
      await Notification.create([{ userId: req.user._id, title: 'Reservation confirmed', message: `You reserved ${donation.foodName}.`, type: 'RESERVATION' }], { session });
    });
    res.status(201).json({ message: 'Donation reserved successfully' });
  } catch (error) {
    if (error.statusCode) return res.status(error.statusCode).json({ message: error.message });
    next(error);
  } finally { session.endSession(); }
});

router.put('/:id', protect, authorize('NGO'), async (req, res, next) => {
  try {
    const reservation = await Reservation.findOne({ _id: req.params.id, ngoId: req.user._id });
    if (!reservation) return res.status(404).json({ message: 'Reservation not found' });
    const donation = await Donation.findById(reservation.donationId);
    if (req.body.reservationStatus === 'CANCELLED') {
      if (!['RESERVED'].includes(reservation.reservationStatus)) return res.status(400).json({ message: 'Reservation cannot be cancelled' });
      reservation.reservationStatus = 'CANCELLED';
      donation.status = 'AVAILABLE';
      await donation.save();
      await reservation.save();
      return res.json(reservation);
    }
    if (req.body.reservationStatus === 'PICKED_UP') {
      reservation.reservationStatus = 'PICKED_UP';
      donation.status = 'PICKED_UP';
      await donation.save();
      await reservation.save();
    }
    res.json(reservation);
  } catch (error) { next(error); }
});
module.exports = router;
