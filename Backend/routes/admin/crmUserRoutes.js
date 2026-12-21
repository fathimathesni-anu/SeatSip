
const express = require("express");
const router = express.Router();

const adminAuthMiddleware = require("../../middleware/adminAuthMiddleware");

const {
  getAllCRMUsers,
  createCRMUser,
  updateCRMUser,
  updateCRMUserStatus,
} = require("../../controllers/crm/crmUserController");

// Protect all CRM management routes
router.use(adminAuthMiddleware);

// Get all CRM accounts
router.get("/", getAllCRMUsers);

// Create a CRM account
router.post("/", createCRMUser);

// Update CRM account details
router.put("/:id", updateCRMUser);

// Activate or revoke a CRM account
router.patch("/:id/status", updateCRMUserStatus);

module.exports = router;
