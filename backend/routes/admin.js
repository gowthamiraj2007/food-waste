const express = require('express');
const User = require('../models/User');
const Donation = require('../models/Donation');
const Reservation = require('../models/Reservation');
const PickupTask = require('../models/PickupTask');
const Report = require('../models/Report');
const { protect, authorize } = require('../middleware/auth');
const router = express.Router();
router.use(protect, authorize('ADMIN'));

router.get('/dashboard', async (req, res, next) => {
  try {
    const [users, donations, reservations, tasks, reports] = await Promise.all([
      User.countDocuments(), Donation.countDocuments(), Reservation.countDocuments(), PickupTask.countDocuments(), Report.countDocuments({ status: 'OPEN' })
    ]);
    const [donors, ngos, volunteers, available, reserved, completed] = await Promise.all([
      User.countDocuments({ role: 'DONOR' }), User.countDocuments({ role: 'NGO' }), User.countDocuments({ role: 'VOLUNTEER' }),
      Donation.countDocuments({ status: 'AVAILABLE' }), Donation.countDocuments({ status: 'RESERVED' }), Donation.countDocuments({ status: 'COMPLETED' })
    ]);
    const redistributed = await Donation.aggregate([{ $match: { status: 'COMPLETED' } }, { $group: { _id: null, quantity: { $sum: '$quantity' } } }]);
    res.json({
      stats: { users, donors, ngos, volunteers, donations, available, reserved, completed, reservations, tasks, reports, redistributedQuantity: redistributed[0]?.quantity || 0 },
      activity: await Donation.find().populate('donorId', 'name').sort({ createdAt: -1 }).limit(8)
    });
  } catch (error) { next(error); }
});

router.get('/users', async (req, res, next) => {
  try { res.json(await User.find().select('-password').sort({ createdAt: -1 })); } catch (error) { next(error); }
});
router.put('/users/:id', async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { isActive: req.body.isActive }, { new: true }).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (error) { next(error); }
});
router.get('/donations', async (req, res, next) => {
  try { res.json(await Donation.find().populate('donorId', 'name email').sort({ createdAt: -1 })); } catch (error) { next(error); }
});
router.get('/analytics', async (req, res, next) => {
  try {
    const [categories, statuses, monthly, growth] = await Promise.all([
      Donation.aggregate([{ $group: { _id: '$category', count: { $sum: 1 }, quantity: { $sum: '$quantity' } } }]),
      Donation.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Donation.aggregate([{ $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, count: { $sum: 1 }, quantity: { $sum: '$quantity' } } }, { $sort: { _id: 1 } }]),
      User.aggregate([{ $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }])
    ]);
    res.json({ categories, statuses, monthly, growth });
  } catch (error) { next(error); }
});
router.get('/reports', async (req, res, next) => {
  try { res.json(await Report.find().populate('reporterId donationId').sort({ createdAt: -1 })); } catch (error) { next(error); }
});
router.post('/reports', protect, async (req, res, next) => {
  try { res.status(201).json(await Report.create({ reporterId: req.user._id, donationId: req.body.donationId, reason: req.body.reason })); } catch (error) { next(error); }
});
router.put('/reports/:id', async (req, res, next) => {
  try { res.json(await Report.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true })); } catch (error) { next(error); }
});
module.exports = router;
