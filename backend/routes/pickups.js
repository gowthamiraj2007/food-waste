const express = require('express');
const Reservation = require('../models/Reservation');
const PickupTask = require('../models/PickupTask');
const Donation = require('../models/Donation');
const Notification = require('../models/Notification');
const { protect, authorize } = require('../middleware/auth');
const router = express.Router();

router.get('/', protect, async (req, res, next) => {
  try {
    const filter = req.user.role === 'VOLUNTEER' ? { volunteerId: req.user._id } : {};
    const tasks = await PickupTask.find(filter).populate({ path: 'reservationId', populate: ['donationId', 'ngoId'] }).sort({ createdAt: -1 });
    res.json(tasks);
  } catch (error) { next(error); }
});

router.post('/', protect, authorize('VOLUNTEER'), async (req, res, next) => {
  try {
    const { reservationId } = req.body;
    const reservation = await Reservation.findById(reservationId).populate('donationId');
    if (!reservation) return res.status(404).json({ message: 'Reservation not found' });
    if (reservation.reservationStatus !== 'RESERVED') return res.status(400).json({ message: 'Pickup is not available' });
    const existing = await PickupTask.findOne({ reservationId, volunteerId: req.user._id });
    if (existing) return res.status(409).json({ message: 'Task already accepted' });
    const task = await PickupTask.create({
      reservationId, volunteerId: req.user._id,
      pickupLocation: reservation.donationId.pickupAddress,
      destination: 'Recipient community location',
      pickupStatus: 'ACCEPTED'
    });
    reservation.volunteerId = req.user._id;
    await reservation.save();
    await Notification.create({ userId: reservation.ngoId, title: 'Volunteer assigned', message: `${req.user.name} accepted the pickup task.`, type: 'PICKUP' });
    res.status(201).json(task);
  } catch (error) { next(error); }
});

router.put('/:id', protect, authorize('VOLUNTEER'), async (req, res, next) => {
  try {
    const task = await PickupTask.findOne({ _id: req.params.id, volunteerId: req.user._id });
    if (!task) return res.status(404).json({ message: 'Pickup task not found' });
    const order = ['PENDING', 'ACCEPTED', 'PICKED_UP', 'DELIVERED', 'COMPLETED'];
    const nextStatus = req.body.pickupStatus;
    if (!order.includes(nextStatus) || order.indexOf(nextStatus) !== order.indexOf(task.pickupStatus) + 1) return res.status(400).json({ message: 'Invalid pickup status transition' });
    task.pickupStatus = nextStatus;
    if (nextStatus === 'COMPLETED') task.completedAt = new Date();
    await task.save();
    const reservation = await Reservation.findById(task.reservationId).populate('donationId');
    reservation.reservationStatus = nextStatus === 'COMPLETED' ? 'COMPLETED' : nextStatus;
    await reservation.save();
    if (reservation.donationId) {
      reservation.donationId.status = nextStatus === 'COMPLETED' ? 'COMPLETED' : nextStatus;
      await reservation.donationId.save();
    }
    res.json(task);
  } catch (error) { next(error); }
});
module.exports = router;
