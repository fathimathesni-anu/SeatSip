
const express = require("express");
const router = express.Router();

const adminAuthMiddleware = require("../../middleware/adminAuthMiddleware");

const {
  getCafeTables,
  createCafeTable,
} = require("../../controllers/admin/adminTableController");

// Protect all table management routes
router.use(adminAuthMiddleware);

// GET: Retrieve tables for a selected cafe
router.get("/:cafeId", getCafeTables);

// POST: Create a table and generate QR token
router.post("/", createCafeTable);

module.exports = router;

