
const mongoose = require("mongoose");

const Cafe = require("../../models/shared/Cafe");
const ActivityLog = require("../../models/admin/ActivityLog");
const uploadToCloudinary = require("../../utils/uploadToCloudinary");

// ========================================
// CONSTANTS
// ========================================

const DEFAULT_HERO = {
  enabled: false,
  imageUrl: "",
  heading: "",
  subtitle: "",
  buttonText: "Explore Menu",
};

// ========================================
// HELPERS
// ========================================

const isValidId = (id) =>
  mongoose.Types.ObjectId.isValid(id);

const isOptionalString = (value) =>
  value === undefined || typeof value === "string";

const normalizeHero = (hero = {}) => ({
  enabled:
    typeof hero.enabled === "boolean"
      ? hero.enabled
      : false,
  imageUrl: hero.imageUrl?.trim() || "",
  heading: hero.heading?.trim() || "",
  subtitle: hero.subtitle?.trim() || "",
  buttonText:
    hero.buttonText?.trim() || "Explore Menu",
});

const validateHero = (hero) => {
  if (
    hero === null ||
    typeof hero !== "object" ||
    Array.isArray(hero)
  ) {
    return "Hero content must be a valid object.";
  }

  const allowedFields = [
    "enabled",
    "imageUrl",
    "heading",
    "subtitle",
    "buttonText",
  ];

  for (const field of allowedFields) {
    if (
      hero[field] !== undefined &&
      field === "enabled" &&
      typeof hero[field] !== "boolean"
    ) {
      return "Hero enabled must be a boolean.";
    }

    if (
      hero[field] !== undefined &&
      field !== "enabled" &&
      typeof hero[field] !== "string"
    ) {
      return `Hero ${field} must be a string.`;
    }
  }

  return null;
};

// Cafe snapshot for activity logs.
const getCafeSnapshot = (cafe) => ({
  cafeName: cafe.cafeName,
  address: cafe.address,
  contactNumber: cafe.contactNumber || "",
  imageUrl: cafe.imageUrl || "",
  hero: normalizeHero(cafe.hero || DEFAULT_HERO),
  status: cafe.status,
});

// Activity log helper.
const createCafeActivityLog = async (
  session,
  req,
  cafe,
  action,
  description,
  changes
) => {
  await ActivityLog.create(
    [
      {
        actorId: req.admin._id,
        actorRole: "Admin",
        cafeId: cafe._id,
        action,
        description,
        changes,
      },
    ],
    { session }
  );
};

// Parse hero JSON sent through FormData.
const parseHero = (hero) => {
  if (hero === undefined) {
    return undefined;
  }

  if (typeof hero === "string") {
    try {
      return JSON.parse(hero);
    } catch {
      throw new Error("Invalid hero JSON data.");
    }
  }

  return hero;
};

// Common error handler.
const handleCafeError = (error, res, defaultMessage) => {
  console.error(defaultMessage, error);

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "A cafe with these details already exists.",
    });
  }

  if (
    error.name === "ValidationError" ||
    error.name === "CastError"
  ) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  if (
    error.message === "Invalid hero JSON data."
  ) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  return res.status(500).json({
    success: false,
    message: defaultMessage,
  });
};

// ========================================
// 1. GET ALL CAFES
// ========================================

const getAllCafes = async (req, res) => {
  try {
    const cafes = await Cafe.find()
      .select("-__v")
      .sort({ createdAt: -1, _id: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: cafes.length,
      cafes,
    });
  } catch (error) {
    return handleCafeError(
      error,
      res,
      "Failed to fetch cafes."
    );
  }
};

// ========================================
// 2. CREATE A NEW CAFE
// ========================================

const createCafe = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const {
      cafeName,
      address,
      contactNumber,
      hero: rawHero,
    } = req.body;

    const hero = parseHero(rawHero);

    if (
      typeof cafeName !== "string" ||
      typeof address !== "string" ||
      !cafeName.trim() ||
      !address.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Cafe name and address are required.",
      });
    }

    if (!isOptionalString(contactNumber)) {
      return res.status(400).json({
        success: false,
        message: "Contact number must be a string.",
      });
    }

    if (hero !== undefined) {
      const heroError = validateHero(hero);

      if (heroError) {
        return res.status(400).json({
          success: false,
          message: heroError,
        });
      }
    }

    let cafeImageUrl = "";
    let heroImageUrl = "";

    // Upload cafe thumbnail.
    if (req.files?.image?.[0]) {
      const uploadedImage = await uploadToCloudinary(
        req.files.image[0].buffer,
        "seatsip/shop-images"
      );

      cafeImageUrl = uploadedImage.imageUrl;
    }

    // Upload hero banner.
    if (req.files?.heroImage?.[0]) {
      const uploadedHero = await uploadToCloudinary(
        req.files.heroImage[0].buffer,
        "seatsip/hero-banners"
      );

      heroImageUrl = uploadedHero.imageUrl;
    }

    await session.startTransaction();

    const cafe = new Cafe({
      cafeName: cafeName.trim(),
      address: address.trim(),
      contactNumber: contactNumber?.trim() || "",
      imageUrl: cafeImageUrl,
      hero: normalizeHero({
        ...(hero || DEFAULT_HERO),
        imageUrl: heroImageUrl,
      }),
    });

    await cafe.save({ session });

    await createCafeActivityLog(
      session,
      req,
      cafe,
      "CAFE_CREATED",
      `Admin created cafe ${cafe.cafeName}.`,
      {
        before: null,
        after: getCafeSnapshot(cafe),
      }
    );

    await session.commitTransaction();

    return res.status(201).json({
      success: true,
      message: "Cafe created successfully.",
      cafe: cafe.toObject(),
    });
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    return handleCafeError(
      error,
      res,
      "Failed to create cafe."
    );
  } finally {
    await session.endSession();
  }
};

