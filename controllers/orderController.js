const mongoose = require("mongoose");
const Order = require("../models/Order");
const Product = require("../models/Product");

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function createOrder(req, res, next) {
  const reserved = [];
  try {
    const { customerName, email, phone, deliveryAddress, items, paymentMethod } = req.body;
    if (typeof customerName !== "string" || customerName.trim().length < 2 || !emailPattern.test(String(email || "").trim()) || typeof phone !== "string" || phone.trim().length < 5) {
      return res.status(400).json({ message: "Valid customer name, email, and phone are required." });
    }
    const address = deliveryAddress || {};
    for (const key of ["country", "city", "postalCode", "street"]) {
      if (typeof address[key] !== "string" || !address[key].trim() || address[key].length > 250) return res.status(400).json({ message: `A valid delivery address ${key} is required.` });
    }
    if (!Array.isArray(items) || !items.length || items.length > 50 || !["cod", "card"].includes(paymentMethod)) {
      return res.status(400).json({ message: "Provide order items and a supported payment method (cod or card)." });
    }

    const quantities = new Map();
    for (const item of items) {
      const id = String(item.productId || "").trim(); const quantity = Number(item.quantity);
      if (!id || id.length > 180 || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) return res.status(400).json({ message: "Each item needs a productId or product slug and quantity from 1 to 99." });
      quantities.set(id, (quantities.get(id) || 0) + quantity);
    }
    const orderItems = [];
    for (const [id, quantity] of quantities) {
      const selector = mongoose.isValidObjectId(id) ? { _id: id } : { slug: id };
      const product = await Product.findOneAndUpdate(
        { ...selector, isAvailable: true, stockQuantity: { $gte: quantity } },
        { $inc: { stockQuantity: -quantity } }, { new: true },
      );
      if (!product) throw Object.assign(new Error("One or more products are unavailable or out of stock."), { statusCode: 409 });
      reserved.push({ product, quantity });
      orderItems.push({ product: product.id, name: product.name, image: product.images[0], unitPrice: product.price, quantity });
    }

    const subtotal = orderItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const shipping = Number(process.env.ORDER_SHIPPING_FEE) >= 0 ? Number(process.env.ORDER_SHIPPING_FEE) : 250;
    const order = await Order.create({
      customer: req.user?.id,
      customerName: customerName.trim(), email: String(email).trim().toLowerCase(), phone: phone.trim(),
      deliveryAddress: { country: address.country.trim(), city: address.city.trim(), postalCode: address.postalCode.trim(), street: address.street.trim(), details: String(address.details || "").trim() },
      items: orderItems, subtotal, shipping, total: subtotal + shipping, paymentMethod,
      paymentStatus: paymentMethod === "cod" ? "awaiting_collection" : "pending",
    });
    return res.status(201).json({ order, payment: { status: order.paymentStatus, message: paymentMethod === "card" ? "No payment provider is configured. This order is awaiting payment; no charge was made." : "Payment is due on delivery." } });
  } catch (error) {
    await Promise.allSettled(reserved.map(({ product, quantity }) => Product.updateOne({ _id: product.id }, { $inc: { stockQuantity: quantity } })));
    if (error.statusCode) return res.status(error.statusCode).json({ message: error.message });
    next(error);
  }
}

async function myOrders(req, res, next) {
  try { res.json({ orders: await Order.find({ customer: req.user.id }).sort({ createdAt: -1 }) }); } catch (error) { next(error); }
}

async function getMyOrder(req, res, next) {
  try {
    const order = await Order.findOne({ _id: req.params.id, customer: req.user.id });
    if (!order) return res.status(404).json({ message: "Order not found." });
    res.json({ order });
  } catch (error) { next(error); }
}

async function adminList(_req, res, next) {
  try { res.json({ orders: await Order.find().populate("customer", "name email").sort({ createdAt: -1 }) }); } catch (error) { next(error); }
}

async function adminGet(req, res, next) {
  try {
    const order = await Order.findById(req.params.id).populate("customer", "name email");
    if (!order) return res.status(404).json({ message: "Order not found." });
    res.json({ order });
  } catch (error) { next(error); }
}

async function adminUpdate(req, res, next) {
  try {
    const update = {};
    if (req.body.status !== undefined) update.status = req.body.status;
    if (req.body.paymentStatus !== undefined) update.paymentStatus = req.body.paymentStatus;
    if (!Object.keys(update).length) return res.status(400).json({ message: "Provide an order status or payment status." });
    if (update.paymentStatus === "paid" && req.body.paymentVerified !== true) {
      return res.status(400).json({ message: "Set paymentVerified to true only after confirming receipt outside this system." });
    }
    if (update.paymentStatus === "paid" && req.body.paymentReference) update.paymentReference = String(req.body.paymentReference).slice(0, 200);
    const order = await Order.findByIdAndUpdate(req.params.id, { $set: update }, { new: true, runValidators: true });
    if (!order) return res.status(404).json({ message: "Order not found." });
    res.json({ order });
  } catch (error) { next(error); }
}

module.exports = { createOrder, myOrders, getMyOrder, adminList, adminGet, adminUpdate };
