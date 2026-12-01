const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
  status: { type: String, enum: ["pending", "approved", "rejected", "completed"], default: "pending", index: true },
  progress: { type: Number, min: 0, max: 100, default: 0 }, enrolledAt: { type: Date, default: Date.now },
  completedLessons: [{ type: mongoose.Schema.Types.ObjectId, ref: "Lesson" }],
}, { timestamps: true });
schema.index({ student: 1, course: 1 }, { unique: true });
module.exports = mongoose.models.Enrollment || mongoose.model("Enrollment", schema);
