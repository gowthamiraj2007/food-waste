require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const cron = require('node-cron');

const Donation = require('./models/Donation');
const Notification = require('./models/Notification');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true } });

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '10mb' }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/donations', require('./routes/donations'));
app.use('/api/reservations', require('./routes/reservations'));
app.use('/api/pickups', require('./routes/pickups'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/admin', require('./routes/admin'));

app.get('/api/health', (req, res) => res.json({ status: 'ok', mongo: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' }));

app.use((err, req, res, next) => {
  console.error(err);
  const status = err.statusCode || (err.name === 'ValidationError' ? 400 : 500);
  res.status(status).json({ message: status === 500 ? 'Server error' : err.message });
});

io.on('connection', (socket) => {
  socket.on('join', (userId) => socket.join(`user:${userId}`));
});
app.set('io', io);

cron.schedule('*/15 * * * *', async () => {
  try {
    const soon = new Date(Date.now() + 2 * 60 * 60 * 1000);
    await Donation.updateMany({ expiryTime: { $lt: soon, $gt: new Date() }, status: 'AVAILABLE' }, { $set: { status: 'AVAILABLE' } });
  } catch (error) { console.error('Expiry check failed', error.message); }
});

mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/shareplate')
  .then(() => console.log('MongoDB connected'))
  .catch((error) => console.error('MongoDB connection failed:', error.message));

const port = process.env.PORT || 5001;
server.listen(port, () => console.log(`SharePlate API listening on port ${port}`));
