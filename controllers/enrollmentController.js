const mongoose = require("mongoose");
const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const Lesson = require("../models/Lesson");
const User = require("../models/User");

async function enroll(req, res, next) {
  try {
    if (req.user.role !== "student") return res.status(403).json({ message: "A student account is required to enroll." });
    const courseId = String(req.body.courseId || "");
    if (!mongoose.isValidObjectId(courseId)) return res.status(400).json({ message: "A valid courseId is required." });
    const course = await Course.findOne({ _id: courseId, isPublished: true }).select("_id");
    if (!course) return res.status(404).json({ message: "Published course not found." });
    const enrollment = await Enrollment.create({ student: req.user.id, course: courseId });
    res.status(201).json({ enrollment });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "You are already enrolled in this course." });
    next(error);
  }
}

async function myEnrollments(req, res, next) {
  try { res.json({ enrollments: await Enrollment.find({ student: req.user.id }).populate("course").sort({ createdAt: -1 }) }); } catch (error) { next(error); }
}

async function dashboard(req, res, next) {
  try {
    const [student, enrollments] = await Promise.all([
      User.findById(req.user.id).select("name email phone role"),
      Enrollment.find({ student: req.user.id }).populate("course").sort({ createdAt: -1 }),
    ]);
    const active = enrollments.filter((item) => item.course && item.status === "approved");
    const courseIds = active.map((item) => item.course._id);
    const [lessonCounts, upcomingClasses] = await Promise.all([
      Lesson.aggregate([{ $match: { course: { $in: courseIds }, isPublished: true } }, { $group: { _id: "$course", count: { $sum: 1 } } }]),
      Course.find({ _id: { $in: courseIds } }).select("title upcomingClasses"),
    ]);
    const countMap = new Map(lessonCounts.map((item) => [String(item._id), item.count]));
    const classes = upcomingClasses.flatMap((course) => (course.upcomingClasses || []).filter((entry) => entry.startsAt > new Date()).map((entry) => ({ courseTitle: course.title, ...entry.toObject() }))).sort((a, b) => a.startsAt - b.startsAt);
    res.json({ student, enrollments, availableLessons: active.reduce((sum, item) => sum + (countMap.get(String(item.course._id)) || 0), 0), upcomingClasses: classes });
  } catch (error) { next(error); }
}

async function completeLesson(req, res, next) {
  try {
    const enrollment = await Enrollment.findOne({ _id: req.params.id, student: req.user.id, status: "approved" });
    if (!enrollment) return res.status(404).json({ message: "Approved enrollment not found." });
    const lesson = await Lesson.findOne({ _id: req.params.lessonId, course: enrollment.course, isPublished: true }).select("_id");
    if (!lesson) return res.status(404).json({ message: "Published lesson not found for this course." });
    if (!enrollment.completedLessons.some((id) => id.equals(lesson._id))) enrollment.completedLessons.push(lesson._id);
    const total = await Lesson.countDocuments({ course: enrollment.course, isPublished: true });
    enrollment.progress = total ? Math.round((enrollment.completedLessons.length / total) * 100) : 0;
    await enrollment.save();
    res.json({ enrollment: { id: enrollment.id, progress: enrollment.progress, completedLessons: enrollment.completedLessons } });
  } catch (error) { next(error); }
}

async function listEnrollments(_req, res, next) {
  try { res.json({ enrollments: await Enrollment.find().populate("student", "name email phone").populate("course", "title slug category").sort({ createdAt: -1 }) }); } catch (error) { next(error); }
}

async function updateEnrollment(req, res, next) {
  try {
    const update = {};
    if (req.body.status !== undefined) update.status = req.body.status;
    if (req.body.progress !== undefined) update.progress = req.body.progress;
    if (!Object.keys(update).length) return res.status(400).json({ message: "Provide status or progress to update." });
    const enrollment = await Enrollment.findByIdAndUpdate(req.params.id, { $set: update }, { new: true, runValidators: true }).populate("student", "name email").populate("course", "title");
    if (!enrollment) return res.status(404).json({ message: "Enrollment not found." });
    res.json({ enrollment });
  } catch (error) { next(error); }
}

module.exports = { enroll, myEnrollments, dashboard, completeLesson, listEnrollments, updateEnrollment };
