const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 180 }, description: { type: String, trim: true, maxlength: 8000 },
  order: { type: Number, required: true, min: 1 }, videoUrl: { type: String, trim: true, maxlength: 2000, validate: { validator: (value) => !value || /^https?:\/\//i.test(value), message: "Video URL must use http(s)." } },
  materials: [{ title: { type: String, trim: true }, url: { type: String, trim: true, validate: { validator: (value) => !value || /^https?:\/\//i.test(value), message: "Material URL must use http(s)." } } }], isPublished: { type: Boolean, default: true },
}, { timestamps: true });
schema.index({ course: 1, order: 1 }, { unique: true });
module.exports = mongoose.models.Lesson || mongoose.model("Lesson", schema);
