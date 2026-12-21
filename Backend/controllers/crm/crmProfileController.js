
const bcrypt = require("bcryptjs");

const CRMUser = require("../../models/crm/CRMUser");
const CRMUserCafe = require("../../models/crm/CRMUserCafe");

const uploadToCloudinary = require("../../utils/uploadToCloudinary");
const cloudinary = require("../../config/cloudinary");

// ========================================
// CLOUDINARY HELPERS
// ========================================

const deleteCloudinaryImage = async (publicId) => {
  if (!publicId) return;

  try {
    await cloudinary.uploader.destroy(publicId);
    console.log("Old CRM profile image deleted:", publicId);
  } catch (error) {
    console.error("Profile Image Delete Error:", error.message);
  }
};

const cleanupUploadedImage = async (publicId) => {
  if (!publicId) return;

  try {
    await cloudinary.uploader.destroy(publicId);
    console.log("Uncommitted profile image cleaned up:", publicId);
  } catch (error) {
    console.error("Profile Image Cleanup Error:", error.message);
  }
};

// ========================================
// GET CRM PROFILE
// ========================================

const getCRMProfile = async (req, res) => {
  try {
    const crmUser = await CRMUser.findById(req.crmUser._id)
      .select(
        "name email phone role accountStatus notificationPreferences profilePicture"
      )
      .lean();

    if (!crmUser) {
      return res.status(404).json({
        success: false,
        message: "CRM user not found.",
      });
    }

    const assignments = await CRMUserCafe.find({
      crmUserId: crmUser._id,
    })
      .select("cafeId assignedAt")
      .populate({
        path: "cafeId",
        select: "cafeName address contactNumber imageUrl status",
      })
      .lean();

    const assignedCafes = assignments
      .filter(
        (assignment) =>
          assignment.cafeId &&
          assignment.cafeId.status === "Active"
      )
      .map((assignment) => ({
        cafeId: assignment.cafeId._id,
        cafeName: assignment.cafeId.cafeName,
        address: assignment.cafeId.address,
        contactNumber: assignment.cafeId.contactNumber,
        imageUrl: assignment.cafeId.imageUrl,
        status: assignment.cafeId.status,
        assignedAt: assignment.assignedAt,
      }));

    return res.status(200).json({
      success: true,
      message: "CRM profile loaded successfully.",
      data: {
        account: {
          id: crmUser._id,
          fullName: crmUser.name,
          email: crmUser.email,
          phone: crmUser.phone || "",
          roleTitle: crmUser.role,
          accountStatus: crmUser.accountStatus,
          profilePicture: crmUser.profilePicture || "",
        },
        assignedCafes,
        notifications: {
          newOrders:
            crmUser.notificationPreferences?.newOrders ?? true,
          lowStock:
            crmUser.notificationPreferences?.lowStock ?? true,
          dailySummary:
            crmUser.notificationPreferences?.dailySummary ?? false,
        },
      },
    });
  } catch (error) {
    console.error("Get CRM Profile Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load CRM profile.",
    });
  }
};

// ========================================
// UPDATE CRM PROFILE
// ========================================

const updateCRMProfile = async (req, res) => {
  try {
    const { fullName, email, phone } = req.body;

    if (!fullName || !email) {
      return res.status(400).json({
        success: false,
        message: "Name and email are required.",
      });
    }

    const trimmedName = String(fullName).trim();
    const normalizedEmail = String(email).trim().toLowerCase();
    const normalizedPhone = String(phone || "").trim();

    if (!trimmedName || !normalizedEmail) {
      return res.status(400).json({
        success: false,
        message: "Name and email cannot be empty.",
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    const updatedUser = await CRMUser.findByIdAndUpdate(
      req.crmUser._id,
      {
        $set: {
          name: trimmedName,
          email: normalizedEmail,
          phone: normalizedPhone,
        },
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    )
      .select("name email phone role")
      .lean();

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "CRM user not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      data: {
        fullName: updatedUser.name,
        email: updatedUser.email,
        phone: updatedUser.phone || "",
        roleTitle: updatedUser.role,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This email address is already in use.",
      });
    }

    console.error("Update CRM Profile Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update CRM profile.",
    });
  }
};

// ========================================
// UPLOAD CRM PROFILE PICTURE
// ========================================

