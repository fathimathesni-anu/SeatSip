
const crypto = require("crypto");
const mongoose = require("mongoose");

const Cafe = require("../models/shared/Cafe");
const CafeTable = require("../models/shared/CafeTable");

// ========================================
// 1. GENERATE QR TOKEN FOR A CAFE TABLE
// ========================================

const generateTableQR = async (req, res) => {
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

    const cleanTableNumber = String(tableNumber).trim();

    if (!cleanTableNumber) {
      return res.status(400).json({
        success: false,
        message: "Valid table number is required.",
      });
    }

    let table = await CafeTable.findOne({
      cafeId,
      tableNumber: cleanTableNumber,
    });

    if (table && table.qrToken) {
      return res.status(200).json({
        success: true,
        message: "QR token already exists for this table.",
        qr: {
          cafeId: cafe._id,
          cafeName: cafe.cafeName,
          tableId: table._id,
          tableNumber: table.tableNumber,
          qrToken: table.qrToken,
          qrUrl: `${process.env.FRONTEND_URL || "http://localhost:5173"}/?qr=${table.qrToken}`,
        },
      });
    }

    const qrToken = crypto.randomBytes(32).toString("hex");

    if (table) {
      table.qrToken = qrToken;
      await table.save();
    } else {
      table = await CafeTable.create({
        cafeId,
        tableNumber: cleanTableNumber,
        qrToken,
        status: "Available",
      });
    }

    return res.status(201).json({
      success: true,
      message: "QR token generated successfully.",
      qr: {
        cafeId: cafe._id,
        cafeName: cafe.cafeName,
        tableId: table._id,
        tableNumber: table.tableNumber,
        qrToken: table.qrToken,
        qrUrl: `${process.env.FRONTEND_URL || "http://localhost:5173"}/?qr=${table.qrToken}`,
      },
    });
  } catch (error) {
    console.error("Generate Table QR Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A duplicate table or QR token already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Server error while generating QR token.",
    });
  }
};

// ========================================
// 2. VERIFY QR TOKEN
// ========================================

const verifyTableQR = async (req, res) => {
  try {
    const { token } = req.params;

    if (!token || !/^[a-f0-9]{64}$/i.test(token)) {
      return res.status(400).json({
        success: false,
        message: "Invalid QR token.",
      });
    }

    const table = await CafeTable.findOne({
      qrToken: token,
      status: "Available",
    });

    if (!table) {
      return res.status(404).json({
        success: false,
        message: "QR code is invalid or table is unavailable.",
      });
    }

    const cafe = await Cafe.findOne({
      _id: table.cafeId,
      status: "Active",
    });

    if (!cafe) {
      return res.status(404).json({
        success: false,
        message: "Cafe is unavailable.",
      });
    }

    // Prepare customer-facing hero banner information.
    const hero = {
      enabled: cafe.hero?.enabled === true,
      imageUrl: cafe.hero?.imageUrl || "",
      heading: cafe.hero?.heading || "",
      subtitle: cafe.hero?.subtitle || "",
      buttonText: cafe.hero?.buttonText || "Explore Menu",
    };

    return res.status(200).json({
      success: true,
      message: "QR code verified successfully.",

      cafe: {
        cafeId: cafe._id,
        cafeName: cafe.cafeName,
        address: cafe.address,
        imageUrl: cafe.imageUrl || "",
        hero,
      },

      table: {
        tableId: table._id,
        tableNumber: table.tableNumber,
      },
    });
  } catch (error) {
    console.error("Verify Table QR Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while verifying QR code.",
    });
  }
};

module.exports = {
  generateTableQR,
  verifyTableQR,
};
