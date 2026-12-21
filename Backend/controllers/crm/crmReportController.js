
const mongoose = require("mongoose");
const Order = require("../../models/shared/Order");

const TIME_ZONE = "Asia/Kolkata";
const IST_OFFSET = 330;

// ========================================
// DATE HELPERS
// ========================================

const getIndiaDateParts = (date) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const result = {};

  parts.forEach((part) => {
    if (part.type !== "literal") {
      result[part.type] = Number(part.value);
    }
  });

  return result;
};

const indiaMidnight = (year, month, day) => {
  return new Date(
    Date.UTC(year, month - 1, day) -
      IST_OFFSET * 60 * 1000
  );
};

const addDays = (date, days) => {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
};

const getBucketStart = (date, period) => {
  const { year, month, day } =
    getIndiaDateParts(date);

  if (period === "Monthly") {
    return `${year}-${String(month).padStart(2, "0")}`;
  }

  if (period === "Weekly") {
    const indiaDate = new Date(
      date.getTime() + IST_OFFSET * 60 * 1000
    );

    const weekday = indiaDate.getUTCDay();
    const daysFromMonday = (weekday + 6) % 7;

    const monday = addDays(
      indiaMidnight(year, month, day),
      -daysFromMonday
    );

    const parts = getIndiaDateParts(monday);

    return `${parts.year}-${String(parts.month).padStart(
      2,
      "0"
    )}-${String(parts.day).padStart(2, "0")}`;
  }

  return `${year}-${String(month).padStart(
    2,
    "0"
  )}-${String(day).padStart(2, "0")}`;
};

const formatBucketLabel = (key, period) => {
  if (period === "Monthly") {
    const [year, month] = key.split("-");

    return new Date(
      Date.UTC(Number(year), Number(month) - 1, 1)
    ).toLocaleDateString("en-IN", {
      month: "short",
      timeZone: "UTC",
    });
  }

  const date = new Date(`${key}T00:00:00Z`);

  if (period === "Weekly") {
    return `Week of ${date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    })}`;
  }

  return date.toLocaleDateString("en-IN", {
    weekday: "short",
    timeZone: "UTC",
  });
};

// ========================================
// REPORT PERIOD SETTINGS
// ========================================

const getPeriodSettings = (period, today) => {
  const { year, month, day } =
    getIndiaDateParts(today);

  const todayStart = indiaMidnight(
    year,
    month,
    day
  );

  // DAILY: Last 7 days including today.
  if (period === "Daily") {
    return {
      currentStart: addDays(todayStart, -6),
      currentEnd: addDays(todayStart, 1),
      previousStart: addDays(todayStart, -13),
      previousEnd: addDays(todayStart, -6),
    };
  }

  // WEEKLY: Current week and previous 3 weeks.
  if (period === "Weekly") {
    const weekday = new Date(
      todayStart.getTime() +
        IST_OFFSET * 60 * 1000
    ).getUTCDay();

    const daysFromMonday = (weekday + 6) % 7;

    const currentWeekStart = addDays(
      todayStart,
      -daysFromMonday
    );

    const currentStart = addDays(
      currentWeekStart,
      -21
    );

    return {
      currentStart,
      currentEnd: addDays(currentWeekStart, 7),
      previousStart: addDays(currentStart, -28),
      previousEnd: currentStart,
    };
  }

  // MONTHLY: Current month and previous 5 months.
  const currentStart = new Date(
    Date.UTC(year, month - 6, 1) -
      IST_OFFSET * 60 * 1000
  );

  return {
    currentStart,
    currentEnd: indiaMidnight(year, month + 1, 1),
    previousStart: new Date(
      Date.UTC(year, month - 12, 1) -
        IST_OFFSET * 60 * 1000
    ),
    previousEnd: currentStart,
  };
};

// ========================================
// CHART BUCKET GENERATION
// ========================================

const getChartBuckets = (period, currentStart) => {
  const buckets = [];

  if (period === "Daily") {
    for (let i = 0; i < 7; i++) {
      buckets.push(addDays(currentStart, i));
    }
  } else if (period === "Weekly") {
    for (let i = 0; i < 4; i++) {
      buckets.push(addDays(currentStart, i * 7));
    }
  } else {
    const { year, month } =
      getIndiaDateParts(currentStart);

    for (let i = 0; i < 6; i++) {
      buckets.push(
        new Date(
          Date.UTC(year, month - 1 + i, 1) -
            IST_OFFSET * 60 * 1000
        )
      );
    }
  }

  return buckets;
};

// ========================================
// CRM SALES REPORT
// ========================================

