const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 }, email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
  subject: { type: String, required: true, trim: true, maxlength: 160 }, message: { type: String, required: true, trim: true, minlength: 10, maxlength: 6000 },
  phone: { type: String, trim: true, maxlength: 30 },
  status: { type: String, enum: ["new", "in_progress", "resolved"], default: "new", index: true },
}, { timestamps: true });
module.exports = mongoose.models.Contact || mongoose.model("Contact", schema);
