
const express = require("express");
const router = express.Router();

const crmAuthMiddleware = require("../../middleware/crmAuthMiddleware");
const upload = require("../../middleware/uploadMiddleware");

const {
  getCRMProfile,
  updateCRMProfile,
  uploadCRMProfilePicture,
  removeCRMProfilePicture,
  changeCRMPassword,
  updateCRMNotifications,
} = require("../../controllers/crm/crmProfileController");

// ========================================
// CRM PROFILE AUTHENTICATION
// ========================================

router.use(crmAuthMiddleware());

// ========================================
// PROFILE ROUTES
// ========================================

// GET /api/crm/profile
router.get("/", getCRMProfile);

// PUT /api/crm/profile
router.put("/", updateCRMProfile);

// POST /api/crm/profile/picture
router.post(
  "/picture",
  upload.single("image"),
  uploadCRMProfilePicture
);

// DELETE /api/crm/profile/picture
router.delete(
  "/picture",
  removeCRMProfilePicture
);

// PUT /api/crm/profile/password
router.put("/password", changeCRMPassword);

// PUT /api/crm/profile/notifications
router.put("/notifications", updateCRMNotifications);

module.exports = router;
