
const express = require("express");
const router = express.Router();

const crmAuthMiddleware = require("../../middleware/crmAuthMiddleware");

const {
  getCRMDashboard,
} = require("../../controllers/crm/crmDashboardController");

// CRM authentication required.
// No separate module permission is required for the dashboard.
router.get("/", crmAuthMiddleware(), getCRMDashboard);

module.exports = router;
