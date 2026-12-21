
const express = require("express");
const router = express.Router();

const crmAuthMiddleware = require("../../middleware/crmAuthMiddleware");

const {
  getCRMLoyaltyCustomers,
  createCRMManualAdjustment,
  getCRMAdjustmentHistory,
} = require("../../controllers/crm/crmLoyaltyController");

// All routes require CRM Loyalty permission.
router.use(crmAuthMiddleware("Loyalty"));

// Get eligible customers and their wallet balances.
router.get("/customers", getCRMLoyaltyCustomers);

// Add or deduct loyalty points.
router.post("/adjustments", createCRMManualAdjustment);

// Get manual adjustment history.
router.get("/history", getCRMAdjustmentHistory);

module.exports = router;
