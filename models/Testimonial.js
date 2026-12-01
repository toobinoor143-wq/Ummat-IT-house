const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 }, roleOrCourse: { type: String, trim: true, maxlength: 150 }, quote: { type: String, required: true, trim: true, maxlength: 3000 },
  image: { type: String, trim: true, maxlength: 2000 }, rating: { type: Number, min: 1, max: 5, default: 5 }, isPublished: { type: Boolean, default: false, index: true },
}, { timestamps: true });
module.exports = mongoose.models.Testimonial || mongoose.model("Testimonial", schema);
