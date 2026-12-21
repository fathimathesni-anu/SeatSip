
const express = require("express");
const router = express.Router();

const crmAuthMiddleware = require("../../middleware/crmAuthMiddleware");

const {
  getCategories,
  createCategory,
  updateCategory,
  toggleCategoryStatus,
  deleteCategory,
} = require("../../controllers/crm/crmCategoryController");

// CRM authentication and Menu permission
router.use(crmAuthMiddleware("Menu"));

// Category routes
router.get("/", getCategories);
router.post("/", createCategory);
router.put("/:categoryId", updateCategory);
router.patch("/:categoryId/status", toggleCategoryStatus);
router.delete("/:categoryId", deleteCategory);

module.exports = router;