const uploadCRMProfilePicture = async (req, res) => {
  let uploadedImage = null;
  let databaseSaved = false;

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a profile picture.",
      });
    }

    if (!req.file.buffer || !req.file.size) {
      return res.status(400).json({
        success: false,
        message: "Invalid image file.",
      });
    }

    // Validate actual image MIME type.
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(req.file.mimetype)) {
      return res.status(400).json({
        success: false,
        message: "Only JPG, PNG and WEBP images are allowed.",
      });
    }

    // Upload to a separate Cloudinary folder.
    uploadedImage = await uploadToCloudinary(
      req.file.buffer,
      "plater/crm-profiles"
    );

    if (!uploadedImage?.imageUrl || !uploadedImage?.publicId) {
      throw new Error("Cloudinary image upload failed.");
    }

    // Fetch previous Cloudinary public ID.
    const crmUser = await CRMUser.findById(req.crmUser._id)
      .select("+profilePicturePublicId");

    if (!crmUser) {
      await cleanupUploadedImage(uploadedImage.publicId);

      return res.status(404).json({
        success: false,
        message: "CRM user not found.",
      });
    }

    const oldPublicId = crmUser.profilePicturePublicId;

    // Save the new image.
    crmUser.profilePicture = uploadedImage.imageUrl;
    crmUser.profilePicturePublicId = uploadedImage.publicId;

    await crmUser.save();

    databaseSaved = true;

    // Delete old image only after successful database save.
    if (
      oldPublicId &&
      oldPublicId !== uploadedImage.publicId
    ) {
      await deleteCloudinaryImage(oldPublicId);
    }

    return res.status(200).json({
      success: true,
      message: "Profile picture updated successfully.",
      data: {
        profilePicture: crmUser.profilePicture,
      },
    });
  } catch (error) {
    console.error("Upload CRM Profile Picture Error:", error);

    if (!databaseSaved && uploadedImage?.publicId) {
      await cleanupUploadedImage(uploadedImage.publicId);
    }

    return res.status(500).json({
      success: false,
      message: "Failed to upload profile picture.",
    });
  }
};

// ========================================
// REMOVE CRM PROFILE PICTURE
// ========================================

const removeCRMProfilePicture = async (req, res) => {
  try {
    const crmUser = await CRMUser.findById(req.crmUser._id)
      .select("+profilePicturePublicId");

    if (!crmUser) {
      return res.status(404).json({
        success: false,
        message: "CRM user not found.",
      });
    }

    const oldPublicId = crmUser.profilePicturePublicId;

    // Remove image information from MongoDB.
    crmUser.profilePicture = "";
    crmUser.profilePicturePublicId = "";

    await crmUser.save();

    // Delete Cloudinary image after database update.
    await deleteCloudinaryImage(oldPublicId);

    return res.status(200).json({
      success: true,
      message: "Profile picture removed successfully.",
      data: {
        profilePicture: "",
      },
    });
  } catch (error) {
    console.error("Remove CRM Profile Picture Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to remove profile picture.",
    });
  }
};

// ========================================
// CHANGE CRM PASSWORD
// ========================================

const changeCRMPassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (
      typeof currentPassword !== "string" ||
      typeof newPassword !== "string" ||
      typeof confirmPassword !== "string" ||
      !currentPassword ||
      !newPassword ||
      !confirmPassword
    ) {
      return res.status(400).json({
        success: false,
        message: "Please fill in all password fields.",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must contain at least 8 characters.",
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "New password and confirmation do not match.",
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: "New password must be different from current password.",
      });
    }

    const crmUser = await CRMUser.findById(req.crmUser._id)
      .select("+passwordHash");

    if (!crmUser) {
      return res.status(404).json({
        success: false,
        message: "CRM user not found.",
      });
    }

    const oldPasswordHash = crmUser.passwordHash;

    const isPasswordValid = await bcrypt.compare(
      currentPassword,
      oldPasswordHash
    );

    if (!isPasswordValid) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect.",
      });
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 12);

    const updateResult = await CRMUser.updateOne(
      {
        _id: crmUser._id,
        passwordHash: oldPasswordHash,
      },
      {
        $set: {
          passwordHash: newPasswordHash,
        },
      }
    );

    if (updateResult.matchedCount === 0) {
      return res.status(409).json({
        success: false,
        message: "Password was changed by another request. Please try again.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Password changed successfully.",
    });
  } catch (error) {
    console.error("Change CRM Password Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to change password.",
    });
  }
};

// ========================================
// UPDATE NOTIFICATION PREFERENCES
// ========================================

const updateCRMNotifications = async (req, res) => {
  try {
    const {
      newOrders,
      lowStock,
      dailySummary,
    } = req.body;

    if (
      typeof newOrders !== "boolean" ||
      typeof lowStock !== "boolean" ||
      typeof dailySummary !== "boolean"
    ) {
      return res.status(400).json({
        success: false,
        message: "All notification preferences must be true or false.",
      });
    }

    const updatedUser = await CRMUser.findByIdAndUpdate(
      req.crmUser._id,
      {
        $set: {
          "notificationPreferences.newOrders": newOrders,
          "notificationPreferences.lowStock": lowStock,
          "notificationPreferences.dailySummary": dailySummary,
        },
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    )
      .select("notificationPreferences")
      .lean();

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "CRM user not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notification preferences saved successfully.",
      data: updatedUser.notificationPreferences,
    });
  } catch (error) {
    console.error("Update CRM Notifications Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update notification preferences.",
    });
  }
};

// ========================================
// EXPORT CONTROLLERS
// ========================================

module.exports = {
  getCRMProfile,
  updateCRMProfile,
  uploadCRMProfilePicture,
  removeCRMProfilePicture,
  changeCRMPassword,
  updateCRMNotifications,
};
