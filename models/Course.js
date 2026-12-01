const mongoose = require("mongoose");
const courseSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 }, slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  description: { type: String, required: true, trim: true, maxlength: 12000 }, image: { type: String, trim: true, validate: { validator: (value) => !value || /^https?:\/\//i.test(value), message: "Image must use an http(s) URL." } },
  category: { type: String, required: true, enum: ["Web Development", "Python Programming", "Graphic Design", "Digital Marketing", "Microsoft Office", "Computer Basics", "UI/UX Design"] },
  price: { type: Number, required: true, min: 0 }, duration: { type: String, required: true, trim: true, maxlength: 100 },
  level: { type: String, enum: ["Beginner", "Intermediate", "Advanced", "All Levels"], default: "Beginner" }, instructor: { type: String, trim: true, maxlength: 120 },
  syllabus: [{ type: String, trim: true, maxlength: 300 }], learningMethod: { type: String, trim: true, maxlength: 1000 }, isPublished: { type: Boolean, default: false, index: true },
  upcomingClasses: [{ title: { type: String, trim: true, maxlength: 180 }, startsAt: { type: Date }, meetingUrl: { type: String, trim: true, maxlength: 2000, validate: { validator: (value) => !value || /^https?:\/\//i.test(value), message: "Meeting URL must use http(s)." } } }],
}, { timestamps: true });
courseSchema.index({ title: "text", description: "text", category: "text" });
module.exports = mongoose.models.Course || mongoose.model("Course", courseSchema);
