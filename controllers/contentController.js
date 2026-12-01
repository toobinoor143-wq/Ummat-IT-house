const FAQ = require("../models/FAQ");
const Testimonial = require("../models/Testimonial");

const resources = {
  faqs: { Model: FAQ, fields: ["question", "answer", "category", "order", "isPublished"], sort: { order: 1, createdAt: -1 } },
  testimonials: { Model: Testimonial, fields: ["name", "roleOrCourse", "quote", "image", "rating", "isPublished"], sort: { createdAt: -1 } },
};

function contentHandlers(type) {
  const { Model, fields, sort } = resources[type];
  return {
    async list(req, res, next) {
      try { const filter = req.user?.role === "admin" && req.path.includes("/admin") ? {} : { isPublished: true }; res.json({ [type]: await Model.find(filter).sort(sort) }); } catch (error) { next(error); }
    },
    async create(req, res, next) {
      try { const data = Object.fromEntries(fields.filter((key) => req.body[key] !== undefined).map((key) => [key, req.body[key]])); const item = await Model.create(data); res.status(201).json({ [type.slice(0, -1)]: item }); } catch (error) { next(error); }
    },
    async update(req, res, next) {
      try { const data = Object.fromEntries(fields.filter((key) => req.body[key] !== undefined).map((key) => [key, req.body[key]])); const item = await Model.findByIdAndUpdate(req.params.id, { $set: data }, { new: true, runValidators: true }); if (!item) return res.status(404).json({ message: "Content item not found." }); res.json({ [type.slice(0, -1)]: item }); } catch (error) { next(error); }
    },
    async remove(req, res, next) {
      try { const item = await Model.findByIdAndDelete(req.params.id); if (!item) return res.status(404).json({ message: "Content item not found." }); res.json({ message: "Content item deleted." }); } catch (error) { next(error); }
    },
  };
}

module.exports = { contentHandlers };
