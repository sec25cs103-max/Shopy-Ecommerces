// import mongoose from "mongoose";
// import dotenv from "dotenv";
// dotenv.config();

// const mongoDB_URL = process.env.MONGODB_URL;

// const connectDB = async () => {
//   try {
//     await mongoose.connect(mongoDB_URL);
//     console.log("MongoDB Connected successfully");
//   } catch (error) {
//     console.error("MongoDB connection error:", error);
//     process.exit(1); // Stop server if DB fails
//   }
// };

// export default connectDB;

import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

let cached = global._mongoose;
if (!cached) cached = global._mongoose = { conn: null, promise: null };

const connectDB = async () => {
  if (cached.conn) return cached.conn;
  if (!cached.promise) {
    cached.promise = mongoose.connect(process.env.MONGODB_URL, {
      serverSelectionTimeoutMS: 8000,
    });
  }
  try {
    cached.conn = await cached.promise;
    console.log("MongoDB Connected successfully");
  } catch (err) {
    cached.promise = null;
    throw err;
  }
  return cached.conn;
};

export default connectDB;