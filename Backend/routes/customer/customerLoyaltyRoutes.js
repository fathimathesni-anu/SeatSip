
const express = require("express");
const router = express.Router();

const customerAuth = require("../../middleware/customerAuth");

const {
  getCustomerWallet,
  getCustomerTransactions,
} = require("../../controllers/customer/customerLoyaltyController");

// All customer loyalty routes require authentication
router.use(customerAuth);

// Get logged-in customer's wallet
router.get("/wallet", getCustomerWallet);

// Get logged-in customer's transaction history
router.get("/transactions", getCustomerTransactions);

module.exports = router;
