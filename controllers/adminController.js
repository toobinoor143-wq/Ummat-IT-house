const User = require("../models/User");
const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const Product = require("../models/Product");
const Order = require("../models/Order");
const Contact = require("../models/Contact");

async function dashboard(_req, res, next) {
  try {
    const [totalStudents, totalUsers, totalCourses, totalEnrollments, totalProducts, totalOrders, pendingInquiries] = await Promise.all([
      User.countDocuments({ role: "student", isActive: true }), User.countDocuments({ isActive: true }), Course.countDocuments(), Enrollment.countDocuments(), Product.countDocuments(), Order.countDocuments(), Contact.countDocuments({ status: "new" }),
    ]);
    res.json({ stats: { totalStudents, totalUsers, totalCourses, totalEnrollments, totalProducts, totalOrders, pendingInquiries } });
  } catch (error) { next(error); }
}

async function listUsers(req, res, next) {
  try {
    const filter = {};
    if (["student", "customer", "admin"].includes(req.query.role)) filter.role = req.query.role;
    if (req.query.active === "true") filter.isActive = true;
    if (req.query.active === "false") filter.isActive = false;
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 25));
    const [users, total] = await Promise.all([User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit), User.countDocuments(filter)]);
    res.json({ users, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
}

async function updateUser(req, res, next) {
  try {
    const update = {};
    if (req.body.isActive !== undefined) {
      if (typeof req.body.isActive !== "boolean") return res.status(400).json({ message: "isActive must be a boolean." });
      update.isActive = req.body.isActive;
    }
    if (req.body.role !== undefined) {
      if (!["student", "customer", "admin"].includes(req.body.role)) return res.status(400).json({ message: "Role must be student, customer, or admin." });
      if (req.params.id === req.user.id && req.body.role !== "admin") return res.status(400).json({ message: "You cannot remove your own administrator role." });
      update.role = req.body.role;
    }
    if (!Object.keys(update).length) return res.status(400).json({ message: "Provide an account role or active state to update." });
    const user = await User.findByIdAndUpdate(req.params.id, { $set: update }, { new: true, runValidators: true });
    if (!user) return res.status(404).json({ message: "User not found." });
    res.json({ user });
  } catch (error) { next(error); }
}

module.exports = { dashboard, listUsers, updateUser };
