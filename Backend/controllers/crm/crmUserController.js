
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const CRMUser = require("../../models/crm/CRMUser");
const CRMUserCafe = require("../../models/crm/CRMUserCafe");
const Cafe = require("../../models/shared/Cafe");
const ActivityLog = require("../../models/admin/ActivityLog");

// ========================================
// CONSTANTS
// ========================================

const ALLOWED_ROLES = ["Assignable", "Shop Manager", "Staff"];

const ALLOWED_PERMISSIONS = [
  "Orders",
  "Menu",
  "Tables",
  "Schedules",
  "Customers",
  "Reports",
  "Loyalty",
  "ActivityLogs",
  "All",
];

const CAFE_FIELDS = "_id cafeName address status";

// ========================================
// HELPER FUNCTIONS
// ========================================

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const isDuplicateKeyError = (error) => error?.code === 11000;

const buildPermissions = (permissions = {}) => {
  const cleanPermissions = {};

  ALLOWED_PERMISSIONS.forEach((permission) => {
    cleanPermissions[permission] =
      permissions?.[permission] === true;
  });

  return cleanPermissions;
};

const getUserSnapshot = (user, cafes = []) => ({
  name: user.name,
  email: user.email,
  role: user.role,
  permissions: user.permissions,
  accountStatus: user.accountStatus,
  cafes: cafes.map((cafe) => ({
    _id: cafe._id,
    cafeName: cafe.cafeName,
    address: cafe.address,
    status: cafe.status,
  })),
});

const createCRMActivityLog = async (
  session,
  req,
  action,
  description,
  changes
) => {
  await ActivityLog.create(
    [
      {
        actorId: req.admin._id,
        actorRole: "Admin",
        cafeId: null,
        action,
        description,
        changes,
      },
    ],
    { session }
  );
};

// Validate cafe IDs and retrieve existing cafes
const validateCafes = async (cafeIds, session = null) => {
  if (!Array.isArray(cafeIds)) {
    throw new Error("Cafe IDs must be provided as an array.");
  }

  const uniqueIds = [...new Set(cafeIds.map(String))];

  for (const id of uniqueIds) {
    if (!isValidId(id)) {
      throw new Error(`Invalid cafe ID: ${id}`);
    }
  }

  if (uniqueIds.length === 0) {
    return [];
  }

  let query = Cafe.find({
    _id: { $in: uniqueIds },
  })
    .select(CAFE_FIELDS)
    .lean();

  if (session) {
    query = query.session(session);
  }

  const cafes = await query;

  if (cafes.length !== uniqueIds.length) {
    throw new Error("One or more selected cafes do not exist.");
  }

  return cafes;
};

// Get cafe assignments for a CRM user
const getUserCafes = async (crmUserId, session = null) => {
  let query = CRMUserCafe.find({
    crmUserId,
  })
    .select("crmUserId cafeId")
    .populate("cafeId", "cafeName address status")
    .lean();

  if (session) {
    query = query.session(session);
  }

  const assignments = await query;

  return assignments
    .filter((assignment) => assignment.cafeId)
    .map((assignment) => assignment.cafeId);
};

// ========================================
// GET ALL CRM USERS
// ========================================

const getAllCRMUsers = async (req, res) => {
  try {
    const crmUsers = await CRMUser.find()
      .select("-passwordHash -__v")
      .sort({ createdAt: -1, _id: -1 })
      .lean();

    if (crmUsers.length === 0) {
      return res.status(200).json({
        success: true,
        count: 0,
        data: [],
      });
    }

    const userIds = crmUsers.map((user) => user._id);

    const assignments = await CRMUserCafe.find({
      crmUserId: { $in: userIds },
    })
      .select("crmUserId cafeId")
      .populate("cafeId", "cafeName address status")
      .lean();

    const cafesByUser = new Map();

    assignments.forEach((assignment) => {
      if (!assignment.cafeId) return;

      const userId = assignment.crmUserId.toString();

      if (!cafesByUser.has(userId)) {
        cafesByUser.set(userId, []);
      }

      cafesByUser.get(userId).push(assignment.cafeId);
    });

    const result = crmUsers.map((user) => ({
      ...user,
      cafes: cafesByUser.get(user._id.toString()) || [],
    }));

    return res.status(200).json({
      success: true,
      count: result.length,
      data: result,
    });
  } catch (error) {
    console.error("Get CRM Users Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve CRM accounts.",
    });
  }
};

