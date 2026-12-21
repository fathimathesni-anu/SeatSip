
const express = require("express");
const router = express.Router();

const adminAuthMiddleware = require("../../middleware/adminAuthMiddleware");

const {
  getRecentOrders,
} = require("../../controllers/admin/adminOrderController");

// All routes require Admin authentication
router.use(adminAuthMiddleware);

// GET /api/admin/orders?limit=5
router.get("/", getRecentOrders);

module.exports = router;
