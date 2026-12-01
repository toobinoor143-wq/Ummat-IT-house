const jwt = require("jsonwebtoken");
const User = require("../models/User");

async function optionalAuth(req, res, next) {
  const header = req.get("authorization");
  if (!header) return next();
  try {
    const [scheme, token] = header.split(" ");
    if (scheme !== "Bearer" || !token || !process.env.JWT_SECRET) return res.status(401).json({ message: "Invalid authentication token." });
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub);
    if (!user || !user.isActive) return res.status(401).json({ message: "This account is unavailable." });
    req.user = user;
    next();
  } catch (_error) { res.status(401).json({ message: "The authentication token is invalid or expired." }); }
}
module.exports = optionalAuth;
