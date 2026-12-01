const Product = require("../models/Product");

const fields = ["name", "slug", "description", "price", "images", "category", "stockQuantity", "isAvailable"];
const slugify = (value) => String(value || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const pick = (body) => Object.fromEntries(fields.filter((key) => body[key] !== undefined).map((key) => [key, body[key]]));

async function listProducts(req, res, next) {
  try {
    const filter = { isAvailable: true, stockQuantity: { $gt: 0 } };
    if (req.query.category) filter.category = String(req.query.category);
    if (req.query.search) filter.$text = { $search: String(req.query.search).slice(0, 100) };
    const sortMap = { price_asc: { price: 1 }, price_desc: { price: -1 }, name: { name: 1 }, newest: { createdAt: -1 } };
    const sort = sortMap[req.query.sort] || sortMap.newest;
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 24));
    const [products, total] = await Promise.all([Product.find(filter).sort(sort).skip((page - 1) * limit).limit(limit), Product.countDocuments(filter)]);
    res.json({ products, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
}

async function getProduct(req, res, next) {
  try {
    const product = await Product.findOne({ $or: [{ _id: req.params.id }, { slug: req.params.id }] });
    if (!product || (!product.isAvailable && req.user?.role !== "admin")) return res.status(404).json({ message: "Product not found." });
    res.json({ product });
  } catch (error) { next(error); }
}

async function adminList(_req, res, next) {
  try { res.json({ products: await Product.find().sort({ createdAt: -1 }) }); } catch (error) { next(error); }
}

async function createProduct(req, res, next) {
  try {
    const data = pick(req.body); data.slug = slugify(data.slug || data.name);
    const product = await Product.create(data);
    res.status(201).json({ product });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "A product with this slug already exists." });
    next(error);
  }
}

async function updateProduct(req, res, next) {
  try {
    const data = pick(req.body); if (data.slug || data.name) data.slug = slugify(data.slug || data.name);
    const product = await Product.findByIdAndUpdate(req.params.id, { $set: data }, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ message: "Product not found." });
    res.json({ product });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "A product with this slug already exists." });
    next(error);
  }
}

async function deleteProduct(req, res, next) {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found." });
    res.json({ message: "Product deleted." });
  } catch (error) { next(error); }
}

async function updateStock(req, res, next) {
  try {
    const quantity = Number(req.body.stockQuantity);
    if (!Number.isInteger(quantity) || quantity < 0) return res.status(400).json({ message: "stockQuantity must be a nonnegative integer." });
    const product = await Product.findByIdAndUpdate(req.params.id, { $set: { stockQuantity: quantity } }, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ message: "Product not found." });
    res.json({ product });
  } catch (error) { next(error); }
}

module.exports = { listProducts, getProduct, adminList, createProduct, updateProduct, deleteProduct, updateStock };
