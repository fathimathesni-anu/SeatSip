
const LoyaltyWallet = require("../../models/admin/LoyaltyWallet");
const LoyaltyTransaction = require("../../models/admin/LoyaltyTransaction");

// ========================================
// 1. GET CUSTOMER LOYALTY WALLET
// ========================================

const getCustomerWallet = async (req, res) => {
  try {
    const customerId = req.customer._id;

    let wallet = await LoyaltyWallet.findOne({ customerId });

    // Create a wallet automatically for a new eligible customer
    if (!wallet) {
      try {
        wallet = await LoyaltyWallet.create({
          customerId,
          availablePoints: 0,
          totalEarned: 0,
          totalRedeemed: 0,
        });
      } catch (error) {
        // Handle simultaneous requests creating the same wallet
        if (error.code === 11000) {
          wallet = await LoyaltyWallet.findOne({ customerId });
        } else {
          throw error;
        }
      }
    }

    if (!wallet) {
      return res.status(500).json({
        success: false,
        message: "Unable to retrieve customer wallet.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Loyalty wallet retrieved successfully.",
      data: {
        walletId: wallet._id,
        customerId: wallet.customerId,
        availablePoints: wallet.availablePoints,
        totalEarned: wallet.totalEarned,
        totalRedeemed: wallet.totalRedeemed,
        updatedAt: wallet.updatedAt,
      },
    });
  } catch (error) {
    console.error("Get Customer Wallet Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve loyalty wallet.",
    });
  }
};

// ========================================
// 2. GET CUSTOMER LOYALTY TRANSACTIONS
// ========================================

const getCustomerTransactions = async (req, res) => {
  try {
    const customerId = req.customer._id;

    const page = Math.max(
      1,
      parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      50,
      Math.max(1, parseInt(req.query.limit, 10) || 20)
    );

    const wallet = await LoyaltyWallet.findOne({
      customerId,
    }).select("_id");

    if (!wallet) {
      return res.status(200).json({
        success: true,
        count: 0,
        page,
        limit,
        totalPages: 0,
        data: [],
      });
    }

    const filter = {
      walletId: wallet._id,
    };

    const [transactions, total] = await Promise.all([
      LoyaltyTransaction.find(filter)
        .populate("cafeId", "cafeName")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      LoyaltyTransaction.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      count: transactions.length,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      data: transactions,
    });
  } catch (error) {
    console.error("Get Customer Transactions Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve loyalty transactions.",
    });
  }
};

module.exports = {
  getCustomerWallet,
  getCustomerTransactions,
};
