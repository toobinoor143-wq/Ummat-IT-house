const mongoose = require("mongoose");
const itemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true }, name: { type: String, required: true, trim: true }, image: { type: String, trim: true },
  unitPrice: { type: Number, required: true, min: 0 }, quantity: { type: Number, required: true, min: 1 },
}, { _id: false });
const schema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true }, customerName: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, lowercase: true, trim: true }, phone: { type: String, required: true, trim: true, maxlength: 30 },
  deliveryAddress: { country: { type: String, required: true, trim: true }, city: { type: String, required: true, trim: true }, postalCode: { type: String, required: true, trim: true }, street: { type: String, required: true, trim: true }, details: { type: String, trim: true } },
  items: { type: [itemSchema], required: true, validate: (items) => items.length > 0 }, subtotal: { type: Number, required: true, min: 0 }, shipping: { type: Number, required: true, min: 0 }, total: { type: Number, required: true, min: 0 },
  paymentMethod: { type: String, enum: ["cod", "card"], required: true }, paymentStatus: { type: String, enum: ["pending", "awaiting_collection", "paid", "failed", "refunded"], default: "pending", index: true },
  paymentReference: { type: String, trim: true, maxlength: 200 },
  status: { type: String, enum: ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"], default: "pending", index: true },
}, { timestamps: true });
module.exports = mongoose.models.Order || mongoose.model("Order", schema);
