
const mongoose = require("mongoose");
const crypto = require("crypto");

const CafeTable = require("../../models/shared/CafeTable");
const Order = require("../../models/shared/Order");

const ALLOWED_STATUSES = [
  "Available",
  "Occupied",
  "Reserved",
];

// ========================================
// CHECK CRM CAFE ASSIGNMENT
// ========================================

const isAssignedCafe = (req, cafeId) => {
  if (!mongoose.Types.ObjectId.isValid(cafeId)) {
    return false;
  }

  return (req.assignedCafeIds || []).some(
    (assignedId) => String(assignedId) === String(cafeId)
  );
};

// ========================================
// GET TABLES
// GET /api/crm/tables?cafeId=...
// ========================================

const getCafeTables = async (req, res) => {
  try {
    const { cafeId } = req.query;

    if (!cafeId) {
      return res.status(400).json({
        success: false,
        message: "Cafe ID is required.",
      });
    }

    if (!isAssignedCafe(req, cafeId)) {
      return res.status(403).json({
        success: false,
        message: "You are not assigned to this cafe.",
      });
    }

    const tables = await CafeTable.find({ cafeId })
      .select("_id cafeId tableNumber qrToken seats status createdAt updatedAt")
      .sort({ tableNumber: 1, _id: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: tables.length,
      data: tables,
    });
  } catch (error) {
    console.error("Get Cafe Tables Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve cafe tables.",
    });
  }
};

// ========================================
// CREATE TABLE
// POST /api/crm/tables
// ========================================

const createCafeTable = async (req, res) => {
  try {
    const {
      cafeId,
      tableNumber,
      seats = 4,
      status = "Available",
    } = req.body;

    if (!cafeId || !tableNumber) {
      return res.status(400).json({
        success: false,
        message: "Cafe ID and table number are required.",
      });
    }

    if (!isAssignedCafe(req, cafeId)) {
      return res.status(403).json({
        success: false,
        message: "You are not assigned to this cafe.",
      });
    }

    const formattedNumber = String(tableNumber).trim();

    if (!formattedNumber || formattedNumber.length > 10) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid table number (maximum 10 characters).",
      });
    }

    const seatCount = Number(seats);

    if (
      !Number.isInteger(seatCount) ||
      seatCount < 1 ||
      seatCount > 20
    ) {
      return res.status(400).json({
        success: false,
        message: "Seating capacity must be between 1 and 20.",
      });
    }

    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid table status.",
      });
    }

    // Generate a unique QR token on the backend.
    const qrToken = crypto.randomBytes(24).toString("hex");

    // Database unique indexes prevent duplicate records.
    const table = await CafeTable.create({
      cafeId,
      tableNumber: formattedNumber,
      qrToken,
      seats: seatCount,
      status,
    });

    return res.status(201).json({
      success: true,
      message: "Cafe table created successfully.",
      data: table,
    });
  } catch (error) {
    console.error("Create Cafe Table Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This table number or QR token already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create cafe table.",
    });
  }
};

// ========================================
// UPDATE TABLE
// PATCH /api/crm/tables/:tableId
// ========================================

const updateCafeTable = async (req, res) => {
  try {
    const { tableId } = req.params;
    const { status, seats, tableNumber } = req.body;

    if (!mongoose.Types.ObjectId.isValid(tableId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid table ID.",
      });
    }

    // Find only the fields needed for authorization.
    const existingTable = await CafeTable.findById(tableId)
      .select("_id cafeId")
      .lean();

    if (!existingTable) {
      return res.status(404).json({
        success: false,
        message: "Cafe table not found.",
      });
    }

    if (!isAssignedCafe(req, existingTable.cafeId)) {
      return res.status(403).json({
        success: false,
        message: "You are not assigned to this cafe.",
      });
    }

    const updates = {};

    if (status !== undefined) {
      if (!ALLOWED_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid table status.",
        });
      }

      updates.status = status;
    }

    if (seats !== undefined) {
      const seatCount = Number(seats);

      if (
        !Number.isInteger(seatCount) ||
        seatCount < 1 ||
        seatCount > 20
      ) {
        return res.status(400).json({
          success: false,
          message: "Seating capacity must be between 1 and 20.",
        });
      }

      updates.seats = seatCount;
    }

    if (tableNumber !== undefined) {
      const formattedNumber = String(tableNumber).trim();

      if (!formattedNumber || formattedNumber.length > 10) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid table number.",
        });
      }

      updates.tableNumber = formattedNumber;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one valid field is required for update.",
      });
    }

    // Atomic update. Unique index protects table numbers.
    const updatedTable = await CafeTable.findOneAndUpdate(
      {
        _id: tableId,
        cafeId: existingTable.cafeId,
      },
      {
        $set: updates,
      },
      {
        new: true,
        runValidators: true,
      }
    ).lean();

    if (!updatedTable) {
      return res.status(404).json({
        success: false,
        message: "Cafe table not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Cafe table updated successfully.",
      data: updatedTable,
    });
  } catch (error) {
    console.error("Update Cafe Table Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This table number already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to update cafe table.",
    });
  }
};

// ========================================
// DELETE TABLE
// DELETE /api/crm/tables/:tableId
// ========================================

const deleteCafeTable = async (req, res) => {
  try {
    const { tableId } = req.params;

    // Validate table ID.
    if (!mongoose.Types.ObjectId.isValid(tableId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid table ID.",
      });
    }

    const assignedCafeIds = req.assignedCafeIds || [];

    if (assignedCafeIds.length === 0) {
      return res.status(403).json({
        success: false,
        message: "You are not assigned to any cafe.",
      });
    }

    // Find table only within assigned cafes.
    const table = await CafeTable.findOne({
      _id: tableId,
      cafeId: { $in: assignedCafeIds },
    })
      .select("_id cafeId tableNumber")
      .lean();

    if (!table) {
      return res.status(404).json({
        success: false,
        message: "Table not found.",
      });
    }

    // Prevent deleting a table referenced by an order.
    const existingOrder = await Order.exists({
      tableId: table._id,
      cafeId: table.cafeId,
    });

    if (existingOrder) {
      return res.status(409).json({
        success: false,
        message:
          "This table cannot be deleted because it is associated with existing orders.",
      });
    }

    // Delete only the verified table.
    const result = await CafeTable.deleteOne({
      _id: table._id,
      cafeId: table.cafeId,
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Table not found or already deleted.",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Table ${table.tableNumber} deleted successfully.`,
    });
  } catch (error) {
    console.error("Delete Cafe Table Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete cafe table.",
    });
  }
};

// ========================================
// EXPORT CONTROLLERS
// ========================================

module.exports = {
  getCafeTables,
  createCafeTable,
  updateCafeTable,
  deleteCafeTable,
};
