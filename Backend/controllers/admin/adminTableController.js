
const crypto = require("crypto");
const mongoose = require("mongoose");

const Cafe = require("../../models/shared/Cafe");
const CafeTable = require("../../models/shared/CafeTable");

const FRONTEND_URL = (
  process.env.FRONTEND_URL || "http://localhost:5173"
).replace(/\/$/, "");

const buildQRUrl = (qrToken) =>
  `${FRONTEND_URL}/customer/qr-landing?qr=${encodeURIComponent(qrToken)}`;

// ========================================
// 1. GET TABLES FOR A SELECTED CAFE
// ========================================

const getCafeTables = async (req, res) => {
  try {
    const { cafeId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(cafeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid cafe ID.",
      });
    }

    const cafe = await Cafe.findById(cafeId)
      .select("_id cafeName status")
      .lean();

    if (!cafe) {
      return res.status(404).json({
        success: false,
        message: "Cafe not found.",
      });
    }

    const tables = await CafeTable.find({ cafeId: cafe._id })
      .select("_id cafeId tableNumber qrToken status")
      .sort({ tableNumber: 1, _id: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      cafe: {
        cafeId: cafe._id,
        cafeName: cafe.cafeName,
        status: cafe.status,
      },
      count: tables.length,
      tables: tables.map((table) => ({
        _id: table._id,
        cafeId: table.cafeId,
        tableNumber: table.tableNumber,
        qrToken: table.qrToken,
        qrUrl: buildQRUrl(table.qrToken),
        status: table.status,
      })),
    });
  } catch (error) {
    console.error("Get Cafe Tables Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve cafe tables.",
    });
  }
};

// ========================================
// 2. CREATE TABLE AND GENERATE QR TOKEN
// ========================================

const createCafeTable = async (req, res) => {
  try {
    const { cafeId, tableNumber } = req.body;

    if (!cafeId || !tableNumber) {
      return res.status(400).json({
        success: false,
        message: "Cafe ID and table number are required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(cafeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid cafe ID.",
      });
    }

    if (
      typeof tableNumber !== "string" &&
      typeof tableNumber !== "number"
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid table number is required.",
      });
    }

    const cleanTableNumber = String(tableNumber).trim();

    if (!cleanTableNumber) {
      return res.status(400).json({
        success: false,
        message: "Valid table number is required.",
      });
    }

    const cafe = await Cafe.findOne({
      _id: cafeId,
      status: "Active",
    })
      .select("_id cafeName")
      .lean();

    if (!cafe) {
      return res.status(404).json({
        success: false,
        message: "Active cafe not found.",
      });
    }

    // Generate a cryptographically secure QR token.
    const qrToken = crypto.randomBytes(32).toString("hex");

    // Unique indexes prevent duplicate table numbers and QR tokens.
    const table = await CafeTable.create({
      cafeId: cafe._id,
      tableNumber: cleanTableNumber,
      qrToken,
      status: "Available",
    });

    return res.status(201).json({
      success: true,
      message: "Table created and QR code generated successfully.",
      table: {
        _id: table._id,
        cafeId: table.cafeId,
        cafeName: cafe.cafeName,
        tableNumber: table.tableNumber,
        qrToken: table.qrToken,
        qrUrl: buildQRUrl(table.qrToken),
        status: table.status,
      },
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
      message: "Failed to create cafe table.",
    });
  }
};

module.exports = {
  getCafeTables,
  createCafeTable,
};
