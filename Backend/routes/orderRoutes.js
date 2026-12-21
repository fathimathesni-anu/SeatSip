const express = require("express");
const router = express.Router();

const {
  createGuestOrder,
  createCustomerOrder,
  getGuestOrderTracking,
  getCustomerOrderTracking,
} = require("../controllers/orderController");

const customerAuth = require("../middleware/customerAuth");

// ========================================
// GUEST ORDER ROUTES
// ========================================

// Place a guest order.
router.post("/guest", createGuestOrder);

// Track a guest order.
router.get("/guest/:orderId/tracking", getGuestOrderTracking);

// ========================================
// REGISTERED CUSTOMER ORDER ROUTES
// ========================================

// Place an order as an authenticated customer.
router.post("/customer", customerAuth, createCustomerOrder);
router.get("/customer/:orderId/tracking", customerAuth, getCustomerOrderTracking);

module.exports = router;