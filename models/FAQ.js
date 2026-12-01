const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  question: { type: String, required: true, trim: true, maxlength: 500 }, answer: { type: String, required: true, trim: true, maxlength: 6000 },
  category: { type: String, trim: true, maxlength: 100 }, order: { type: Number, default: 0 }, isPublished: { type: Boolean, default: false, index: true },
}, { timestamps: true });
module.exports = mongoose.models.FAQ || mongoose.model("FAQ", schema);
