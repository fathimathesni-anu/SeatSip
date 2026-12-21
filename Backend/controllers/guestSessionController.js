
const crypto = require("crypto");

const GuestSession = require("../models/shared/GuestSession");
const CafeTable = require("../models/shared/CafeTable");
const Cafe = require("../models/shared/Cafe");

// Create a guest session after QR verification
const createGuestSession = async (req, res) => {
  try {
    const { qrToken } = req.body;

    // 1. Validate QR token
    if (!qrToken || !/^[a-fA-F0-9]{64}$/.test(qrToken)) {
      return res.status(400).json({
        success: false,
        message: "A valid QR token is required.",
      });
    }

    // 2. Find the table associated with this QR token
    const table = await CafeTable.findOne({
      qrToken,
      status: "Available",
    });

    if (!table) {
      return res.status(404).json({
        success: false,
        message: "Invalid QR code or unavailable table.",
      });
    }

    // 3. Verify that the cafe is active
    const cafe = await Cafe.findOne({
      _id: table.cafeId,
      status: "Active",
    }).select("cafeName address");

    if (!cafe) {
      return res.status(404).json({
        success: false,
        message: "Cafe is unavailable.",
      });
    }

    // 4. Generate a secure random session token
    const guestSessionToken = crypto
      .randomBytes(32)
      .toString("hex");

    // 5. Store only the SHA-256 hash in MongoDB
    const sessionTokenHash = crypto
      .createHash("sha256")
      .update(guestSessionToken)
      .digest("hex");

    // 6. Guest session expires after 30 minutes of inactivity
    const now = new Date();

    const expiresAt = new Date(
      now.getTime() + 30 * 60 * 1000
    );

    // 7. Create guest session
    const guestSession = await GuestSession.create({
      sessionTokenHash,
      cafeId: table.cafeId,
      tableId: table._id,
      lastActivityAt: now,
      expiresAt,
      status: "Active",
    });

    return res.status(201).json({
      success: true,
      message: "Guest session created successfully.",
      guestSessionToken,
      guestSession: {
        guestSessionId: guestSession._id,
        cafeId: cafe._id,
        cafeName: cafe.cafeName,
        tableId: table._id,
        tableNumber: table.tableNumber,
        expiresAt: guestSession.expiresAt,
      },
    });
  } catch (error) {
    console.error("Create Guest Session Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create guest session.",
    });
  }
};

module.exports = {
  createGuestSession,
};
