const Cart = require("../models/Cart");
const Product = require("../models/Product");

async function getCart(req, res, next) {
  try {
    const cart = await Cart.findOne({ user: req.user.id }).populate("items.product", "name slug price images category stockQuantity isAvailable");
    const items = cart?.items.filter((item) => item.product) || [];
    const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
    res.json({ items, subtotal });
  } catch (error) { next(error); }
}

async function addToCart(req, res, next) {
  try {
    const productId = String(req.body.productId || ""); const quantity = Number(req.body.quantity || 1);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) return res.status(400).json({ message: "Quantity must be between 1 and 99." });
    const product = await Product.findOne({ _id: productId, isAvailable: true });
    if (!product) return res.status(404).json({ message: "Available product not found." });
    let cart = await Cart.findOne({ user: req.user.id });
    if (!cart) cart = new Cart({ user: req.user.id, items: [] });
    const item = cart.items.find((entry) => entry.product.toString() === productId);
    const requested = (item?.quantity || 0) + quantity;
    if (requested > product.stockQuantity) return res.status(409).json({ message: "Requested quantity exceeds available stock." });
    if (item) item.quantity = requested; else cart.items.push({ product: productId, quantity });
    await cart.save();
    await cart.populate("items.product", "name slug price images category stockQuantity isAvailable");
    res.status(200).json({ cart });
  } catch (error) { next(error); }
}

async function setCartItem(req, res, next) {
  try {
    const quantity = Number(req.body.quantity);
    if (!Number.isInteger(quantity) || quantity < 0 || quantity > 99) return res.status(400).json({ message: "Quantity must be from 0 to 99." });
    const cart = await Cart.findOne({ user: req.user.id });
    if (!cart) return res.status(404).json({ message: "Cart not found." });
    const item = cart.items.find((entry) => entry.product.toString() === req.params.productId);
    if (!item) return res.status(404).json({ message: "Cart item not found." });
    if (quantity === 0) cart.items.pull({ product: req.params.productId });
    else {
      const product = await Product.findOne({ _id: req.params.productId, isAvailable: true });
      if (!product || quantity > product.stockQuantity) return res.status(409).json({ message: "Requested quantity exceeds available stock." });
      item.quantity = quantity;
    }
    await cart.save(); res.json({ cart });
  } catch (error) { next(error); }
}

async function removeCartItem(req, res, next) {
  try {
    const cart = await Cart.findOne({ user: req.user.id });
    if (!cart) return res.status(404).json({ message: "Cart not found." });
    cart.items.pull({ product: req.params.productId }); await cart.save(); res.json({ cart });
  } catch (error) { next(error); }
}

module.exports = { getCart, addToCart, setCartItem, removeCartItem };
