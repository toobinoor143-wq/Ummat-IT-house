const jwt = require("jsonwebtoken");
const User = require("../models/User");

async function authMiddleware(req, res, next) {
  try {
    const header = req.get("authorization") || "";
    const [scheme, token] = header.split(" ");
    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({ message: "Authentication is required." });
    }
    const secret = process.env.JWT_SECRET;
    if (!secret) return res.status(500).json({ message: "Authentication is not configured." });
    const payload = jwt.verify(token, secret);
    const user = await User.findById(payload.sub).select("-passwordHash -passwordResetTokenHash -passwordResetExpiresAt");
    if (!user || !user.isActive) return res.status(401).json({ message: "This account is unavailable." });
    req.user = user;
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      return res.status(401).json({ message: "The authentication token is invalid or expired." });
    }
    next(error);
  }
}

module.exports = authMiddleware;
