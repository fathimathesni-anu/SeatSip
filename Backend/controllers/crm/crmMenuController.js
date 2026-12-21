
const mongoose = require("mongoose");

const Cafe = require("../../models/shared/Cafe");
const Category = require("../../models/shared/Category");
const Product = require("../../models/shared/Product");

const uploadToCloudinary = require("../../utils/uploadToCloudinary");
const cloudinary = require("../../config/cloudinary");

// ========================================
// COMMON HELPERS
// ========================================

const hasCafeAccess = (req, cafeId) => {
  if (!cafeId || !Array.isArray(req.assignedCafeIds)) {
    return false;
  }

  return req.assignedCafeIds.some(
    (id) => String(id) === String(cafeId)
  );
};

const resolveCafeId = (req) => {
  return (
    req.query.cafeId ||
    req.body.cafeId ||
    (req.assignedCafeIds?.length === 1
      ? String(req.assignedCafeIds[0])
      : null)
  );
};

const parseMealSlots = (value) => {
  if (value === undefined || value === null || value === "") {
    return ["Breakfast"];
  }

  if (Array.isArray(value)) {
    return value;
  }

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  return null;
};

const parseBoolean = (value, defaultValue = true) => {
  if (value === undefined) return defaultValue;

  if (typeof value === "boolean") return value;
  if (value === "true") return true;
  if (value === "false") return false;

  return null;
};

const validateMealSlots = (slots) => {
  const validSlots = ["Breakfast", "Lunch", "Dinner"];

  return (
    Array.isArray(slots) &&
    slots.length > 0 &&
    slots.every((slot) => validSlots.includes(slot)) &&
    new Set(slots).size === slots.length
  );
};

const isValidImageUrl = (value) => {
  if (typeof value !== "string" || !value.trim()) {
    return false;
  }

  try {
    const url = new URL(value.trim());

    return (
      url.protocol === "https:" ||
      url.protocol === "http:"
    );
  } catch {
    return false;
  }
};

const getCloudinaryPublicId = (imageUrl) => {
  if (
    typeof imageUrl !== "string" ||
    !imageUrl.includes("res.cloudinary.com")
  ) {
    return null;
  }

  try {
    const pathname = new URL(imageUrl).pathname;
    const uploadIndex = pathname.indexOf("/upload/");

    if (uploadIndex === -1) return null;

    let publicId = pathname.substring(uploadIndex + 8);

    publicId = publicId.replace(/^v\d+\//, "");
    publicId = publicId.replace(/\.[^/.]+$/, "");

    return publicId || null;
  } catch {
    return null;
  }
};

const deleteCloudinaryImage = async (imageUrl) => {
  const publicId = getCloudinaryPublicId(imageUrl);

  if (!publicId) return;

  try {
    await cloudinary.uploader.destroy(publicId);
    console.log("Old Cloudinary image deleted:", publicId);
  } catch (error) {
    console.error(
      "Old Cloudinary Image Delete Error:",
      error.message
    );
  }
};

const cleanupUploadedImage = async (uploadedImage) => {
  if (!uploadedImage?.publicId) return;

  try {
    await cloudinary.uploader.destroy(uploadedImage.publicId);

    console.log(
      "New uploaded image cleaned up:",
      uploadedImage.publicId
    );
  } catch (error) {
    console.error("Image Cleanup Error:", error.message);
  }
};

const validateProductPrice = (price) => {
  return (
    price !== undefined &&
    price !== null &&
    price !== "" &&
    Number.isFinite(Number(price)) &&
    Number(price) > 0
  );
};

// ========================================
// GET CRM MENU
// GET /api/crm/menu?cafeId=...
// ========================================

const getCRMMenu = async (req, res) => {
  try {
    const cafeId = resolveCafeId(req);

    if (!cafeId || !mongoose.Types.ObjectId.isValid(cafeId)) {
      return res.status(400).json({
        success: false,
        message: "Valid cafe ID is required.",
      });
    }

    if (!hasCafeAccess(req, cafeId)) {
      return res.status(403).json({
        success: false,
        message: "You cannot access this cafe.",
      });
    }

    const cafe = await Cafe.findById(cafeId)
      .select("cafeName address status")
      .lean();

    if (!cafe || cafe.status !== "Active") {
      return res.status(404).json({
        success: false,
        message: "Active cafe not found.",
      });
    }

    const [categories, products] = await Promise.all([
      Category.find({
        cafeId,
      }).sort({ name: 1 }).lean(),

      Product.find({
        cafeId,
      })
        .populate("categoryId", "name")
        .sort({ createdAt: -1 }),
    ]);

    return res.status(200).json({
      success: true,
      cafe: {
        _id: cafe._id,
        cafeName: cafe.cafeName,
        address: cafe.address,
      },
      categories,
      products,
      totalProducts: products.length,
    });
  } catch (error) {
    console.error("Get CRM Menu Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve cafe menu.",
      error: error.message,
    });
  }
};

