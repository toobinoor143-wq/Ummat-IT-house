const crypto = require("crypto");
const User = require("../models/User");
const generateToken = require("../utils/generateToken");

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const publicUser = (user) => ({ id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role });

async function register(req, res, next) {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const phone = String(req.body.phone || "").trim();
    const password = String(req.body.password || "");
    const role = req.body.role || "customer";
    if (name.length < 2 || name.length > 100 || !emailPattern.test(email) || password.length < 8 || password.length > 128) {
      return res.status(400).json({ message: "Provide a valid name, email, and password of 8 to 128 characters." });
    }
    if (! ["student", "customer"].includes(role)) {
      return res.status(400).json({ message: "Role must be student or customer." });
    }
    const existing = await User.findOne({ email }).select("_id");
    if (existing) return res.status(409).json({ message: "An account with this email already exists." });
    const user = await User.create({ name, email, phone, passwordHash: password, role });
    return res.status(201).json({ user: publicUser(user), token: generateToken(user.id) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "An account with this email already exists." });
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    if (!emailPattern.test(email) || !password) return res.status(400).json({ message: "A valid email and password are required." });
    const user = await User.findOne({ email }).select("+passwordHash");
    if (!user || !user.isActive || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Email or password is incorrect." });
    }
    return res.json({ user: publicUser(user), token: generateToken(user.id) });
  } catch (error) {
    next(error);
  }
}

function logout(_req, res) {
  // Bearer JWTs are stateless. The client must discard its token on logout.
  res.json({ message: "Signed out. Please discard the token on this device." });
}

async function forgotPassword(req, res, next) {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    if (!emailPattern.test(email)) return res.status(400).json({ message: "Provide a valid email address." });
    const user = await User.findOne({ email, isActive: true }).select("+passwordResetTokenHash +passwordResetExpiresAt");
    const response = { message: "If an active account matches that email, reset instructions are ready." };
    if (user) {
      const token = crypto.randomBytes(32).toString("hex");
      user.passwordResetTokenHash = crypto.createHash("sha256").update(token).digest("hex");
      user.passwordResetExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
      await user.save();
      if (process.env.NODE_ENV !== "production") {
        response.developmentResetToken = token;
        response.note = "Development only: no email provider is configured; use this token in the reset endpoint.";
      }
    }
    return res.status(202).json(response);
  } catch (error) {
    next(error);
  }
}

async function resetPassword(req, res, next) {
  try {
    const token = String(req.body.token || "");
    const password = String(req.body.password || "");
    if (token.length < 32 || password.length < 8 || password.length > 128) {
      return res.status(400).json({ message: "A valid reset token and password of 8 to 128 characters are required." });
    }
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const user = await User.findOne({ passwordResetTokenHash: tokenHash, passwordResetExpiresAt: { $gt: new Date() }, isActive: true })
      .select("+passwordResetTokenHash +passwordResetExpiresAt +passwordHash");
    if (!user) return res.status(400).json({ message: "The reset token is invalid or expired." });
    user.passwordHash = password;
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpiresAt = undefined;
    await user.save();
    return res.json({ message: "Password reset complete. You can now sign in." });
  } catch (error) {
    next(error);
  }
}

function getProfile(req, res) {
  res.json({ user: publicUser(req.user) });
}

async function updateProfile(req, res, next) {
  try {
    const allowed = {};
    if (req.body.name !== undefined) {
      const name = String(req.body.name).trim();
      if (name.length < 2 || name.length > 100) return res.status(400).json({ message: "Name must be between 2 and 100 characters." });
      allowed.name = name;
    }
    if (req.body.phone !== undefined) {
      const phone = String(req.body.phone).trim();
      if (phone.length > 30) return res.status(400).json({ message: "Phone number is too long." });
      allowed.phone = phone;
    }
    const user = await User.findByIdAndUpdate(req.user.id, { $set: allowed }, { new: true, runValidators: true });
    res.json({ user: publicUser(user) });
  } catch (error) {
    next(error);
  }
}

module.exports = { register, login, logout, forgotPassword, resetPassword, getProfile, updateProfile };
