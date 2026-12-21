
const express = require("express");
const router = express.Router();

const adminAuthMiddleware = require("../../middleware/adminAuthMiddleware");

const {
  getAllLoyaltyTransactions,
} = require("../../controllers/admin/loyaltyTransactionController");

// Protect all routes
router.use(adminAuthMiddleware);

// Get all loyalty transactions
router.get("/", getAllLoyaltyTransactions);

module.exports = router;
