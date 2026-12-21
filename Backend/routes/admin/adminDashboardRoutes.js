
const express = require("express");
const router = express.Router();

const adminAuthMiddleware = require("../../middleware/adminAuthMiddleware");

const {
  getDashboardAlerts,
} = require("../../controllers/admin/adminDashboardController");

router.use(adminAuthMiddleware);

router.get("/alerts", getDashboardAlerts);

module.exports = router;
