const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 180 }, slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  description: { type: String, required: true, trim: true, maxlength: 12000 }, price: { type: Number, required: true, min: 0 },
  images: [{ type: String, trim: true, maxlength: 2000, validate: { validator: (value) => /^https?:\/\//i.test(value), message: "Product image must use an http(s) URL." } }], category: { type: String, required: true, enum: ["Islamic Books", "Quran", "Prayer Mats", "Tasbeeh", "Abaya", "Attar", "Islamic Gifts", "Wall Art"] },
  stockQuantity: { type: Number, required: true, min: 0, default: 0 }, isAvailable: { type: Boolean, default: true, index: true },
}, { timestamps: true });
schema.index({ name: "text", description: "text", category: "text" });
module.exports = mongoose.models.Product || mongoose.model("Product", schema);
