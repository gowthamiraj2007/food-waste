const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');
const Donation = require('../models/Donation');
const Reservation = require('../models/Reservation');
const Notification = require('../models/Notification');
const { protect, authorize } = require('../middleware/auth');
const router = express.Router();

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (req, file, cb) => cb(null, /^image\/(jpeg|png|webp)$/.test(file.mimetype)) });

router.get('/public', async (req, res, next) => {
  try {
    const { search, category, near } = req.query;
    const filter = { status: 'AVAILABLE', expiryTime: { $gt: new Date() } };
    if (search) filter.foodName = { $regex: search, $options: 'i' };
    if (category) filter.category = category;
    if (near) {
      const [lng, lat] = near.split(',').map(Number);
      if (Number.isFinite(lng) && Number.isFinite(lat)) filter.location = { $near: { $geometry: { type: 'Point', coordinates: [lng, lat] }, $maxDistance: 50000 } };
    }
    const donations = await Donation.find(filter).populate('donorId', 'name phone').sort({ expiryTime: 1 }).limit(100);
    res.json(donations);
  } catch (error) { next(error); }
});

router.get('/', protect, async (req, res, next) => {
  try {
    const filter = req.user.role === 'DONOR' ? { donorId: req.user._id } : {};
    if (req.query.status) filter.status = req.query.status;
    const donations = await Donation.find(filter).populate('donorId', 'name phone').sort({ createdAt: -1 });
    res.json(donations);
  } catch (error) { next(error); }
});

router.post('/', protect, authorize('DONOR'), upload.single('image'), async (req, res, next) => {
  try {
    const body = req.body;
    if (!body.foodName || !body.description || !body.category || !body.quantity || !body.preparationTime || !body.expiryTime || !body.pickupAddress) return res.status(400).json({ message: 'Missing required donation fields' });
    const now = Date.now();
    const preparationTime = new Date(body.preparationTime).getTime();
    const expiryTime = new Date(body.expiryTime).getTime();
    if (!Number.isFinite(preparationTime) || !Number.isFinite(expiryTime)) return res.status(400).json({ message: 'Enter valid preparation and expiry date-times' });
    if (preparationTime > now) return res.status(400).json({ message: 'Preparation time cannot be in the future' });
    if (expiryTime <= now) return res.status(400).json({ message: 'Expiry time must be in the future' });
    if (expiryTime <= preparationTime) return res.status(400).json({ message: 'Expiry time must be later than preparation time' });
    const donation = await Donation.create({
      ...body,
      quantity: Number(body.quantity),
      donorId: req.user._id,
      location: { type: 'Point', coordinates: [Number(body.longitude) || 77.5946, Number(body.latitude) || 12.9716] },
      image: req.file ? `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}` : body.image || ''
    });
    await Notification.create({ userId: req.user._id, title: 'Donation published', message: `${donation.foodName} is now available for pickup.`, type: 'DONATION' });
    res.status(201).json(donation);
  } catch (error) { next(error); }
});

router.get('/:id', protect, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Donation not found' });
    const donation = await Donation.findById(req.params.id).populate('donorId', 'name phone');
    if (!donation) return res.status(404).json({ message: 'Donation not found' });
    res.json(donation);
  } catch (error) { next(error); }
});

router.put('/:id', protect, authorize('DONOR'), async (req, res, next) => {
  try {
    const donation = await Donation.findOne({ _id: req.params.id, donorId: req.user._id });
    if (!donation) return res.status(404).json({ message: 'Donation not found or unauthorized' });
    if (!['AVAILABLE', 'RESERVED'].includes(donation.status)) return res.status(400).json({ message: 'Completed donations cannot be edited' });
    Object.assign(donation, req.body);
    await donation.save();
    res.json(donation);
  } catch (error) { next(error); }
});

router.delete('/:id', protect, authorize('DONOR'), async (req, res, next) => {
  try {
    const donation = await Donation.findOneAndDelete({ _id: req.params.id, donorId: req.user._id, status: 'AVAILABLE' });
    if (!donation) return res.status(400).json({ message: 'Only available donations can be deleted' });
    res.json({ message: 'Donation deleted' });
  } catch (error) { next(error); }
});

module.exports = router;