// ========================================
// 3. UPDATE CAFE DETAILS
// ========================================

const updateCafe = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { id } = req.params;

    const {
      cafeName,
      address,
      contactNumber,
      hero: rawHero,
    } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid cafe ID.",
      });
    }

    const hero = parseHero(rawHero);

    if (cafeName !== undefined) {
      if (
        typeof cafeName !== "string" ||
        !cafeName.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Valid cafe name is required.",
        });
      }
    }

    if (address !== undefined) {
      if (
        typeof address !== "string" ||
        !address.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Valid cafe address is required.",
        });
      }
    }

    if (
      contactNumber !== undefined &&
      typeof contactNumber !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Contact number must be a string.",
      });
    }

    if (hero !== undefined) {
      const heroError = validateHero(hero);

      if (heroError) {
        return res.status(400).json({
          success: false,
          message: heroError,
        });
      }
    }

    await session.startTransaction();

    const cafe = await Cafe.findById(id).session(session);

    if (!cafe) {
      await session.abortTransaction();

      return res.status(404).json({
        success: false,
        message: "Cafe not found.",
      });
    }

    const before = getCafeSnapshot(cafe);

    // Update normal cafe fields.
    if (cafeName !== undefined) {
      cafe.cafeName = cafeName.trim();
    }

    if (address !== undefined) {
      cafe.address = address.trim();
    }

    if (contactNumber !== undefined) {
      cafe.contactNumber = contactNumber.trim();
    }

    // Replace cafe image only when a new file is uploaded.
    if (req.files?.image?.[0]) {
      const uploadedImage = await uploadToCloudinary(
        req.files.image[0].buffer,
        "seatsip/shop-images"
      );

      cafe.imageUrl = uploadedImage.imageUrl;
    }

    // Merge hero text/settings with existing values.
    if (hero !== undefined) {
      cafe.hero = normalizeHero({
        ...normalizeHero(cafe.hero || DEFAULT_HERO),
        ...hero,
      });
    }

    // Replace hero banner only when a new file is uploaded.
    if (req.files?.heroImage?.[0]) {
      const uploadedHero = await uploadToCloudinary(
        req.files.heroImage[0].buffer,
        "seatsip/hero-banners"
      );

      cafe.hero.imageUrl = uploadedHero.imageUrl;
    }

    await cafe.save({ session });

    const after = getCafeSnapshot(cafe);

    const changedFields = {};

    for (const field of [
      "cafeName",
      "address",
      "contactNumber",
      "imageUrl",
    ]) {
      if (before[field] !== after[field]) {
        changedFields[field] = {
          previousValue: before[field],
          newValue: after[field],
        };
      }
    }

    if (
      JSON.stringify(before.hero) !==
      JSON.stringify(after.hero)
    ) {
      changedFields.hero = {
        previousValue: before.hero,
        newValue: after.hero,
      };
    }

    if (Object.keys(changedFields).length > 0) {
      await createCafeActivityLog(
        session,
        req,
        cafe,
        "CAFE_UPDATED",
        `Admin updated details for cafe ${cafe.cafeName}.`,
        {
          before,
          after,
          changedFields,
        }
      );
    }

    await session.commitTransaction();

    return res.status(200).json({
      success: true,
      message: "Cafe updated successfully.",
      cafe: cafe.toObject(),
    });
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    return handleCafeError(
      error,
      res,
      "Failed to update cafe."
    );
  } finally {
    await session.endSession();
  }
};

// ========================================
// 4. ACTIVATE OR DEACTIVATE A CAFE
// ========================================

const updateCafeStatus = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid cafe ID.",
      });
    }

    if (!["Active", "Inactive"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be Active or Inactive.",
      });
    }

    await session.startTransaction();

    const cafe = await Cafe.findById(id).session(session);

    if (!cafe) {
      await session.abortTransaction();

      return res.status(404).json({
        success: false,
        message: "Cafe not found.",
      });
    }

    const previousStatus = cafe.status;

    if (previousStatus === status) {
      await session.abortTransaction();

      return res.status(200).json({
        success: true,
        message: `Cafe is already ${status.toLowerCase()}.`,
        cafe: cafe.toObject(),
      });
    }

    cafe.status = status;

    await cafe.save({ session });

    const action =
      status === "Active"
        ? "CAFE_ACTIVATED"
        : "CAFE_DEACTIVATED";

    await createCafeActivityLog(
      session,
      req,
      cafe,
      action,
      `Admin ${
        status === "Active" ? "activated" : "deactivated"
      } cafe ${cafe.cafeName}.`,
      {
        cafeName: cafe.cafeName,
        before: {
          status: previousStatus,
        },
        after: {
          status: cafe.status,
        },
      }
    );

    await session.commitTransaction();

    return res.status(200).json({
      success: true,
      message: `Cafe ${status.toLowerCase()} successfully.`,
      cafe: cafe.toObject(),
    });
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    return handleCafeError(
      error,
      res,
      "Failed to update cafe status."
    );
  } finally {
    await session.endSession();
  }
};

// ========================================
// EXPORT CONTROLLERS
// ========================================

module.exports = {
  getAllCafes,
  createCafe,
  updateCafe,
  updateCafeStatus,
};
