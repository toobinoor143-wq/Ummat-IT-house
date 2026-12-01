require("dotenv").config();

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");
const mongoose = require("mongoose");
const connectDatabase = require("../config/db");
const User = require("../models/User");
const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const Lesson = require("../models/Lesson");
const Product = require("../models/Product");
const Cart = require("../models/Cart");
const Order = require("../models/Order");
const Contact = require("../models/Contact");
const FAQ = require("../models/FAQ");
const Testimonial = require("../models/Testimonial");

const collectionPath = path.join(__dirname, "..", "postman", "Ummat IT House Backend APIs.postman_collection.json");
const environmentPath = path.join(__dirname, "..", "postman", "Ummat IT House Local.postman_environment.json");
const collection = JSON.parse(fs.readFileSync(collectionPath, "utf8"));
const exportedEnv = JSON.parse(fs.readFileSync(environmentPath, "utf8"));
const env = Object.fromEntries(exportedEnv.values.map(({ key, value }) => [key, value]));
if (process.env.API_TEST_BASE_URL) env.baseUrl = process.env.API_TEST_BASE_URL;
const results = [];
let initialCounts = {};
let cleanupAllowed = false;

function substitute(value) {
  return String(value).replace(/\{\{([^}]+)\}\}/g, (_match, key) => env[key] ?? "");
}

function flatten(folders, prefix = "") {
  return folders.flatMap((item) => item.item ? flatten(item.item, prefix ? `${prefix}/${item.name}` : item.name) : [{ folder: prefix, item }]);
}

function runPostmanTests(item, responseCode, responseBody, contentType) {
  let failures = [];
  const assertion = (label, fn) => {
    try { fn(); } catch (error) { failures.push(`${label}: ${error.message}`); }
  };
  const be = {};
  Object.defineProperty(be, "json", { get() { assertion("JSON response", () => assert.match(contentType, /application\/json/i)); return true; } });
  const pm = {
    response: {
      json: () => responseBody,
      to: { have: { status: (expected) => assertion(`status ${expected}`, () => assert.equal(responseCode, expected)) }, be },
    },
    environment: { get: (key) => env[key], set: (key, value) => { env[key] = value; } },
    test: (label, fn) => assertion(label, fn),
    expect: (actual) => ({ to: { be: { an: (type) => assertion(`body is ${type}`, () => assert.equal(Array.isArray(actual) ? "array" : typeof actual, type)) } } }),
  };
  for (const event of item.event || []) {
    if (event.listen !== "test") continue;
    vm.runInNewContext(event.script.exec.join("\n"), { pm, console });
  }
  return failures;
}