// ========================================
// CREATE CRM ACCOUNT
// ========================================

const createCRMUser = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const {
      name,
      email,
      password,
      role,
      permissions,
      cafeIds = [],
      accountStatus = "Inactive",
    } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
    }

    if (role !== undefined && !ALLOWED_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid CRM role.",
      });
    }

    if (!["Active", "Inactive"].includes(accountStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid account status.",
      });
    }

    if (
      permissions !== undefined &&
      (permissions === null ||
        typeof permissions !== "object" ||
        Array.isArray(permissions))
    ) {
      return res.status(400).json({
        success: false,
        message: "Permissions must be an object.",
      });
    }

    if (!Array.isArray(cafeIds)) {
      return res.status(400).json({
        success: false,
        message: "Cafe IDs must be an array.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedName = name.trim();
    const passwordHash = await bcrypt.hash(password, 10);

    const selectedCafes = await validateCafes(cafeIds);

    let createdUser;
    let createdCafes = [];

    await session.withTransaction(async () => {
      const [crmUser] = await CRMUser.create(
        [
          {
            name: normalizedName,
            email: normalizedEmail,
            passwordHash,
            role: role || "Staff",
            permissions: buildPermissions(permissions),
            accountStatus,
          },
        ],
        { session }
      );

      if (selectedCafes.length > 0) {
        await CRMUserCafe.insertMany(
          selectedCafes.map((cafe) => ({
            crmUserId: crmUser._id,
            cafeId: cafe._id,
          })),
          { session }
        );
      }

      createdUser = await CRMUser.findById(crmUser._id)
        .select("-passwordHash -__v")
        .session(session)
        .lean();

      createdCafes = selectedCafes;

      await createCRMActivityLog(
        session,
        req,
        "CRM_USER_CREATED",
        `Admin created CRM account ${normalizedName}.`,
        {
          crmUserId: crmUser._id,
          before: null,
          after: getUserSnapshot(createdUser, createdCafes),
        }
      );
    });

    return res.status(201).json({
      success: true,
      message: "CRM account created successfully.",
      data: {
        ...createdUser,
        cafes: createdCafes,
      },
    });
  } catch (error) {
    console.error("Create CRM User Error:", error);

    if (isDuplicateKeyError(error)) {
      return res.status(409).json({
        success: false,
        message: "A CRM account with this email already exists.",
      });
    }

    return res.status(400).json({
      success: false,
      message: error.message || "Failed to create CRM account.",
    });
  } finally {
    await session.endSession();
  }
};

// ========================================
// UPDATE CRM ACCOUNT
// ========================================

const updateCRMUser = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid CRM account ID.",
      });
    }

    const {
      name,
      email,
      password,
      role,
      permissions,
      cafeIds,
      accountStatus,
    } = req.body;

    if (
      name !== undefined &&
      (typeof name !== "string" || !name.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Name cannot be empty.",
      });
    }

    if (
      email !== undefined &&
      (typeof email !== "string" || !email.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Email cannot be empty.",
      });
    }

    if (role !== undefined && !ALLOWED_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid CRM role.",
      });
    }

    if (
      accountStatus !== undefined &&
      !["Active", "Inactive"].includes(accountStatus)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid account status.",
      });
    }

    if (
      password !== undefined &&
      (typeof password !== "string" || password.length < 8)
    ) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
    }

    if (
      permissions !== undefined &&
      (permissions === null ||
        typeof permissions !== "object" ||
        Array.isArray(permissions))
    ) {
      return res.status(400).json({
        success: false,
        message: "Permissions must be an object.",
      });
    }

    let selectedCafes;

    if (cafeIds !== undefined) {
      selectedCafes = await validateCafes(cafeIds);
    }

    const updateData = {};

    if (name !== undefined) updateData.name = name.trim();
    if (email !== undefined) {
      updateData.email = email.trim().toLowerCase();
    }
    if (role !== undefined) updateData.role = role;
    if (permissions !== undefined) {
      updateData.permissions = buildPermissions(permissions);
    }
    if (accountStatus !== undefined) {
      updateData.accountStatus = accountStatus;
    }
    if (password !== undefined) {
      updateData.passwordHash = await bcrypt.hash(password, 10);
    }

    let updatedUser;
    let assignedCafes = [];
    let beforeSnapshot;
    let afterSnapshot;
    let changesDetected = false;

    await session.withTransaction(async () => {
      const existingUser = await CRMUser.findById(id)
        .select("-passwordHash -__v")
        .session(session)
        .lean();

      if (!existingUser) return;

      const previousCafes = await getUserCafes(id, session);

      beforeSnapshot = getUserSnapshot(
        existingUser,
        previousCafes
      );

      const updateResult = await CRMUser.findByIdAndUpdate(
        id,
        { $set: updateData },
        {
          new: true,
          runValidators: true,
          session,
        }
      )
        .select("-passwordHash -__v")
        .lean();

      if (selectedCafes !== undefined) {
        await CRMUserCafe.deleteMany(
          { crmUserId: id },
          { session }
        );

        if (selectedCafes.length > 0) {
          await CRMUserCafe.insertMany(
            selectedCafes.map((cafe) => ({
              crmUserId: id,
              cafeId: cafe._id,
            })),
            { session }
          );
        }

        assignedCafes = selectedCafes;
      } else {
        assignedCafes = previousCafes;
      }

      updatedUser = updateResult;

      afterSnapshot = getUserSnapshot(
        updatedUser,
        assignedCafes
      );

      const beforeJson = JSON.stringify(beforeSnapshot);
      const afterJson = JSON.stringify(afterSnapshot);

      const passwordChanged = password !== undefined;

      changesDetected =
        beforeJson !== afterJson || passwordChanged;

      if (changesDetected) {
        await createCRMActivityLog(
          session,
          req,
          "CRM_USER_UPDATED",
          `Admin updated CRM account ${updatedUser.name}.`,
          {
            crmUserId: updatedUser._id,
            before: beforeSnapshot,
            after: afterSnapshot,
            passwordChanged,
          }
        );
      }
    });

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "CRM account not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "CRM account updated successfully.",
      data: {
        ...updatedUser,
        cafes: assignedCafes,
      },
    });
  } catch (error) {
    console.error("Update CRM User Error:", error);

    if (isDuplicateKeyError(error)) {
      return res.status(409).json({
        success: false,
        message: "This email is already used by another account.",
      });
    }

    return res.status(400).json({
      success: false,
      message: error.message || "Failed to update CRM account.",
    });
  } finally {
    await session.endSession();
  }
};

