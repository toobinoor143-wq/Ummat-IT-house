const Contact = require("../models/Contact");
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function createContact(req, res, next) {
  try {
    const name = String(req.body.name || "").trim(); const email = String(req.body.email || "").trim().toLowerCase();
    const subject = String(req.body.subject || "").trim(); const message = String(req.body.message || "").trim(); const phone = String(req.body.phone || "").trim();
    if (name.length < 2 || name.length > 100 || !emailPattern.test(email) || subject.length < 2 || subject.length > 160 || message.length < 10 || message.length > 6000) {
      return res.status(400).json({ message: "Provide a valid name, email, subject, and message of at least 10 characters." });
    }
    if (phone.length > 30) return res.status(400).json({ message: "Phone number is too long." });
    const contact = await Contact.create({ name, email, subject, message, phone });
    res.status(201).json({ message: "Your inquiry has been received.", contact: { id: contact.id, status: contact.status } });
  } catch (error) { next(error); }
}

async function adminList(_req, res, next) {
  try { res.json({ inquiries: await Contact.find().sort({ createdAt: -1 }) }); } catch (error) { next(error); }
}

async function adminUpdate(req, res, next) {
  try {
    const inquiry = await Contact.findByIdAndUpdate(req.params.id, { $set: { status: req.body.status } }, { new: true, runValidators: true });
    if (!inquiry) return res.status(404).json({ message: "Inquiry not found." });
    res.json({ inquiry });
  } catch (error) { next(error); }
}

module.exports = { createContact, adminList, adminUpdate };
