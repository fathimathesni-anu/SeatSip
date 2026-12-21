
const express = require("express");

const router = express.Router();

// Customer controllers
const {
  registerCustomer,
  generateOTP,
  verifyOTP,
  loginCustomer,
  getCustomerProfile,
  updateCustomerProfile,
} = require("../../controllers/customer/customerController");

// Authentication middleware
const customerAuth = require("../../middleware/customerAuth");

// ========================================
// CUSTOMER REGISTRATION
// ========================================

router.post("/register", registerCustomer);

// ========================================
// OTP GENERATION AND VERIFICATION
// ========================================

router.post("/generate-otp", generateOTP);

router.post("/verify-otp", verifyOTP);

// ========================================
// CUSTOMER LOGIN
// ========================================

router.post("/login", loginCustomer);

// ========================================
// PROTECTED CUSTOMER PROFILE
// ========================================

// Get customer profile
router.get("/profile", customerAuth, getCustomerProfile);

// Update customer profile
router.put("/profile", customerAuth, updateCustomerProfile);

module.exports = router;



