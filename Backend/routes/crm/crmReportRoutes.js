
const express = require("express");
const router = express.Router();

const crmAuthMiddleware = require("../../middleware/crmAuthMiddleware");

const {
  getCRMReports,
} = require("../../controllers/crm/crmReportController");

// Only CRM users with Reports permission can access this API.
router.get("/", crmAuthMiddleware("Reports"), getCRMReports);

module.exports = router;
