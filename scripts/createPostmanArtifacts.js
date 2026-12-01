const fs = require("fs");
const path = require("path");

const tag = process.env.POSTMAN_RUN_TAG || `UITEST-${new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14)}`;
const collectionVars = [
  ["baseUrl", "http://localhost:5001"], ["runTag", tag], ["token", ""], ["studentToken", ""], ["adminToken", ""],
  ["studentEmail", `student.${tag.toLowerCase()}@example.test`], ["studentPassword", `Student-${tag}-Pass9!`],
  ["studentNewPassword", `Reset-${tag}-Pass9!`], ["adminEmail", `admin.${tag.toLowerCase()}@example.test`],
  ["adminPassword", `Admin-${tag}-Pass9!`], ["courseId", ""], ["deleteCourseId", ""], ["enrollmentId", ""],
  ["lessonId", ""], ["deleteLessonId", ""], ["productId", ""], ["deleteProductId", ""], ["cartProductId", ""], ["orderId", ""], ["contactId", ""],
  ["faqId", ""], ["testimonialId", ""], ["resetToken", ""],
];

function testScript(expected, extra = "") {
  return [
    `pm.test("HTTP status ${expected}", function () { pm.response.to.have.status(${expected}); });`,
    "pm.test(\"Response is JSON\", function () { pm.response.to.be.json; });",
    "pm.test(\"Response has a JSON object\", function () { pm.expect(pm.response.json()).to.be.an(\"object\"); });",
    extra,
  ].filter(Boolean);
}

function request(name, method, url, options = {}) {
  const headers = [];
  if (options.auth) headers.push({ key: "Authorization", value: `Bearer {{${options.auth}}}` });
  if (options.body !== undefined) headers.push({ key: "Content-Type", value: "application/json" });
  const authDescription = options.authOptional ? `Bearer token is optional${options.auth ? ` (${options.auth} is included when available)` : ""}.` : options.auth ? `Bearer token required (${options.auth} environment variable).` : "No bearer token is required.";
  const req = { method, header: headers, url: `{{baseUrl}}${url}`, description: `Implemented route: ${method} ${url}\nExpected HTTP status: ${options.status ?? 200}.\n${authDescription}${options.body !== undefined ? "\nA sample JSON body is included." : ""}` };
  if (options.body !== undefined) req.body = { mode: "raw", raw: JSON.stringify(options.body, null, 2), options: { raw: { language: "json" } } };
  return { name, request: req, event: [{ listen: "test", script: { type: "text/javascript", exec: testScript(options.status ?? 200, options.capture) } }] };
}

const courseBody = {
  title: "Postman Course {{runTag}}", description: "Automated API test course record.", image: "https://example.test/course.png",
  category: "Web Development", price: 1200, duration: "4 weeks", level: "Beginner", instructor: "API Test Instructor",
  syllabus: ["Test topic one", "Test topic two"], learningMethod: "Online test fixture", isPublished: true,
};
const productBody = {
  name: "Postman Product {{runTag}}", description: "Automated API test product record.", price: 450,
  images: ["https://example.test/product.png"], category: "Prayer Mats", stockQuantity: 20, isAvailable: true,
};

