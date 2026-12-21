
const mongoose = require("mongoose");

const Category = require("../../models/shared/Category");
const Product = require("../../models/shared/Product");
const Cafe = require("../../models/shared/Cafe");

// ========================================
// HELPERS
// ========================================

const hasCafeAccess = (req, cafeId) => {
  return (req.assignedCafeIds || []).some(
    (id) => String(id) === String(cafeId)
  );
};

const resolveCafeId = (req) => {
  const requestedCafeId =
    req.query.cafeId || req.body.cafeId;

  if (requestedCafeId) {
    return requestedCafeId;
  }

  const assignedCafeIds = req.assignedCafeIds || [];

  if (assignedCafeIds.length === 1) {
    return String(assignedCafeIds[0]);
  }

  return null;
};

const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// ========================================
// GET ALL CATEGORIES
// GET /api/crm/categories?cafeId=...
// ========================================

const getCategories = async (req, res) => {
  try {
    const cafeId = resolveCafeId(req);

    if (!cafeId || !mongoose.Types.ObjectId.isValid(cafeId)) {
      return res.status(400).json({
        success: false,
        message: "A valid cafe ID is required.",
      });
    }

    if (!hasCafeAccess(req, cafeId)) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this cafe.",
      });
    }

    const categories = await Category.find({ cafeId })
      .sort({ name: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      categories,
      totalCategories: categories.length,
    });
  } catch (error) {
    console.error("Get CRM Categories Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load categories.",
    });
  }
};

// ========================================
// CREATE CATEGORY
// POST /api/crm/categories
// ========================================

const createCategory = async (req, res) => {
  try {
    const cafeId = resolveCafeId(req);

    const name = String(req.body.name || "").trim();
    const description = String(
      req.body.description || ""
    ).trim();

    if (!cafeId || !mongoose.Types.ObjectId.isValid(cafeId)) {
      return res.status(400).json({
        success: false,
        message: "A valid cafe ID is required.",
      });
    }

    if (!hasCafeAccess(req, cafeId)) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this cafe.",
      });
    }

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Category name is required.",
      });
    }

    const cafe = await Cafe.findOne({
      _id: cafeId,
      status: "Active",
    });

    if (!cafe) {
      return res.status(404).json({
        success: false,
        message: "Active cafe not found.",
      });
    }

    const duplicate = await Category.findOne({
      cafeId,
      name: {
        $regex: `^${escapeRegex(name)}$`,
        $options: "i",
      },
    });

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: "This category already exists in this cafe.",
      });
    }

    const category = await Category.create({
      cafeId,
      name,
      description,
      isActive: true,
    });

    return res.status(201).json({
      success: true,
      message: "Category created successfully.",
      category,
    });
  } catch (error) {
    console.error("Create CRM Category Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create category.",
    });
  }
};

// ========================================
// UPDATE CATEGORY
// PUT /api/crm/categories/:categoryId
// ========================================

const updateCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;

    const name = String(req.body.name || "").trim();
    const description = String(
      req.body.description || ""
    ).trim();

    if (!mongoose.Types.ObjectId.isValid(categoryId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID.",
      });
    }

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Category name is required.",
      });
    }

    const category = await Category.findById(categoryId);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found.",
      });
    }

    if (!hasCafeAccess(req, category.cafeId)) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this category.",
      });
    }

    const duplicate = await Category.findOne({
      _id: { $ne: categoryId },
      cafeId: category.cafeId,
      name: {
        $regex: `^${escapeRegex(name)}$`,
        $options: "i",
      },
    });

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: "Another category with this name already exists.",
      });
    }

    category.name = name;
    category.description = description;

    await category.save();

    return res.status(200).json({
      success: true,
      message: "Category updated successfully.",
      category,
    });
  } catch (error) {
    console.error("Update CRM Category Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update category.",
    });
  }
};

// ========================================
// TOGGLE CATEGORY STATUS
// PATCH /api/crm/categories/:categoryId/status
// ========================================

const toggleCategoryStatus = async (req, res) => {
  try {
    const { categoryId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(categoryId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID.",
      });
    }

    if (typeof req.body.isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "A valid category status is required.",
      });
    }

    const category = await Category.findById(categoryId);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found.",
      });
    }

    if (!hasCafeAccess(req, category.cafeId)) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this category.",
      });
    }

    category.isActive = req.body.isActive;

    await category.save();

    return res.status(200).json({
      success: true,
      message: category.isActive
        ? "Category activated successfully."
        : "Category deactivated successfully.",
      category,
    });
  } catch (error) {
    console.error("Toggle Category Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update category status.",
    });
  }
};

// ========================================
// DELETE CATEGORY
// DELETE /api/crm/categories/:categoryId
// ========================================

const deleteCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(categoryId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID.",
      });
    }

    const category = await Category.findById(categoryId);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found.",
      });
    }

    if (!hasCafeAccess(req, category.cafeId)) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this category.",
      });
    }

    const productCount = await Product.countDocuments({
      categoryId: category._id,
    });

    if (productCount > 0) {
      return res.status(409).json({
        success: false,
        message: `This category is used by ${productCount} menu item(s). Reassign or remove those items before deleting it.`,
      });
    }

    await Category.findByIdAndDelete(categoryId);

    return res.status(200).json({
      success: true,
      message: "Category deleted successfully.",
    });
  } catch (error) {
    console.error("Delete CRM Category Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete category.",
    });
  }
};

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  toggleCategoryStatus,
  deleteCategory,
};
