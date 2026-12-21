
const express = require("express");
const router = express.Router();

const crmAuthMiddleware = require("../../middleware/crmAuthMiddleware");
const upload = require("../../middleware/uploadMiddleware");

const {
  getCRMMenu,
  createCRMProduct,
  updateCRMProduct,
  updateCRMProductAvailability,
  deleteCRMProduct,
} = require("../../controllers/crm/crmMenuController");

// All routes require CRM Menu permission
router.use(crmAuthMiddleware("Menu"));

// Get menu
router.get("/", getCRMMenu);

// Create menu item with optional image
router.post("/", upload.single("image"), createCRMProduct);

// Update menu item with optional replacement image
router.put("/:productId", upload.single("image"), updateCRMProduct);

// Update availability (normal JSON request)
router.patch(
  "/:productId/availability",
  updateCRMProductAvailability
);

// Delete menu item
router.delete("/:productId", deleteCRMProduct);

module.exports = router;