const getCRMReports = async (req, res) => {
  try {
    const period = [
      "Daily",
      "Weekly",
      "Monthly",
    ].includes(req.query.period)
      ? req.query.period
      : "Daily";

    // ========================================
    // ASSIGNED CAFE VALIDATION
    // ========================================

    const rawAssignedCafeIds =
      req.assignedCafeIds || [];

    if (
      !Array.isArray(rawAssignedCafeIds) ||
      rawAssignedCafeIds.length === 0
    ) {
      return res.status(403).json({
        success: false,
        message: "No assigned cafes found.",
      });
    }

    const assignedCafeIds = rawAssignedCafeIds
      .map((entry) => {
        const rawId =
          entry?._id ??
          entry?.cafeId?._id ??
          entry?.cafeId ??
          (typeof entry?.id === "string"
            ? entry.id
            : entry);

        if (!mongoose.Types.ObjectId.isValid(rawId)) {
          return null;
        }

        return new mongoose.Types.ObjectId(rawId);
      })
      .filter(Boolean);

    if (assignedCafeIds.length === 0) {
      return res.status(403).json({
        success: false,
        message: "No valid assigned cafes found.",
      });
    }

    // ========================================
    // OPTIONAL CAFE FILTER
    // ========================================

    let selectedCafeIds = assignedCafeIds;

    const { cafeId } = req.query;

    if (cafeId) {
      if (!mongoose.Types.ObjectId.isValid(cafeId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid cafe ID.",
        });
      }

      const isAssigned = assignedCafeIds.some(
        (id) => id.toString() === cafeId
      );

      if (!isAssigned) {
        return res.status(403).json({
          success: false,
          message: "You are not assigned to this cafe.",
        });
      }

      selectedCafeIds = [
        new mongoose.Types.ObjectId(cafeId),
      ];
    }

    // ========================================
    // DATE SETTINGS
    // ========================================

    const settings = getPeriodSettings(
      period,
      new Date()
    );

    // ========================================
    // MONGODB AGGREGATION
    // ========================================

    const bucketFormat =
      period === "Monthly"
        ? "%Y-%m"
        : "%Y-%m-%d";

    const bucketDateExpression =
      period === "Weekly"
        ? {
            $dateTrunc: {
              date: "$createdAt",
              unit: "week",
              startOfWeek: "monday",
              timezone: TIME_ZONE,
            },
          }
        : "$createdAt";

    const validSaleExpression = {
      $and: [
        {
          $ne: ["$orderStatus", "Cancelled"],
        },
        {
          $not: [
            {
              $in: [
                "$paymentStatus",
                ["Failed", "Refunded"],
              ],
            },
          ],
        },
      ],
    };

    const aggregation = await Order.aggregate([
      // Only selected assigned cafes.
      {
        $match: {
          cafeId: {
            $in: selectedCafeIds,
          },
          createdAt: {
            $gte: settings.previousStart,
            $lt: settings.currentEnd,
          },
        },
      },

      // Required report fields.
      {
        $project: {
          createdAt: 1,
          totalAmount: 1,
          paymentStatus: 1,
          orderStatus: 1,
        },
      },

      // Separate current and previous periods.
      {
        $addFields: {
          segment: {
            $cond: [
              {
                $gte: [
                  "$createdAt",
                  settings.currentStart,
                ],
              },
              "current",
              "previous",
            ],
          },

          bucketDate: bucketDateExpression,
        },
      },

      // Generate IST bucket keys.
      {
        $addFields: {
          bucket: {
            $dateToString: {
              date: "$bucketDate",
              format: bucketFormat,
              timezone: TIME_ZONE,
            },
          },
        },
      },

      // Calculate report totals.
      {
        $group: {
          _id: {
            segment: "$segment",
            bucket: "$bucket",
          },

          totalOrders: {
            $sum: 1,
          },

          completedOrders: {
            $sum: {
              $cond: [
                {
                  $eq: [
                    "$orderStatus",
                    "Completed",
                  ],
                },
                1,
                0,
              ],
            },
          },

          cancelledOrders: {
            $sum: {
              $cond: [
                {
                  $eq: [
                    "$orderStatus",
                    "Cancelled",
                  ],
                },
                1,
                0,
              ],
            },
          },

          totalSales: {
            $sum: {
              $cond: [
                validSaleExpression,
                {
                  $ifNull: [
                    "$totalAmount",
                    0,
                  ],
                },
                0,
              ],
            },
          },

          paidSales: {
            $sum: {
              $cond: [
                {
                  $and: [
                    validSaleExpression,
                    {
                      $eq: [
                        "$paymentStatus",
                        "Paid",
                      ],
                    },
                  ],
                },
                {
                  $ifNull: [
                    "$totalAmount",
                    0,
                  ],
                },
                0,
              ],
            },
          },
        },
      },
    ]).allowDiskUse(true);

    // ========================================
    // PROCESS AGGREGATED RESULTS
    // ========================================

    let totalSales = 0;
    let paidSales = 0;
    let previousSales = 0;

    let totalOrders = 0;
    let completedOrders = 0;
    let cancelledOrders = 0;

    const currentBuckets = new Map();

    aggregation.forEach((item) => {
      if (item._id.segment === "current") {
        totalSales += item.totalSales;
        paidSales += item.paidSales;

        totalOrders += item.totalOrders;
        completedOrders += item.completedOrders;
        cancelledOrders += item.cancelledOrders;

        currentBuckets.set(
          item._id.bucket,
          {
            sales: item.totalSales,
            orders: item.totalOrders,
          }
        );
      } else {
        previousSales += item.totalSales;
      }
    });

    // ========================================
    // GROWTH CALCULATION
    // ========================================

    const growth =
      previousSales === 0
        ? totalSales > 0
          ? 100
          : 0
        : Number(
            (
              ((totalSales - previousSales) /
                previousSales) *
              100
            ).toFixed(1)
          );

    // ========================================
    // CHART DATA
    // ========================================

    const buckets = getChartBuckets(
      period,
      settings.currentStart
    );

    const chart = buckets.map((bucketDate) => {
      const key = getBucketStart(
        bucketDate,
        period
      );

      const bucketData = currentBuckets.get(key);

      return {
        label: formatBucketLabel(key, period),
        sales: bucketData?.sales || 0,
        orders: bucketData?.orders || 0,
      };
    });

    // ========================================
    // SUCCESS RESPONSE
    // ========================================

    return res.status(200).json({
      success: true,
      period,

      summary: {
        totalSales,
        paidSales,
        totalOrders,
        completedOrders,
        cancelledOrders,
        growth,
      },

      chart,
    });
  } catch (error) {
    console.error("CRM Reports Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to generate CRM sales reports.",
    });
  }
};

// ========================================
// EXPORT
// ========================================

module.exports = {
  getCRMReports,
};
