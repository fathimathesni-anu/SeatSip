
const express = require("express");
const router = express.Router();

const { getOrderReports } = require("../../controllers/admin/reportController");

const adminAuthMiddleware = require("../../middleware/adminAuthMiddleware");

// Order reports
router.get("/orders", adminAuthMiddleware, getOrderReports);

module.exports = router;
