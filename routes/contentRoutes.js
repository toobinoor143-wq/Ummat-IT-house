const express = require("express");
const auth = require("../middleware/authMiddleware");
const admin = require("../middleware/adminMiddleware");
const { contentHandlers } = require("../controllers/contentController");

function buildRouter(type) {
  const router = express.Router(); const handlers = contentHandlers(type);
  router.get("/", handlers.list);
  router.get("/admin/all", auth, admin, handlers.list);
  router.post("/", auth, admin, handlers.create);
  router.patch("/:id", auth, admin, handlers.update);
  router.delete("/:id", auth, admin, handlers.remove);
  return router;
}

module.exports = { buildRouter };
