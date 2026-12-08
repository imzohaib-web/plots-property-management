const mongoose = require('mongoose');

/**
 * Establishes a connection to MongoDB using MONGO_URI from environment variables.
 * Reuses an existing active connection if already connected.
 *
 * @returns {Promise<mongoose.Connection>} Active Mongoose connection instance
 */
async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri || !mongoUri.trim()) {
    throw new Error('MONGO_URI environment variable is missing or empty.');
  }

  const conn = await mongoose.connect(mongoUri);
  return conn.connection;
}

/**
 * Closes the active Mongoose MongoDB connection if open.
 *
 * @returns {Promise<void>}
 */
async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}

module.exports = {
  connectDB,
  disconnectDB,
};
