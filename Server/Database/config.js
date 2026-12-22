import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

let connection = null;

// Reuse one connection; retry on the next request if it fails
const connectDB = () => {
  if (!connection) {
    const url = process.env.MONGODB_URL;
    connection = (
      url
        ? mongoose.connect(url, { serverSelectionTimeoutMS: 8000 })
        : Promise.reject(new Error("MONGODB_URL is not set"))
    ).catch((error) => {
      connection = null;
      console.error("MongoDB connection error:", error);
      throw error;
    });
  }
  return connection;
};

export default connectDB;