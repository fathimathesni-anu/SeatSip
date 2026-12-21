
const express = require("express");
const router = express.Router();

const adminAuthMiddleware = require("../../middleware/adminAuthMiddleware");

const {
  getAllCustomers,
  updateCustomerDecision,
  updateCustomerAccountStatus,
} = require("../../controllers/admin/customerApprovalController");

// Protect all customer approval routes
router.use(adminAuthMiddleware);

// Get all registered customers
router.get("/", getAllCustomers);

// Approve or reject a customer
router.patch("/:id/decision", updateCustomerDecision);

// Suspend or reactivate a customer
router.patch("/:id/status", updateCustomerAccountStatus);

module.exports = router;
