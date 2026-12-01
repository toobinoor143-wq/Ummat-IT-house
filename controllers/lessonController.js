const mongoose = require("mongoose");
const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const Lesson = require("../models/Lesson");

async function listForCourse(req, res, next) {
  try {
    const courseId = req.params.courseId;
    if (!mongoose.isValidObjectId(courseId)) return res.status(400).json({ message: "Invalid course id." });
    const course = await Course.findById(courseId).select("isPublished");
    if (!course) return res.status(404).json({ message: "Course not found." });
    if (req.user.role !== "admin") {
      const enrolled = await Enrollment.exists({ student: req.user.id, course: courseId, status: "approved" });
      if (!enrolled) return res.status(403).json({ message: "Approved enrollment is required to view lessons." });
    }
    const filter = { course: courseId };
    if (req.user.role !== "admin") filter.isPublished = true;
    res.json({ lessons: await Lesson.find(filter).sort({ order: 1 }) });
  } catch (error) { next(error); }
}

async function createLesson(req, res, next) {
  try {
    const lesson = await Lesson.create({ ...req.body, course: req.body.courseId });
    res.status(201).json({ lesson });
  } catch (error) { next(error); }
}

async function updateLesson(req, res, next) {
  try {
    const allowed = ["title", "description", "order", "videoUrl", "materials", "isPublished", "course"];
    const data = Object.fromEntries(allowed.filter((key) => req.body[key] !== undefined).map((key) => [key, req.body[key]]));
    if (req.body.courseId) data.course = req.body.courseId;
    const lesson = await Lesson.findByIdAndUpdate(req.params.id, { $set: data }, { new: true, runValidators: true });
    if (!lesson) return res.status(404).json({ message: "Lesson not found." });
    res.json({ lesson });
  } catch (error) { next(error); }
}

async function deleteLesson(req, res, next) {
  try {
    const lesson = await Lesson.findByIdAndDelete(req.params.id);
    if (!lesson) return res.status(404).json({ message: "Lesson not found." });
    res.json({ message: "Lesson deleted." });
  } catch (error) { next(error); }
}

module.exports = { listForCourse, createLesson, updateLesson, deleteLesson };
