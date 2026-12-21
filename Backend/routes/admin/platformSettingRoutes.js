
const express = require("express");
const router = express.Router();

const adminAuthMiddleware = require("../../middleware/adminAuthMiddleware");

const {
  getLoyaltySettings,
  updateLoyaltySettings,
  getPlatformSettings,
  updatePlatformSettings,
} = require("../../controllers/admin/platformSettingController");

// Protect all routes
router.use(adminAuthMiddleware);

// ======================================
// CENTRALIZED LOYALTY SETTINGS
// ======================================

// Get centralized loyalty settings
router.get("/loyalty-rules", getLoyaltySettings);

// Save centralized loyalty settings
router.put("/loyalty-rules", updateLoyaltySettings);

// ======================================
// PLATFORM SETTINGS
// ======================================

// Get platform settings
router.get("/platform", getPlatformSettings);

// Save platform settings
router.put("/platform", updatePlatformSettings);

module.exports = router;