// ========================================
// CREATE PRODUCT
// POST /api/crm/menu
// ========================================

const createCRMProduct = async (req, res) => {
  let uploadedImage = null;
  let databaseSaved = false;

  try {
    const {
      cafeId,
      categoryId,
      name,
      description,
      price,
      mealSlots,
      isAvailable,
    } = req.body;

    console.log("========== CREATE PRODUCT ==========");
    console.log("Request body:", req.body);
    console.log("File received:", !!req.file);

    if (!cafeId || !mongoose.Types.ObjectId.isValid(cafeId)) {
      return res.status(400).json({
        success: false,
        message: "Valid cafe ID is required.",
      });
    }

    if (!hasCafeAccess(req, cafeId)) {
      return res.status(403).json({
        success: false,
        message: "You cannot manage this cafe.",
      });
    }

    if (!categoryId || !mongoose.Types.ObjectId.isValid(categoryId)) {
      return res.status(400).json({
        success: false,
        message: "Valid category is required.",
      });
    }

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Product name is required.",
      });
    }

    if (!validateProductPrice(price)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid product price.",
      });
    }

    const availability = parseBoolean(isAvailable, true);

    if (availability === null) {
      return res.status(400).json({
        success: false,
        message: "Invalid product availability.",
      });
    }

    const selectedSlots = parseMealSlots(mealSlots);

    if (!validateMealSlots(selectedSlots)) {
      return res.status(400).json({
        success: false,
        message: "Select at least one valid meal slot.",
      });
    }

    const [cafe, categoryExists] = await Promise.all([
      Cafe.findById(cafeId)
        .select("status")
        .lean(),

      Category.exists({
        _id: categoryId,
        cafeId,
        isActive: true,
      }),
    ]);

    if (!cafe || cafe.status !== "Active") {
      return res.status(404).json({
        success: false,
        message: "Active cafe not found.",
      });
    }

    if (!categoryExists) {
      return res.status(400).json({
        success: false,
        message: "Category does not belong to this cafe or is inactive.",
      });
    }

    let imageUrl = "";

    if (req.file) {
      if (!req.file.buffer) {
        throw new Error("Uploaded image buffer is missing.");
      }

      uploadedImage = await uploadToCloudinary(req.file.buffer);

      if (!uploadedImage?.imageUrl) {
        throw new Error("Cloudinary did not return an image URL.");
      }

      imageUrl = uploadedImage.imageUrl;
    }

    const product = await Product.create({
      cafeId,
      categoryId,
      name: name.trim(),
      description:
        typeof description === "string"
          ? description.trim()
          : "",
      image: imageUrl,
      price: Number(price),
      mealSlots: selectedSlots,
      isAvailable: availability,
    });

    databaseSaved = true;

    await product.populate("categoryId", "name");

    console.log("Product created successfully:", product._id);

    return res.status(201).json({
      success: true,
      message: "Menu item added successfully.",
      product,
    });
  } catch (error) {
    console.error("Create CRM Product Error:", error);

    if (!databaseSaved) {
      await cleanupUploadedImage(uploadedImage);
    }

    return res.status(500).json({
      success: false,
      message: "Unable to add menu item.",
      error: error.message,
    });
  }
};

// ========================================
// UPDATE PRODUCT
// PUT /api/crm/menu/:productId
// ========================================