async function verifyMutation(item, code, body) {
  if (code < 200 || code >= 300) return;
  const name = item.name;
  if (name === "Register student") {
    const user = await User.findOne({ email: env.studentEmail }).select("+passwordHash");
    assert(user && user.role === "student" && await user.comparePassword(env.studentPassword), "registered user/hash not stored");
    assert(!Object.prototype.hasOwnProperty.call(body.user || {}, "passwordHash"), "password hash leaked in response");
  } else if (name === "Update profile") {
    const user = await User.findOne({ email: env.studentEmail });
    assert(user?.name === "Postman Test Student Updated" && user.phone === "+920000000002", "profile update not stored");
  } else if (name === "Request password reset") {
    const user = await User.findOne({ email: env.studentEmail }).select("+passwordResetTokenHash +passwordResetExpiresAt");
    assert(user?.passwordResetTokenHash && user.passwordResetExpiresAt > new Date(), "reset token hash/expiry not stored");
  } else if (name === "Reset password (development token)") {
    const user = await User.findOne({ email: env.studentEmail }).select("+passwordHash +passwordResetTokenHash");
    assert(await user.comparePassword(env.studentNewPassword) && !user.passwordResetTokenHash, "reset password not stored/one-time token not cleared");
  } else if (name === "Create course") {
    const record = await Course.findById(env.courseId);
    assert(record && record.title.includes(env.runTag) && record.isPublished, "course not stored");
  } else if (name === "Create disposable course for delete test") {
    const record = await Course.findById(env.deleteCourseId);
    assert(record && record.title.includes(env.runTag), "disposable course not stored");
  } else if (name === "Update course") {
    const record = await Course.findById(env.courseId);
    assert(record?.price === 1350 && record.learningMethod === "Updated API test fixture", "course update not stored");
  } else if (name === "Delete disposable course") {
    assert(!(await Course.exists({ _id: env.deleteCourseId })), "course DELETE did not remove test course");
  } else if (name === "Enroll student") {
    const student = await User.findOne({ email: env.studentEmail }).select("_id");
    const record = await Enrollment.findById(env.enrollmentId);
    assert(record && String(record.student) === String(student._id) && String(record.course) === env.courseId, "enrollment references not stored");
  } else if (name === "Approve enrollment") {
    const record = await Enrollment.findById(env.enrollmentId);
    assert(record?.status === "approved", "enrollment status not stored");
  } else if (name === "Create lesson") {
    const record = await Lesson.findById(env.lessonId);
    assert(record && String(record.course) === env.courseId && record.order === 1, "lesson/course reference not stored");
  } else if (name === "Create disposable lesson for delete test") {
    const record = await Lesson.findById(env.deleteLessonId);
    assert(record && String(record.course) === env.courseId && record.order === 99, "disposable lesson not stored before DELETE");
  } else if (name === "Update lesson") {
    const record = await Lesson.findById(env.lessonId);
    assert(record?.title.includes("Updated Postman lesson"), "lesson update not stored");
  } else if (name === "Record lesson progress") {
    const record = await Enrollment.findById(env.enrollmentId);
    assert(record?.progress === 100 && record.completedLessons.length === 1, "lesson progress not stored");
  } else if (name === "Delete disposable lesson") {
    assert(!(await Lesson.exists({ _id: env.deleteLessonId })), "lesson DELETE did not remove disposable test lesson");
  } else if (name === "Create product") {
    const record = await Product.findById(env.productId);
    assert(record && record.name.includes(env.runTag) && record.stockQuantity === 20, "product not stored");
  } else if (name === "Create disposable product") {
    const record = await Product.findById(env.deleteProductId);
    assert(record && record.name.includes(env.runTag), "disposable product not stored");
  } else if (name === "Create cart test product") {
    const record = await Product.findById(env.cartProductId);
    assert(record && record.name.includes(env.runTag), "cart test product not stored");
  } else if (name === "Update product") {
    const record = await Product.findById(env.productId);
    assert(record?.price === 500 && record.description === "Updated API test product", "product update not stored");
  } else if (name === "Update product stock") {
    const record = await Product.findById(env.productId);
    assert(record?.stockQuantity === 25, "stock update not stored");
  } else if (name === "Delete disposable product") {
    assert(!(await Product.exists({ _id: env.deleteProductId })), "product DELETE did not remove test product");
  } else if (name === "Add product to cart" || name === "Add cart test product") {
    const user = await User.findOne({ email: env.studentEmail }); const cart = await Cart.findOne({ user: user._id });
    const productId = name === "Add cart test product" ? env.cartProductId : env.productId;
    const expectedQuantity = name === "Add cart test product" ? 1 : 2;
    assert(cart?.items.some((item) => String(item.product) === productId && item.quantity === expectedQuantity), "cart item not stored");
  } else if (name === "Update cart quantity") {
    const user = await User.findOne({ email: env.studentEmail }); const cart = await Cart.findOne({ user: user._id });
    assert(cart?.items.some((item) => String(item.product) === env.productId && item.quantity === 3), "cart quantity not stored");
  } else if (name === "Remove cart test product") {
    const user = await User.findOne({ email: env.studentEmail }); const cart = await Cart.findOne({ user: user._id });
    assert(!cart?.items.some((item) => String(item.product) === env.cartProductId), "cart item DELETE did not remove test item");
  } else if (name === "Place cash-on-delivery order") {
    const record = await Order.findById(env.orderId); const product = await Product.findById(env.productId);
    assert(record && record.items.length === 1 && String(record.items[0].product) === env.productId, "order/item reference not stored");
    assert(record.total === record.subtotal + record.shipping && record.paymentStatus === "awaiting_collection", "order total/payment state incorrect");
    assert(product?.stockQuantity === 24, "order stock reduction not stored");
  } else if (name === "Update order status") {
    const record = await Order.findById(env.orderId);
    assert(record?.status === "processing" && record.paymentStatus === "pending", "order status update not stored");
  } else if (name === "Submit contact inquiry") {
    const record = await Contact.findById(env.contactId);
    assert(record && record.subject.includes(env.runTag) && record.status === "new", "contact inquiry not stored");
  } else if (name === "Update inquiry status") {
    const record = await Contact.findById(env.contactId);
    assert(record?.status === "in_progress", "contact status update not stored");
  } else if (name === "Create FAQ") {
    const record = await FAQ.findById(env.faqId);
    assert(record && record.question.includes(env.runTag) && record.isPublished, "FAQ not stored");
  } else if (name === "Create disposable FAQ for delete test") {
    const record = await FAQ.findById(env.deleteFaqId);
    assert(record && record.question.includes(env.runTag), "disposable FAQ not stored before DELETE");
  } else if (name === "Update FAQ") {
    const record = await FAQ.findById(env.faqId);
    assert(record?.answer === "Updated Postman test answer.", "FAQ update not stored");
  } else if (name === "Delete disposable FAQ") {
    assert(!(await FAQ.exists({ _id: env.deleteFaqId })), "FAQ DELETE did not remove disposable test FAQ");
  } else if (name === "Create testimonial") {
    const record = await Testimonial.findById(env.testimonialId);
    assert(record && record.roleOrCourse === `API test ${env.runTag}` && record.isPublished, "testimonial not stored");
  } else if (name === "Create disposable testimonial") {
    const record = await Testimonial.findById(env.deleteTestimonialId);
    assert(record && record.roleOrCourse.includes(env.runTag), "disposable testimonial not stored before DELETE");
  } else if (name === "Update testimonial") {
    const record = await Testimonial.findById(env.testimonialId);
    assert(record?.quote === `Updated API test testimonial ${env.runTag}.`, "testimonial update not stored");
  } else if (name === "Delete disposable testimonial") {
    assert(!(await Testimonial.exists({ _id: env.deleteTestimonialId })), "testimonial DELETE did not remove disposable test record");
  } else if (name === "Change test student role") {
    assert((await User.findOne({ email: env.studentEmail })).role === "customer", "user role change not stored");
  } else if (name === "Restore test student role") {
    assert((await User.findOne({ email: env.studentEmail })).role === "student", "user role restore not stored");
  }
}

