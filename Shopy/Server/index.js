
import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import cors from "cors";

import userRoutes from "./Routes/userRoute.js";
import authRoutes from "./Routes/authRoute.js";
import productRoutes from "./Routes/productRoute.js";
import cartRoutes from "./Routes/cartRoute.js";
import orderRoutes from "./Routes/orderRoute.js";

import connectDB from "./Database/config.js";

dotenv.config();

const app = express();

const allowedOrigins = [
    "http://localhost:5173",
    "http://localhost:5500",
    "http://127.0.0.1:5500",
    "http://localhost:5502",
    "http://127.0.0.1:5502",
    "https://shopy-ecommerces-yoy5.netlify.app"
];

app.use(cors({
    origin: function (origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(new Error("CORS blocked: " + origin));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// API health check
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Shopy API is running"
    });
});

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Shopy backend running successfully"
    });
});

// MongoDB connection
app.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        console.error("MongoDB error:", error.message);

        res.status(500).json({
            success: false,
            msg: "Database connection failed"
        });
    }
});

// API routes
app.use("/api/user", userRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/product", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/order", orderRoutes);

// Error handler
app.use((err, req, res, next) => {
    const status = err.statusCode || 500;

    res.status(status).json({
        success: false,
        status,
        msg: err.message || "Internal Server Error"
    });
});

// Local server
if (!process.env.VERCEL) {
    const PORT = process.env.PORT || 5000;

    connectDB()
        .then(() => {
            app.listen(PORT, () => {
                console.log(`Server running on port ${PORT}`);
            });
        })
        .catch(error => {
            console.error("Database connection failed:", error);
        });
}

export default app;
