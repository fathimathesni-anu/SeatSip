
const express = require("express");
const router = express.Router();

const adminAuthMiddleware = require("../../middleware/adminAuthMiddleware");

const {
  getLoyaltyRules,
  createLoyaltyRule,
  updateLoyaltyRule,
  deleteLoyaltyRule,
} = require("../../controllers/admin/loyaltyRuleController");

// Protect all loyalty rule routes
router.use(adminAuthMiddleware);

// Fetch all loyalty rules
router.get("/", getLoyaltyRules);

// Create a loyalty rule
router.post("/", createLoyaltyRule);

// Update a loyalty rule
router.put("/:id", updateLoyaltyRule);

// Delete a loyalty rule
router.delete("/:id", deleteLoyaltyRule);

module.exports = router;