const folders = [
  { name: "Health APIs", item: [
    request("Root status", "GET", "/"),
    request("Database health", "GET", "/api/health"),
  ] },
  { name: "Authentication APIs", item: [
    request("Register student", "POST", "/api/auth/register", { status: 201, body: { name: "Postman Test Student", email: "{{studentEmail}}", password: "{{studentPassword}}", phone: "+920000000001", role: "student" }, capture: "pm.environment.set(\"studentToken\", pm.response.json().token); pm.environment.set(\"token\", pm.response.json().token);" }),
    request("Reject duplicate registration", "POST", "/api/auth/register", { status: 409, body: { name: "Postman Test Student", email: "{{studentEmail}}", password: "{{studentPassword}}", role: "student" } }),
    request("Reject missing registration fields", "POST", "/api/auth/register", { status: 400, body: { email: "missing-fields@example.test" } }),
    request("Reject invalid email", "POST", "/api/auth/register", { status: 400, body: { name: "Invalid Test", email: "invalid-email", password: "SomePassword9!", role: "student" } }),
    request("Login student", "POST", "/api/auth/login", { status: 200, body: { email: "{{studentEmail}}", password: "{{studentPassword}}" }, capture: "pm.environment.set(\"studentToken\", pm.response.json().token); pm.environment.set(\"token\", pm.response.json().token);" }),
    request("Reject incorrect password", "POST", "/api/auth/login", { status: 401, body: { email: "{{studentEmail}}", password: "WrongPassword9!" } }),
    request("Get profile", "GET", "/api/auth/profile", { auth: "studentToken" }),
    request("Update profile", "PATCH", "/api/auth/profile", { auth: "studentToken", body: { name: "Postman Test Student Updated", phone: "+920000000002" } }),
    request("Request password reset", "POST", "/api/auth/forgot-password", { status: 202, body: { email: "{{studentEmail}}" }, capture: "if (pm.response.json().developmentResetToken) pm.environment.set(\"resetToken\", pm.response.json().developmentResetToken);" }),
    request("Reset password (development token)", "POST", "/api/auth/reset-password", { body: { token: "{{resetToken}}", password: "{{studentNewPassword}}" } }),
    request("Login with reset password", "POST", "/api/auth/login", { body: { email: "{{studentEmail}}", password: "{{studentNewPassword}}" }, capture: "pm.environment.set(\"studentToken\", pm.response.json().token); pm.environment.set(\"token\", pm.response.json().token);" }),
    request("Login admin test account", "POST", "/api/auth/login", { body: { email: "{{adminEmail}}", password: "{{adminPassword}}" }, capture: "pm.environment.set(\"adminToken\", pm.response.json().token);" }),
    request("Logout (stateless)", "POST", "/api/auth/logout", { auth: "studentToken" }),
    request("Reject missing bearer token", "GET", "/api/auth/profile", { status: 401, auth: "missingToken" }),
  ] },
  { name: "Course APIs", item: [
    request("List published courses", "GET", "/api/courses?limit=100"),
    request("Reject invalid course id", "GET", "/api/courses/not-a-mongo-id", { status: 400 }),
    request("Admin list all courses", "GET", "/api/courses/admin/all", { auth: "adminToken" }),
    request("Create course", "POST", "/api/courses", { auth: "adminToken", status: 201, body: courseBody, capture: "pm.environment.set(\"courseId\", pm.response.json().course._id);" }),
    request("Read created course", "GET", "/api/courses/{{courseId}}"),
    request("Admin list confirms created course", "GET", "/api/courses/admin/all", { auth: "adminToken" }),
    request("Update course", "PATCH", "/api/courses/{{courseId}}", { auth: "adminToken", body: { price: 1350, learningMethod: "Updated API test fixture" } }),
    request("Create disposable course for delete test", "POST", "/api/courses", { auth: "adminToken", status: 201, body: { ...courseBody, title: "Delete Test {{runTag}}", slug: "delete-test-{{runTag}}" }, capture: "pm.environment.set(\"deleteCourseId\", pm.response.json().course._id);" }),
    request("Delete disposable course", "DELETE", "/api/courses/{{deleteCourseId}}", { auth: "adminToken" }),
  ] },
  { name: "Enrollment APIs", item: [
    request("Enroll student", "POST", "/api/enrollments", { auth: "studentToken", status: 201, body: { courseId: "{{courseId}}" }, capture: "pm.environment.set(\"enrollmentId\", pm.response.json().enrollment._id);" }),
    request("Reject duplicate enrollment", "POST", "/api/enrollments", { auth: "studentToken", status: 409, body: { courseId: "{{courseId}}" } }),
    request("List my enrollments", "GET", "/api/enrollments/mine", { auth: "studentToken" }),
    request("Student dashboard", "GET", "/api/enrollments/dashboard", { auth: "studentToken" }),
    request("Admin list enrollments", "GET", "/api/enrollments", { auth: "adminToken" }),
    request("Approve enrollment", "PATCH", "/api/enrollments/{{enrollmentId}}", { auth: "adminToken", body: { status: "approved" } }),
    request("Reject invalid enrollment id", "PATCH", "/api/enrollments/not-a-mongo-id", { auth: "adminToken", status: 400, body: { status: "approved" } }),
  ] },
  { name: "Lesson APIs", item: [
    request("Create lesson", "POST", "/api/lessons", { auth: "adminToken", status: 201, body: { courseId: "{{courseId}}", title: "Postman lesson {{runTag}}", description: "Automated test lesson", order: 1, videoUrl: "https://example.test/video", materials: [{ title: "Test material", url: "https://example.test/material.pdf" }], isPublished: true }, capture: "pm.environment.set(\"lessonId\", pm.response.json().lesson._id);" }),
    request("List enrolled course lessons", "GET", "/api/lessons/course/{{courseId}}", { auth: "studentToken" }),
    request("Update lesson", "PATCH", "/api/lessons/{{lessonId}}", { auth: "adminToken", body: { title: "Updated Postman lesson {{runTag}}" } }),
    request("Record lesson progress", "POST", "/api/enrollments/{{enrollmentId}}/lessons/{{lessonId}}/complete", { auth: "studentToken" }),
    request("Create disposable lesson for delete test", "POST", "/api/lessons", { auth: "adminToken", status: 201, body: { courseId: "{{courseId}}", title: "Delete test lesson {{runTag}}", description: "Disposable lesson fixture.", order: 99, isPublished: true }, capture: "pm.environment.set(\"deleteLessonId\", pm.response.json().lesson._id);" }),
    request("Delete disposable lesson", "DELETE", "/api/lessons/{{deleteLessonId}}", { auth: "adminToken" }),
    request("Reject lesson access without token", "GET", "/api/lessons/course/{{courseId}}", { status: 401, auth: "missingToken" }),
  ] },
  { name: "Product APIs", item: [
    request("List products", "GET", "/api/products?sort=price_asc"),
    request("Admin list products", "GET", "/api/products/admin/all", { auth: "adminToken" }),
    request("Create product", "POST", "/api/products", { auth: "adminToken", status: 201, body: productBody, capture: "pm.environment.set(\"productId\", pm.response.json().product._id);" }),
    request("Read created product", "GET", "/api/products/{{productId}}", { authOptional: true }),
    request("Update product", "PATCH", "/api/products/{{productId}}", { auth: "adminToken", body: { price: 500, description: "Updated API test product" } }),
    request("Update product stock", "PATCH", "/api/products/{{productId}}/stock", { auth: "adminToken", body: { stockQuantity: 25 } }),
    request("Create disposable product", "POST", "/api/products", { auth: "adminToken", status: 201, body: { ...productBody, name: "Delete Test {{runTag}}", slug: "delete-product-{{runTag}}" }, capture: "pm.environment.set(\"deleteProductId\", pm.response.json().product._id);" }),
    request("Create cart test product", "POST", "/api/products", { auth: "adminToken", status: 201, body: { ...productBody, name: "Cart Test Product {{runTag}}", slug: "cart-product-{{runTag}}" }, capture: "pm.environment.set(\"cartProductId\", pm.response.json().product._id);" }),
    request("Delete disposable product", "DELETE", "/api/products/{{deleteProductId}}", { auth: "adminToken" }),
    request("Reject invalid product id", "GET", "/api/products/not-a-mongo-id", { status: 400 }),
  ] },
  { name: "Cart APIs", item: [
    request("Add product to cart", "POST", "/api/cart/items", { auth: "studentToken", body: { productId: "{{productId}}", quantity: 2 } }),
    request("Get cart", "GET", "/api/cart", { auth: "studentToken" }),
    request("Update cart quantity", "PATCH", "/api/cart/items/{{productId}}", { auth: "studentToken", body: { quantity: 3 } }),
    request("Add cart test product", "POST", "/api/cart/items", { auth: "studentToken", body: { productId: "{{cartProductId}}", quantity: 1 } }),
    request("Remove cart test product", "DELETE", "/api/cart/items/{{cartProductId}}", { auth: "studentToken" }),
  ] },
  { name: "Order APIs", item: [
    request("Place cash-on-delivery order", "POST", "/api/orders", { auth: "studentToken", authOptional: true, status: 201, body: { customerName: "Postman Test Student", email: "{{studentEmail}}", phone: "+920000000003", deliveryAddress: { country: "Pakistan", city: "Test City", postalCode: "00000", street: "Test Street 1" }, items: [{ productId: "{{productId}}", quantity: 1 }], paymentMethod: "cod" }, capture: "pm.environment.set(\"orderId\", pm.response.json().order._id);" }),
    request("List my orders", "GET", "/api/orders/mine", { auth: "studentToken" }),
    request("Read own order", "GET", "/api/orders/mine/{{orderId}}", { auth: "studentToken" }),
    request("Admin list orders", "GET", "/api/orders/admin/all", { auth: "adminToken" }),
    request("Admin read order", "GET", "/api/orders/admin/{{orderId}}", { auth: "adminToken" }),
    request("Update order status", "PATCH", "/api/orders/admin/{{orderId}}", { auth: "adminToken", body: { status: "processing", paymentStatus: "pending" } }),
    request("Reject paid state without verification", "PATCH", "/api/orders/admin/{{orderId}}", { auth: "adminToken", status: 400, body: { paymentStatus: "paid" } }),
  ] },
  { name: "Contact APIs", item: [
    request("Submit contact inquiry", "POST", "/api/contact", { status: 201, body: { name: "Postman Test Contact", email: "{{studentEmail}}", phone: "+920000000004", subject: "API test {{runTag}}", message: "This is a clearly labeled Postman API storage test inquiry." }, capture: "pm.environment.set(\"contactId\", pm.response.json().contact.id);" }),
    request("Reject invalid contact email", "POST", "/api/contact", { status: 400, body: { name: "Bad Email Test", email: "invalid-email", subject: "Validation", message: "This is a clearly labeled validation test message." } }),
    request("Reject missing contact fields", "POST", "/api/contact", { status: 400, body: { name: "Missing Fields Test", email: "{{studentEmail}}", subject: "Missing message", message: "" } }),
    request("Admin list inquiries", "GET", "/api/contact", { auth: "adminToken" }),
    request("Update inquiry status", "PATCH", "/api/contact/{{contactId}}", { auth: "adminToken", body: { status: "in_progress" } }),
  ] },
  { name: "FAQs", item: [
    request("List published FAQs", "GET", "/api/faqs"),
    request("Admin list FAQs", "GET", "/api/faqs/admin/all", { auth: "adminToken" }),
    request("Create FAQ", "POST", "/api/faqs", { auth: "adminToken", status: 201, body: { question: "Postman test question {{runTag}}?", answer: "Postman test answer stored in MongoDB.", category: "API Tests", order: 999, isPublished: true }, capture: "pm.environment.set(\"faqId\", pm.response.json().faq._id);" }),
    request("Update FAQ", "PATCH", "/api/faqs/{{faqId}}", { auth: "adminToken", body: { answer: "Updated Postman test answer." } }),
    request("Public FAQ list returns created record", "GET", "/api/faqs"),
    request("Create disposable FAQ for delete test", "POST", "/api/faqs", { auth: "adminToken", status: 201, body: { question: "Delete test FAQ {{runTag}}?", answer: "Disposable test record.", category: "API Tests", order: 1000, isPublished: true }, capture: "pm.environment.set(\"deleteFaqId\", pm.response.json().faq._id);" }),
    request("Delete disposable FAQ", "DELETE", "/api/faqs/{{deleteFaqId}}", { auth: "adminToken" }),
  ] },
  { name: "Testimonials", item: [
    request("List published testimonials", "GET", "/api/testimonials"),
    request("Admin list testimonials", "GET", "/api/testimonials/admin/all", { auth: "adminToken" }),
    request("Create testimonial", "POST", "/api/testimonials", { auth: "adminToken", status: 201, body: { name: "Postman Test {{runTag}}", roleOrCourse: "API test {{runTag}}", quote: "Testimonial record {{runTag}} created for the API storage test.", rating: 5, isPublished: true }, capture: "pm.environment.set(\"testimonialId\", pm.response.json().testimonial._id);" }),
    request("Update testimonial", "PATCH", "/api/testimonials/{{testimonialId}}", { auth: "adminToken", body: { quote: "Updated API test testimonial {{runTag}}." } }),
    request("Public testimonial list returns created record", "GET", "/api/testimonials"),
    request("Create disposable testimonial", "POST", "/api/testimonials", { auth: "adminToken", status: 201, body: { name: "Delete Test {{runTag}}", roleOrCourse: "Disposable API test {{runTag}}", quote: "Temporary testimonial.", rating: 3, isPublished: true }, capture: "pm.environment.set(\"deleteTestimonialId\", pm.response.json().testimonial._id);" }),
    request("Delete disposable testimonial", "DELETE", "/api/testimonials/{{deleteTestimonialId}}", { auth: "adminToken" }),
  ] },
  { name: "Admin APIs", item: [
    request("Admin dashboard statistics", "GET", "/api/admin/dashboard", { auth: "adminToken" }),
    request("List student users", "GET", "/api/admin/users?role=student", { auth: "adminToken", capture: "pm.environment.set(\"userId\", pm.response.json().users.find((user) => user.email === pm.environment.get(\"studentEmail\"))?._id || \"\");" }),
    request("Change test student role", "PATCH", "/api/admin/users/{{userId}}", { auth: "adminToken", body: { role: "customer" } }),
    request("Restore test student role", "PATCH", "/api/admin/users/{{userId}}", { auth: "adminToken", body: { role: "student" } }),
    request("Reject invalid role", "PATCH", "/api/admin/users/{{userId}}", { auth: "adminToken", status: 400, body: { role: "superuser" } }),
  ] },
];

