
const mongoose = require("mongoose");

const LoyaltyTransaction = require("../../models/admin/LoyaltyTransaction");
const LoyaltyWallet = require("../../models/admin/LoyaltyWallet");
const Customer = require("../../models/customer/Customer");

// ========================================
// CONSTANTS
// ========================================

const ALLOWED_TRANSACTION_TYPES = [
  "Earn",
  "Redeem",
  "ManualAdjustment",
];

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

// ========================================
// HELPER FUNCTIONS
// ========================================

const isValidId = (id) => {
  return (
    typeof id === "string" &&
    /^[0-9a-fA-F]{24}$/.test(id) &&
    mongoose.Types.ObjectId.isValid(id)
  );
};

// Strict positive integer validation.
// Missing values are handled separately.
const parsePositiveInteger = (value) => {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return null;
  }

  const parsed = Number(value);

  if (
    !Number.isSafeInteger(parsed) ||
    parsed <= 0
  ) {
    return null;
  }

  return parsed;
};

// Escape special regex characters in user input.
const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// Validate date input and return a Date.
const parseDate = (value, isEndDate = false) => {
  if (!value || typeof value !== "string") {
    return null;
  }

  // Handle YYYY-MM-DD as a complete UTC calendar day.
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(`${value}T00:00:00.000Z`);

    // Reject impossible calendar dates.
    if (date.toISOString().slice(0, 10) !== value) {
      return null;
    }

    if (isEndDate) {
      date.setUTCHours(23, 59, 59, 999);
    }

    return date;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
};

// ========================================
// CUSTOMER SEARCH
// ========================================

const findMatchingWalletIds = async (searchTerm) => {
  const regex = new RegExp(escapeRegex(searchTerm), "i");

  const customers = await Customer.find({
    $or: [
      { name: regex },
      { phone: regex },
    ],
  })
    .select("_id")
    .limit(500)
    .lean();

  if (customers.length === 0) {
    return [];
  }

  const customerIds = customers.map(
    (customer) => customer._id
  );

  const wallets = await LoyaltyWallet.find({
    customerId: { $in: customerIds },
  })
    .select("_id")
    .lean();

  return wallets.map((wallet) => wallet._id);
};

// ========================================
// GET ALL LOYALTY TRANSACTIONS
// ========================================

const getAllLoyaltyTransactions = async (req, res) => {
  try {
    const {
      page: pageQuery,
      limit: limitQuery,
      transactionType,
      search,
      cafeId,
      startDate,
      endDate,
    } = req.query;

    // ========================================
    // PAGINATION VALIDATION
    // ========================================

    const parsedPage = parsePositiveInteger(pageQuery);
    const parsedLimit = parsePositiveInteger(limitQuery);

    if (
      pageQuery !== undefined &&
      parsedPage === null
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters.",
      });
    }

    if (
      limitQuery !== undefined &&
      parsedLimit === null
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters.",
      });
    }

    const page = parsedPage ?? 1;

    const limit = Math.min(
      parsedLimit ?? DEFAULT_LIMIT,
      MAX_LIMIT
    );

    const skip = (page - 1) * limit;

    if (!Number.isSafeInteger(skip)) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters.",
      });
    }

    // ========================================
    // BUILD FILTER
    // ========================================

    const filter = {};

    // Transaction type filter
    if (transactionType) {
      if (
        !ALLOWED_TRANSACTION_TYPES.includes(transactionType)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid transaction type.",
        });
      }

      filter.transactionType = transactionType;
    }

    // Cafe filter
    if (cafeId) {
      if (!isValidId(cafeId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid cafe ID.",
        });
      }

      filter.cafeId = new mongoose.Types.ObjectId(cafeId);
    }

    // ========================================
    // DATE FILTER
    // ========================================

    if (startDate || endDate) {
      const dateFilter = {};

      if (startDate) {
        const start = parseDate(startDate);

        if (!start) {
          return res.status(400).json({
            success: false,
            message: "Invalid start date.",
          });
        }

        dateFilter.$gte = start;
      }

      if (endDate) {
        const end = parseDate(endDate, true);

        if (!end) {
          return res.status(400).json({
            success: false,
            message: "Invalid end date.",
          });
        }

        dateFilter.$lte = end;
      }

      if (
        dateFilter.$gte &&
        dateFilter.$lte &&
        dateFilter.$gte > dateFilter.$lte
      ) {
        return res.status(400).json({
          success: false,
          message: "Start date cannot be after end date.",
        });
      }

      filter.createdAt = dateFilter;
    }

    // ========================================
    // CUSTOMER SEARCH
    // ========================================

    if (typeof search === "string" && search.trim()) {
      const searchTerm = search.trim().slice(0, 100);

      const walletIds = await findMatchingWalletIds(searchTerm);

      // No matching customers means no matching transactions.
      if (walletIds.length === 0) {
        return res.status(200).json({
          success: true,
          count: 0,
          pagination: {
            total: 0,
            page,
            limit,
            totalPages: 0,
          },
          data: [],
        });
      }

      filter.walletId = {
        $in: walletIds,
      };
    }

    // ========================================
    // FETCH TRANSACTIONS AND COUNT
    // ========================================

    const [transactions, totalTransactions] =
      await Promise.all([
        LoyaltyTransaction.find(filter)
          .select(
            "_id walletId orderId cafeId adminId transactionType points description createdAt"
          )
          .populate({
            path: "walletId",
            select: "customerId",
            populate: {
              path: "customerId",
              select: "name phone",
            },
          })
          .populate({
            path: "cafeId",
            select: "cafeName",
          })
          .populate({
            path: "adminId",
            select: "name email",
          })
          .sort({
            createdAt: -1,
            _id: -1,
          })
          .skip(skip)
          .limit(limit)
          .lean(),

        LoyaltyTransaction.countDocuments(filter),
      ]);

    // ========================================
    // SUCCESS RESPONSE
    // ========================================

    return res.status(200).json({
      success: true,
      count: totalTransactions,
      pagination: {
        total: totalTransactions,
        page,
        limit,
        totalPages: Math.ceil(
          totalTransactions / limit
        ),
      },
      data: transactions,
    });

  } catch (error) {
    console.error(
      "Get Loyalty Transactions Error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch loyalty transactions.",
    });
  }
};

// ========================================
// EXPORTS
// ========================================

module.exports = {
  getAllLoyaltyTransactions,
};
