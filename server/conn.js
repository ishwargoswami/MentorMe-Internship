const mongoose = require('mongoose');

const DB = process.env.DATABASE || process.env.MONGODB_URI;

let cachedConnection = null;

if (!DB) {
  console.error('MongoDB connection string missing (DATABASE or MONGODB_URI env var).');
} else if (!cachedConnection && mongoose.connection.readyState === 0) {
  cachedConnection = mongoose
    .connect(DB)
    .then(() => {
      console.log('connection successful');
      return mongoose.connection;
    })
    .catch((err) => {
      cachedConnection = null;
      console.log('no connection', err.message);
    });
}

module.exports = cachedConnection;