const healthFolderIndex = folders.findIndex((folder) => folder.name === "Health APIs");
const healthFolder = folders.splice(healthFolderIndex, 1)[0];
folders.push(healthFolder);

const faqFolderIndex = folders.findIndex((folder) => folder.name === "FAQs");
const faqFolder = folders.splice(faqFolderIndex, 1)[0];
const testimonialFolderIndex = folders.findIndex((folder) => folder.name === "Testimonials");
const testimonialFolder = folders.splice(testimonialFolderIndex, 1)[0];
folders.splice(faqFolderIndex, 0, { name: "Content APIs", item: [faqFolder, testimonialFolder] });

function addFolderDescriptions(items) {
  for (const folder of items) {
    folder.description = `Ummat IT House ${folder.name} requests. Endpoints and expected response status are documented on each request.`;
    if (folder.item?.length && folder.item[0].item) addFolderDescriptions(folder.item);
  }
}

const collection = {
  info: { name: "Ummat IT House Backend APIs", description: "API documentation and test requests generated from the mounted Express routes. Base URL: http://localhost:5001. Authentication order: register or log in, save the returned JWT into token/studentToken, then run protected requests. Admin requests use adminToken and require a separate test admin account. Successful writes use clearly tagged UITEST data and should be checked in MongoDB Compass. DELETE requests target disposable fixtures. No payment is simulated.", schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json" },
  variable: collectionVars.map(([key, value]) => ({ key, value })), item: folders,
};
addFolderDescriptions(collection.item);
const environment = {
  id: "ummat-it-house-local-env",
  name: "Ummat IT House Local",
  values: collectionVars.map(([key, value]) => ({ key, value: key === "baseUrl" ? "http://localhost:5001" : value, type: "default", enabled: true })),
  _postman_variable_scope: "environment",
  _postman_exported_at: new Date().toISOString(),
  _postman_exported_using: "Postman/12",
};

const outDir = path.resolve(process.cwd(), "postman");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "Ummat IT House Backend APIs.postman_collection.json"), JSON.stringify(collection, null, 2));
fs.writeFileSync(path.join(outDir, "Ummat IT House Local.postman_environment.json"), JSON.stringify(environment, null, 2));
const countRequests = (items) => items.reduce((total, item) => total + (item.request ? 1 : countRequests(item.item || [])), 0);
console.log(JSON.stringify({ tag, requestFolders: folders.length, requests: countRequests(folders), collection: "postman/Ummat IT House Backend APIs.postman_collection.json", environment: "postman/Ummat IT House Local.postman_environment.json" }, null, 2));