async function cleanup() {
  if (!cleanupAllowed) return;
  const student = await User.findOne({ email: env.studentEmail }).select("_id");
  const courseIds = await Course.find({ title: { $regex: env.runTag, $options: "i" } }).distinct("_id");
  const productIds = await Product.find({ name: { $regex: env.runTag, $options: "i" } }).distinct("_id");
  if (student) {
    await Cart.deleteMany({ user: student._id });
    await Enrollment.deleteMany({ student: student._id });
  }
  await Order.deleteMany({ email: env.studentEmail });
  await Lesson.deleteMany({ course: { $in: courseIds } });
  await Course.deleteMany({ _id: { $in: courseIds } });
  await Product.deleteMany({ _id: { $in: productIds } });
  await Contact.deleteMany({ subject: `API test ${env.runTag}` });
  await FAQ.deleteMany({ question: `Postman test question ${env.runTag}?` });
  await Testimonial.deleteMany({ roleOrCourse: `API test ${env.runTag}` });
  await User.deleteMany({ email: { $in: [env.studentEmail, env.adminEmail] } });
}

async function main() {
  await connectDatabase();
  const db = mongoose.connection.db;
  const names = (await db.listCollections().toArray()).map((entry) => entry.name);
  for (const name of names) initialCounts[name] = await db.collection(name).countDocuments({});
  const untagged = [];
  const taggedUserIds = new Set((await db.collection("users").find({ $or: [{ name: /UITEST-/i }, { email: /UITEST-/i }] }).project({ _id: 1 }).toArray()).map((document) => String(document._id)));
  const taggedCourseIds = new Set((await db.collection("courses").find({ title: /UITEST-/i }).project({ _id: 1 }).toArray()).map((document) => String(document._id)));
  const taggedProductIds = new Set((await db.collection("products").find({ name: /UITEST-/i }).project({ _id: 1 }).toArray()).map((document) => String(document._id)));
  for (const name of names) {
    const documents = await db.collection(name).find({}).toArray();
    const hasOurTestTag = (document) => /UITEST-/i.test(JSON.stringify(document)) ||
      (name === "enrollments" && taggedUserIds.has(String(document.student)) && taggedCourseIds.has(String(document.course))) ||
      (name === "carts" && taggedUserIds.has(String(document.user)) && (document.items || []).every((item) => taggedProductIds.has(String(item.product))));
    if (documents.some((document) => !hasOurTestTag(document))) untagged.push(name);
  }
  if (untagged.length) throw new Error("Refusing to write because non-test documents exist in collections: " + untagged.join(", ") + ". No records were changed.");

  const existingAdmin = await User.findOne({ email: env.adminEmail }).select("+passwordHash");
  if (existingAdmin) {
    if (existingAdmin.role !== "admin" || !(await existingAdmin.comparePassword(env.adminPassword))) {
      throw new Error("The configured test admin email already exists but does not match the expected tagged test account.");
    }
  } else {
    await User.create({ name: `UITEST Admin ${env.runTag}`, email: env.adminEmail, passwordHash: env.adminPassword, role: "admin" });
  }
  cleanupAllowed = true;
  const items = flatten(collection.item);

  for (const { folder, item } of items) {
    const method = item.request.method.toUpperCase();
    const url = substitute(typeof item.request.url === "string" ? item.request.url : item.request.url.raw);
    const headers = Object.fromEntries((item.request.header || []).map((header) => [header.key, substitute(header.value)]));
    const options = { method, headers };
    if (item.request.body?.raw) options.body = substitute(item.request.body.raw);
    let status = 0; let payload = {}; let contentType = ""; let failure = "";
    try {
      const response = await fetch(url, options);
      status = response.status; contentType = response.headers.get("content-type") || "";
      const raw = await response.text();
      try { payload = raw ? JSON.parse(raw) : {}; } catch { payload = { raw }; }
      const pmFailures = runPostmanTests(item, status, payload, contentType);
      if (pmFailures.length) failure = pmFailures.join("; ");
      if (!failure) await verifyMutation(item, status, payload);
    } catch (error) { failure = error.message; }
    results.push({ folder, name: item.name, method, status, result: failure ? "FAIL" : "PASS", detail: failure });
    console.log(`${failure ? "FAIL" : "PASS"} ${method} ${url} (${status})${failure ? ` — ${failure}` : ""}`);
  }
}

main().catch((error) => {
  console.error("Test suite error:", error.message);
  process.exitCode = 1;
}).finally(async () => {
  try {
    const finalCounts = {};
    for (const name of Object.keys(initialCounts)) finalCounts[name] = await mongoose.connection.db.collection(name).countDocuments({});
    console.log("MONGODB_STORAGE_VERIFIED: successful mutation requests were checked against Mongoose records.");
    console.log("TEST_RECORDS_RETAINED_FOR_COMPASS:", JSON.stringify(finalCounts));
  } catch (error) {
    console.error("Cleanup/verification issue:", error.message);
    process.exitCode = 1;
  }
  const passed = results.filter((result) => result.result === "PASS").length;
  const failed = results.length - passed;
  console.log("SUMMARY:", JSON.stringify({ total: results.length, passed, failed, failedEndpoints: results.filter((r) => r.result === "FAIL") }));
  if (failed > 0) process.exitCode = 1;
  await mongoose.disconnect();
});
