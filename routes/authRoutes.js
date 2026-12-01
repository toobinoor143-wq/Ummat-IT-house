const express = require("express");
const auth = require("../middleware/authMiddleware");
const controller = require("../controllers/authController");

const router = express.Router();
router.post("/register", controller.register);
router.post("/login", controller.login);
router.post("/logout", auth, controller.logout);
router.post("/forgot-password", controller.forgotPassword);
router.post("/reset-password", controller.resetPassword);
router.get("/profile", auth, controller.getProfile);
router.patch("/profile", auth, controller.updateProfile);

module.exports = router;
