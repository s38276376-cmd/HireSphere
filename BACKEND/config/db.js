const mongoose = require('mongoose');

/**
 * Connect to MongoDB before starting the HTTP server.
 * Uses MONGODB_URI from environment variables (Atlas or local).
 */
const connectDB = async () => {
  const uri = (process.env.MONGODB_URI || '').trim();

  if (!uri) {
    throw new Error('MONGODB_URI is not defined in environment variables');
  }

  if (!uri.startsWith('mongodb://') && !uri.startsWith('mongodb+srv://')) {
    throw new Error(
      'MONGODB_URI must be a MongoDB driver URI starting with "mongodb://" or "mongodb+srv://" (do not paste a "mongosh" CLI command).'
    );
  }

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(uri, {
    autoIndex: true,
  });

  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
};

module.exports = connectDB;
