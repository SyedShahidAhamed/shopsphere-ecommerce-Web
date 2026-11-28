
import mongoose from 'mongoose';

let connectionPromise = null;

mongoose.set('strictQuery', true);

mongoose.connection.on('disconnected', () => {
  console.log('MongoDB disconnected');
  connectionPromise = null;
});

export default async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not configured');
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  connectionPromise = mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
    maxPoolSize: 5,
    bufferCommands: false
  })
    .then(() => {
      console.log(
        `MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`
      );

      return mongoose.connection;
    })
    .catch((error) => {
      connectionPromise = null;
      console.error('MongoDB connection failed:', error.message);
      throw error;
    });

  return connectionPromise;
}