// ========================================
// ACTIVATE OR REVOKE CRM ACCOUNT
// ========================================

const updateCRMUserStatus = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { id } = req.params;
    const { accountStatus } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid CRM account ID.",
      });
    }

    if (!["Active", "Inactive"].includes(accountStatus)) {
      return res.status(400).json({
        success: false,
        message: "Status must be Active or Inactive.",
      });
    }

    let crmUser;
    let statusChanged = false;

    await session.withTransaction(async () => {
      const existingUser = await CRMUser.findById(id)
        .select("-passwordHash -__v")
        .session(session)
        .lean();

      if (!existingUser) return;

      const previousStatus = existingUser.accountStatus;

      if (previousStatus === accountStatus) {
        crmUser = existingUser;
        return;
      }

      crmUser = await CRMUser.findByIdAndUpdate(
        id,
        { $set: { accountStatus } },
        {
          new: true,
          runValidators: true,
          session,
        }
      )
        .select("-passwordHash -__v")
        .lean();

      statusChanged = true;

      const action =
        accountStatus === "Active"
          ? "CRM_USER_ACTIVATED"
          : "CRM_USER_DEACTIVATED";

      const description =
        accountStatus === "Active"
          ? `Admin activated CRM account ${crmUser.name}.`
          : `Admin revoked CRM account ${crmUser.name}.`;

      await createCRMActivityLog(
        session,
        req,
        action,
        description,
        {
          crmUserId: crmUser._id,
          crmUserName: crmUser.name,
          email: crmUser.email,
          before: {
            accountStatus: previousStatus,
          },
          after: {
            accountStatus,
          },
        }
      );
    });

    if (!crmUser) {
      return res.status(404).json({
        success: false,
        message: "CRM account not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: `CRM account ${
        accountStatus === "Active" ? "activated" : "revoked"
      } successfully.`,
      data: crmUser,
    });
  } catch (error) {
    console.error("Update CRM Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update CRM account status.",
    });
  } finally {
    await session.endSession();
  }
};

// ========================================
// EXPORTS
// ========================================

module.exports = {
  getAllCRMUsers,
  createCRMUser,
  updateCRMUser,
  updateCRMUserStatus,
};
