import jwt from "jsonwebtoken";
import { errorHandler } from "./error.js";

export const verifyToken = (req, res, next) => {
  const token = req.cookies?.access_token;

  if (!token) {
    return next(errorHandler(401, "Unauthorized: No token provided"));
  }

  if (!process.env.JWT_SECRET_KEY) {
    console.error("JWT_SECRET_KEY is missing");
    return next(errorHandler(500, "Authentication is not configured"));
  }

  try {
    const decodedUser = jwt.verify(token, process.env.JWT_SECRET_KEY);
    req.user = decodedUser;
    return next();
  } catch (_error) {
    return next(errorHandler(401, "Unauthorized: Invalid or expired token"));
  }
};
