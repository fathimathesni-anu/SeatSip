
const express = require("express");
const router = express.Router();

const adminAuthMiddleware = require("../../middleware/adminAuthMiddleware");
const upload = require("../../middleware/uploadMiddleware");

const {
  getAllCafes,
  createCafe,
  updateCafe,
  updateCafeStatus,
} = require("../../controllers/admin/cafeController");

// Protect all cafe management routes
router.use(adminAuthMiddleware);

// Get all cafes
router.get("/", getAllCafes);

// Create cafe with optional cafe image and hero banner
router.post(
  "/",
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "heroImage", maxCount: 1 },
  ]),
  createCafe
);

// Update cafe with optional replacement images
router.put(
  "/:id",
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "heroImage", maxCount: 1 },
  ]),
  updateCafe
);

// Activate or deactivate a cafe
router.patch("/:id/status", updateCafeStatus);

module.exports = router;
