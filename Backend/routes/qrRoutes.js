
const express = require("express");
const router = express.Router();

const {
  generateTableQR,
  verifyTableQR,
} = require("../controllers/qrController");

const {
  createGuestSession,
} = require("../controllers/guestSessionController");

// Generate QR code
router.post("/generate", generateTableQR);

// Verify QR code
router.get("/verify/:token", verifyTableQR);

// Create guest session
router.post("/guest-session", createGuestSession);

module.exports = router;

