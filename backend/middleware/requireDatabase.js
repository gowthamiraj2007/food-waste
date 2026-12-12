const mongoose = require('mongoose');

module.exports = (req, res, next) => {
  if (mongoose.connection.readyState === 1) return next();
  return res.status(503).json({
    message: 'Database is unavailable. Start MongoDB or configure MONGO_URI, then try again.'
  });
};