const updateCRMProduct = async (req, res) => {
  let uploadedImage = null;
  let databaseSaved = false;
  let oldImage = null;

  try {
    const { productId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    if (!hasCafeAccess(req, product.cafeId)) {
      return res.status(403).json({
        success: false,
        message: "You cannot modify this product.",
      });
    }

    const {
      categoryId,
      name,
      description,
      image,
      price,
      mealSlots,
      isAvailable,
    } = req.body;

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Product name cannot be empty.",
        });
      }

      product.name = name.trim();
    }

    if (price !== undefined) {
      if (!validateProductPrice(price)) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid product price.",
        });
      }

      product.price = Number(price);
    }

    if (categoryId !== undefined) {
      if (
        typeof categoryId !== "string" ||
        !mongoose.Types.ObjectId.isValid(categoryId)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid category ID.",
        });
      }

      const categoryExists = await Category.exists({
        _id: categoryId,
        cafeId: product.cafeId,
        isActive: true,
      });

      if (!categoryExists) {
        return res.status(400).json({
          success: false,
          message: "Invalid category for this cafe.",
        });
      }

      product.categoryId = categoryId;
    }

    if (description !== undefined) {
      product.description =
        typeof description === "string"
          ? description.trim()
          : "";
    }

    let selectedSlots = null;

    if (mealSlots !== undefined) {
      selectedSlots = parseMealSlots(mealSlots);

      if (!validateMealSlots(selectedSlots)) {
        return res.status(400).json({
          success: false,
          message: "Select at least one valid meal slot.",
        });
      }
    }

    let availability = null;

    if (isAvailable !== undefined) {
      availability = parseBoolean(isAvailable);

      if (availability === null) {
        return res.status(400).json({
          success: false,
          message: "Invalid product availability.",
        });
      }
    }

    oldImage = product.image;

    if (req.file) {
      if (!req.file.buffer) {
        throw new Error("Uploaded image buffer is missing.");
      }

      uploadedImage = await uploadToCloudinary(req.file.buffer);

      if (!uploadedImage?.imageUrl) {
        throw new Error("Cloudinary did not return an image URL.");
      }

      product.image = uploadedImage.imageUrl;
    } else if (typeof image === "string" && image.trim() !== "") {
      if (!isValidImageUrl(image)) {
        return res.status(400).json({
          success: false,
          message: "Image must be a valid HTTP or HTTPS URL.",
        });
      }

      product.image = image.trim();
    }

    if (selectedSlots) {
      product.mealSlots = selectedSlots;
    }

    if (availability !== null) {
      product.isAvailable = availability;
    }

    await product.save();

    databaseSaved = true;

    if (
      req.file &&
      oldImage &&
      oldImage !== product.image
    ) {
      await deleteCloudinaryImage(oldImage);
    }

    await product.populate("categoryId", "name");

    return res.status(200).json({
      success: true,
      message: "Menu item updated successfully.",
      product,
    });
  } catch (error) {
    console.error("Update CRM Product Error:", error);

    if (!databaseSaved) {
      await cleanupUploadedImage(uploadedImage);
    }

    return res.status(500).json({
      success: false,
      message: "Unable to update menu item.",
      error: error.message,
    });
  }
};

// ========================================
// UPDATE PRODUCT AVAILABILITY
// PATCH /api/crm/menu/:productId/availability
// ========================================

const updateCRMProductAvailability = async (req, res) => {
  try {
    const { productId } = req.params;
    const { isAvailable } = req.body;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    if (typeof isAvailable !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isAvailable must be true or false.",
      });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    if (!hasCafeAccess(req, product.cafeId)) {
      return res.status(403).json({
        success: false,
        message: "You cannot modify this product.",
      });
    }

    product.isAvailable = isAvailable;

    await product.save();

    return res.status(200).json({
      success: true,
      message: "Product availability updated.",
      product,
    });
  } catch (error) {
    console.error("Update Product Availability Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update product availability.",
      error: error.message,
    });
  }
};

// ========================================
// DELETE PRODUCT
// DELETE /api/crm/menu/:productId
// ========================================

const deleteCRMProduct = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const product = await Product.findOneAndDelete({
      _id: productId,
      cafeId: {
        $in: req.assignedCafeIds || [],
      },
    });

    if (!product) {
      const productExists = await Product.exists({
        _id: productId,
      });

      if (!productExists) {
        return res.status(404).json({
          success: false,
          message: "Product not found.",
        });
      }

      return res.status(403).json({
        success: false,
        message: "You cannot delete this product.",
      });
    }

    if (product.image) {
      await deleteCloudinaryImage(product.image);
    }

    return res.status(200).json({
      success: true,
      message: "Menu item deleted successfully.",
    });
  } catch (error) {
    console.error("Delete CRM Product Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete menu item.",
      error: error.message,
    });
  }
};

// ========================================
// EXPORT CONTROLLERS
// ========================================

module.exports = {
  getCRMMenu,
  createCRMProduct,
  updateCRMProduct,
  updateCRMProductAvailability,
  deleteCRMProduct,
};
