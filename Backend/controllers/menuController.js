
const mongoose = require("mongoose");

const Cafe = require("../models/shared/Cafe");
const Category = require("../models/shared/Category");
const Product = require("../models/shared/Product");

// ========================================
// GET CUSTOMER MENU FOR A SPECIFIC CAFE
// GET /api/menu/:cafeId
// ========================================

const getCustomerMenu = async (req, res) => {
  try {
    const { cafeId } = req.params;

    console.log("\n========== MENU API DEBUG ==========");
    console.log("Requested Cafe ID:", cafeId);
    console.log("Connected Database:", mongoose.connection.name);

    // ========================================
    // 1. Validate Cafe ID
    // ========================================

    if (!mongoose.Types.ObjectId.isValid(cafeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Cafe ID.",
      });
    }

    // ========================================
    // 2. Find Active Cafe
    // ========================================

    console.log("Cafe collection:", Cafe.collection.name);

    const cafe = await Cafe.findById(cafeId).lean();

    if (!cafe) {
      return res.status(404).json({
        success: false,
        message: "Cafe not found in connected database.",
      });
    }

    if (cafe.status !== "Active") {
      return res.status(404).json({
        success: false,
        message: "Cafe is not active.",
      });
    }

    console.log("Active Cafe Found:", cafe.cafeName);

    // ========================================
    // 3. Find Active Categories
    // ========================================

    console.log("Category collection:", Category.collection.name);

    const categories = await Category.find({
      cafeId: cafe._id,
      isActive: true,
    })
      .select("_id cafeId name description isActive")
      .sort({ name: 1 })
      .lean();

    console.log("Active Categories Found:", categories.length);

    // ========================================
    // 4. Find Available Products
    // ========================================

    console.log("Product collection:", Product.collection.name);

    const categoryIds = categories.map(
      (category) => category._id
    );

    let products = [];

    // Avoid unnecessary product query when no categories exist
    if (categoryIds.length > 0) {
      products = await Product.find({
        cafeId: cafe._id,
        categoryId: {
          $in: categoryIds,
        },
        isAvailable: true,
      })
        .select(
          "_id cafeId categoryId name description image price isAvailable mealSlots"
        )
        .sort({ createdAt: -1 })
        .lean();
    }

    console.log("Available Products Found:", products.length);

    // ========================================
    // 5. Group Products by Category
    // ========================================

    const menu = categories
      .map((category) => {
        const categoryProducts = products
          .filter(
            (product) =>
              product.categoryId?.toString() ===
              category._id.toString()
          )
          .map((product) => ({
            _id: product._id,
            cafeId: product.cafeId,
            categoryId: product.categoryId,
            name: product.name,
            description: product.description,
            image: product.image,
            price: product.price,
            isAvailable: product.isAvailable,

            // Breakfast, Lunch and Dinner
            mealSlots: Array.isArray(product.mealSlots)
              ? product.mealSlots
              : [],
          }));

        return {
          categoryId: category._id,
          categoryName: category.name,
          description: category.description,
          products: categoryProducts,
        };
      })
      // Show only categories containing available products
      .filter(
        (category) => category.products.length > 0
      );

    console.log("Categories Displayed:", menu.length);

    // ========================================
    // 6. Cafe Hero Configuration
    // ========================================

    const cafeHero = {
      enabled: cafe.hero?.enabled ?? true,
      imageUrl: cafe.hero?.imageUrl || "",
      heading: cafe.hero?.heading || cafe.cafeName,
      subtitle: cafe.hero?.subtitle || "",
      buttonText:
        cafe.hero?.buttonText || "Explore Menu",
    };

    console.log("Cafe Hero Configuration:", cafeHero);

    console.log("========== END MENU API DEBUG ==========\n");

    // ========================================
    // 7. Return Customer Menu
    // ========================================

    return res.status(200).json({
      success: true,
      message: "Customer menu retrieved successfully.",

      cafe: {
        cafeId: cafe._id,
        cafeName: cafe.cafeName,
        address: cafe.address,

        // Admin-controlled hero configuration
        hero: cafeHero,
      },

      totalCategories: menu.length,
      totalProducts: products.length,
      menu,
    });

  } catch (error) {
    console.error("Get Customer Menu Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while retrieving customer menu.",
    });
  }
};

module.exports = {
  getCustomerMenu,
};
