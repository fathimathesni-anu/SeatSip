
const express = require("express");
const router = express.Router();

const crmAuthMiddleware = require("../../middleware/crmAuthMiddleware");

const {
  getCafeTables,
  createCafeTable,
  updateCafeTable,
  deleteCafeTable,
} = require("../../controllers/crm/crmTableController");

// All table routes require CRM authentication
// and the Tables permission.
router.use(crmAuthMiddleware("Tables"));

// GET: Retrieve cafe tables
router.get("/", getCafeTables);

// POST: Create a new cafe table
router.post("/", createCafeTable);

// PATCH: Update an existing cafe table
router.patch("/:tableId", updateCafeTable);

// DELETE: Delete a table if no orders reference it
router.delete("/:tableId", deleteCafeTable);

module.exports = router;
