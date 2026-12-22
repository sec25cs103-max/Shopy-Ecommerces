import "dotenv/config";

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import userRoutes from "./Routes/userRoute.js";
import authRoutes from "./Routes/authRoute.js";
import productRoutes from "./Routes/productRoute.js";
import cartRoutes from "./Routes/cartRoute.js";
import orderRoutes from "./Routes/orderRoute.js";

import connectDB from "./Database/config.js";

// Initialize Express
const app = express();

// Frontend URLs allowed to access the backend
const allowedOrigins = [
  "https://shopy-ecommerc.netlify.app",
  process.env.CLIENT_URL
].filter(Boolean);

// Allow localhost during development
if (process.env.NODE_ENV !== "production") {
  allowedOrigins.push(
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/
  );
}

// CORS Configuration
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
    methods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS"
    ],
    allowedHeaders: [
      "Content-Type",
      "Authorization"
    ]
  })
);

// Body and Cookie Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Wait for MongoDB before handling API requests
app.use("/api", async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    next(error);
  }
});

// Backend Health Check
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Shopy Ecommerce Backend Running Successfully 🚀",
    backend: "Vercel",
    frontend: "https://shopy-ecommerc.netlify.app"
  });
});

// API Routes
app.use("/api/user", userRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/product", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/order", orderRoutes);

// Global Error Handler
app.use((err, req, res, next) => {
  console.error("Backend Error:", err);

  let status = err.statusCode || 500;

  if (err.name === "MulterError") {
    status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
  }

  res.status(status).json({
    success: false,
    status,
    msg: err.message || "Internal Server Error"
  });
});

// Start server locally
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;

  app.listen(PORT, () => {
    console.log(`Shopy Backend Running on PORT ${PORT}`);
  });
}

// Export app for Vercel
export default app;