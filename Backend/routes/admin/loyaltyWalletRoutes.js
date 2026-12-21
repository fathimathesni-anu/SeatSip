
const express = require("express");
const router = express.Router();

const adminAuthMiddleware = require("../../middleware/adminAuthMiddleware");

const {
  getLoyaltyCustomers,
  createManualAdjustment,
  getManualAdjustmentHistory,
} = require("../../controllers/admin/loyaltyWalletController");

// Protect all loyalty adjustment routes
router.use(adminAuthMiddleware);

// Get registered customers and wallet balances
router.get("/customers", getLoyaltyCustomers);

// Create manual points adjustment
router.post("/", createManualAdjustment);

// Get manual adjustment history
router.get("/history", getManualAdjustmentHistory);

module.exports = router;
