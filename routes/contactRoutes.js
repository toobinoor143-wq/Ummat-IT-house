const express = require("express");
const auth = require("../middleware/authMiddleware");
const admin = require("../middleware/adminMiddleware");
const controller = require("../controllers/contactController");
const router = express.Router();
router.post("/", controller.createContact);
router.get("/", auth, admin, controller.adminList);
router.patch("/:id", auth, admin, controller.adminUpdate);
module.exports = router;
