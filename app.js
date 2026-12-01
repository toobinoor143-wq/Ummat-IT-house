const cors = require("cors");
const express = require("express");
const healthRoutes = require("./routes/healthRoutes");
const authRoutes = require("./routes/authRoutes");
const courseRoutes = require("./routes/courseRoutes");
const enrollmentRoutes = require("./routes/enrollmentRoutes");
const lessonRoutes = require("./routes/lessonRoutes");
const productRoutes = require("./routes/productRoutes");
const cartRoutes = require("./routes/cartRoutes");
const orderRoutes = require("./routes/orderRoutes");
const contactRoutes = require("./routes/contactRoutes");
const adminRoutes = require("./routes/adminRoutes");
const { buildRouter } = require("./routes/contentRoutes");
const rateLimit = require("./middleware/rateLimitMiddleware");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const app = express();
const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.disable("x-powered-by");
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(Object.assign(new Error("Origin is not allowed by CORS."), { statusCode: 403 }));
  },
}));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false, limit: "1mb" }));

app.get("/", (_req, res) => {
  res.json({ message: "Ummat IT House API is running." });
});
app.use("/api", healthRoutes);
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, max: 40, message: "Too many authentication requests. Try again later." }), authRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/enrollments", enrollmentRoutes);
app.use("/api/lessons", lessonRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/contact", rateLimit({ windowMs: 60 * 60 * 1000, max: 20, message: "Too many contact submissions. Try again later." }), contactRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/faqs", buildRouter("faqs"));
app.use("/api/testimonials", buildRouter("testimonials"));
app.use(notFound);
app.use(errorHandler);

module.exports = app;
