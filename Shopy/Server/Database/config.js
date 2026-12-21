import mongoose from "mongoose";

const MONGODB_URL = process.env.MONGODB_URL;

// Cache the connection and in-flight connection promise across warm Vercel
// Function invocations. This avoids opening a new MongoDB connection per request.
const cache = globalThis.__shopyMongooseCache ||
  (globalThis.__shopyMongooseCache = { connection: null, promise: null });

const connectDB = async () => {
  if (!MONGODB_URL) {
    throw new Error("MONGODB_URL is missing from environment variables");
  }

  if (mongoose.connection.readyState === 1) {
    cache.connection = mongoose.connection;
    return cache.connection;
  }

  if (!cache.promise) {
    cache.promise = mongoose
      .connect(MONGODB_URL, {
        serverSelectionTimeoutMS: 10000,
      })
      .then((mongooseInstance) => {
        cache.connection = mongooseInstance.connection;
        return cache.connection;
      })
      .catch((error) => {
        cache.promise = null;
        cache.connection = null;
        throw error;
      });
  }

  return cache.promise;
};

export default connectDB;
