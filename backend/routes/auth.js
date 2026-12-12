const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const router = express.Router();

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });
const sign = (user) => jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

router.post('/register', authLimiter, async (req, res, next) => {
  try {
    const { name, email, password, confirmPassword, phone, role, address, latitude, longitude } = req.body;
    if (!name || !email || !password || !phone || !role) return res.status(400).json({ message: 'Please complete all required fields' });
    if (password !== confirmPassword) return res.status(400).json({ message: 'Passwords do not match' });
    if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
    if (!['DONOR', 'NGO', 'VOLUNTEER', 'ADMIN'].includes(role)) return res.status(400).json({ message: 'Invalid role' });
    if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'Email is already registered' });
    const user = await User.create({
      name, email: email.toLowerCase(), password: await bcrypt.hash(password, 12), phone, role, address,
      location: { type: 'Point', coordinates: [Number(longitude) || 77.5946, Number(latitude) || 12.9716] }
    });
    res.status(201).json({ token: sign(user), user: { id: user._id, name: user.name, email: user.email, role: user.role, phone: user.phone } });
  } catch (error) { next(error); }
});

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email?.toLowerCase() }).select('+password');
    if (!user || !(await bcrypt.compare(password || '', user.password))) return res.status(401).json({ message: 'Invalid email or password' });
    res.json({ token: sign(user), user: { id: user._id, name: user.name, email: user.email, role: user.role, phone: user.phone } });
  } catch (error) { next(error); }
});

router.get('/me', protect, (req, res) => res.json({
  id: req.user._id, name: req.user.name, email: req.user.email, role: req.user.role, phone: req.user.phone, address: req.user.address
}));
module.exports = router;
