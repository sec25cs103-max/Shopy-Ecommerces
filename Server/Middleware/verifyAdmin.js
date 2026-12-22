import { errorHandler } from "./error.js";

// Use AFTER verifyToken
export const verifyAdmin = (req, res, next) => {
  if (!req.user || !req.user.isAdmin) {
    return next(errorHandler(403, "Admin access only"));
  }
  next();
};