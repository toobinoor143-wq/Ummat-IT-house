const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const Lesson = require("../models/Lesson");

const fields = ["title", "slug", "description", "image", "category", "price", "duration", "level", "instructor", "syllabus", "learningMethod", "isPublished", "upcomingClasses"];
const slugify = (value) => String(value || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const pick = (body) => Object.fromEntries(fields.filter((key) => body[key] !== undefined).map((key) => [key, body[key]]));

async function listCourses(req, res, next) {
  try {
    const filter = { isPublished: true };
    if (req.query.category) filter.category = String(req.query.category);
    if (req.query.level) filter.level = String(req.query.level);
    if (req.query.search) filter.$text = { $search: String(req.query.search).slice(0, 100) };
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
    const [courses, total] = await Promise.all([
      Course.find(filter).sort(req.query.search ? { score: { $meta: "textScore" } } : { createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Course.countDocuments(filter),
    ]);
    res.json({ courses, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
}

async function getCourse(req, res, next) {
  try {
    const course = await Course.findOne({ $or: [{ _id: req.params.id }, { slug: req.params.id }] });
    if (!course || (!course.isPublished && req.user?.role !== "admin")) return res.status(404).json({ message: "Course not found." });
    res.json({ course });
  } catch (error) { next(error); }
}

async function adminListCourses(_req, res, next) {
  try { res.json({ courses: await Course.find().sort({ createdAt: -1 }) }); } catch (error) { next(error); }
}

async function createCourse(req, res, next) {
  try {
    const data = pick(req.body);
    data.slug = slugify(data.slug || data.title);
    const course = await Course.create(data);
    res.status(201).json({ course });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "A course with this slug already exists." });
    next(error);
  }
}

async function updateCourse(req, res, next) {
  try {
    const data = pick(req.body);
    if (data.slug || data.title) data.slug = slugify(data.slug || data.title);
    const course = await Course.findByIdAndUpdate(req.params.id, { $set: data }, { new: true, runValidators: true });
    if (!course) return res.status(404).json({ message: "Course not found." });
    res.json({ course });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "A course with this slug already exists." });
    next(error);
  }
}

async function deleteCourse(req, res, next) {
  try {
    const [enrollmentCount, lessonCount] = await Promise.all([
      Enrollment.countDocuments({ course: req.params.id }), Lesson.countDocuments({ course: req.params.id }),
    ]);
    if (enrollmentCount || lessonCount) return res.status(409).json({ message: "This course has learning records. Deactivate it instead of deleting it." });
    const course = await Course.findByIdAndDelete(req.params.id);
    if (!course) return res.status(404).json({ message: "Course not found." });
    res.json({ message: "Course deleted." });
  } catch (error) { next(error); }
}

module.exports = { listCourses, getCourse, adminListCourses, createCourse, updateCourse, deleteCourse };
