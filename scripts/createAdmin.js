require("dotenv").config();

const crypto = require("crypto");
const mongoose = require("mongoose");
const connectDatabase = require("../config/db");
const User = require("../models/User");

async function createAdmin() {
  const email = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const name = String(process.env.ADMIN_NAME || "Site Administrator").trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Set ADMIN_EMAIL to a valid email address before running this command.");
  await connectDatabase();
  const password = crypto.randomBytes(24).toString("base64url");
  const existing = await User.findOne({ email }).select("+passwordHash");
  if (existing) {
    existing.role = "admin";
    existing.isActive = true;
    await existing.save();
    console.log(`Existing account ${email} was granted the administrator role; its password was not changed.`);
  } else {
    await User.create({ name, email, passwordHash: password, role: "admin" });
    console.log(`Admin account created for ${email}. Save this generated password now: ${password}`);
  }
}

createAdmin().catch((error) => {
  console.error("Admin account setup failed:", error.message);
  process.exitCode = 1;
}).finally(async () => {
  await mongoose.disconnect();
});
