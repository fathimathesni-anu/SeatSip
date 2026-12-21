
const express = require("express");
const cors = require("cors");
require("dotenv").config();

// Register all Plater database models
require("./models");

// MongoDB connection
const connectDB = require("./config/db");

const app = express();

// ========================================
// IMPORT ROUTES
// ========================================

const customerRoutes = require("./routes/customer/customerRoutes");
const adminRoutes = require("./routes/admin/adminAuthRoutes");

const menuRoutes = require("./routes/menuRoutes");
const qrRoutes = require("./routes/qrRoutes");
const orderRoutes = require("./routes/orderRoutes");

const cafeRoutes = require("./routes/admin/cafeRoutes");
const crmRoutes = require("./routes/admin/crmUserRoutes");
const customerApprovalRoutes = require("./routes/admin/customerApprovalRoutes");
const loyaltyRuleRoutes = require("./routes/admin/loyaltyRuleRoutes");
const loyaltyWalletRoutes = require("./routes/admin/loyaltyWalletRoutes");
const platformSettingRoutes = require("./routes/admin/platformSettingRoutes");
const loyaltyTransactionRoutes = require("./routes/admin/loyaltyTransactionRoutes");
const activityLogRoutes = require("./routes/admin/activityLogRoutes");
const reportRoutes = require("./routes/admin/reportRoutes");
const notificationRoutes = require("./routes/admin/notificationRoutes");
const adminOrderRoutes = require("./routes/admin/adminOrderRoutes");
const adminDashboardRoutes = require("./routes/admin/adminDashboardRoutes");
const customerLoyaltyRoutes = require("./routes/customer/customerLoyaltyRoutes");
const crmAuthRoutes = require("./routes/crm/crmAuthRoutes");
const crmOrderRoutes = require("./routes/crm/crmOrderRoutes");
const crmMenuRoutes = require("./routes/crm/crmMenuRoutes");
const crmCategoryRoutes = require("./routes/crm/crmCategoryRoutes");
const crmMealScheduleRoutes = require("./routes/crm/mealScheduleRoutes");
const crmTableRoutes = require("./routes/crm/crmTableRoutes");
const crmCustomerRoutes = require("./routes/crm/crmCustomerRoutes");
const crmReportRoutes = require("./routes/crm/crmReportRoutes");
const crmProfileRoutes = require("./routes/crm/crmProfileRoutes");
const crmDashboardRoutes = require("./routes/crm/crmDashboardRoutes");
const crmLoyaltyRoutes = require("./routes/crm/crmLoyaltyRoutes");
// Admin Tables & QR Codes
const adminTableRoutes = require("./routes/admin/adminTableRoutes");

// Maintenance Mode Middleware
const maintenanceModeMiddleware = require("./middleware/maintenanceModeMiddleware");

// ========================================
// MIDDLEWARE
// ========================================

app.use(cors());
app.use(express.json());

// ========================================
// HEALTH CHECK
// ========================================

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Plater Backend API is running",
  });
});

// ========================================
// CUSTOMER APIs
// ========================================

app.use("/api/customers", customerRoutes);

// Customer ordering APIs
// These APIs are blocked when Maintenance Mode is enabled.

app.use("/api/orders", maintenanceModeMiddleware, orderRoutes);
app.use("/api/menu", maintenanceModeMiddleware, menuRoutes);
app.use("/api/qr", maintenanceModeMiddleware, qrRoutes);

// ========================================
// ADMIN APIs
// Admin access remains available during Maintenance Mode.
// ========================================

app.use("/api/admin/auth", adminRoutes);

app.use("/api/admin/cafes", cafeRoutes);
app.use("/api/admin/tables", adminTableRoutes);

app.use("/api/admin/crm-users", crmRoutes);
app.use("/api/admin/customer-approvals", customerApprovalRoutes);
app.use("/api/admin/loyalty-rules", loyaltyRuleRoutes);
app.use("/api/admin/loyalty-adjustments", loyaltyWalletRoutes);
app.use("/api/admin/settings", platformSettingRoutes);
app.use("/api/admin/loyalty-transactions", loyaltyTransactionRoutes);
app.use("/api/admin/activity-logs", activityLogRoutes);
app.use("/api/admin/reports", reportRoutes);
app.use("/api/admin/notifications", notificationRoutes);
app.use("/api/admin/orders", adminOrderRoutes);
app.use("/api/admin/dashboard", adminDashboardRoutes);
app.use("/api/loyalty", customerLoyaltyRoutes);
app.use("/api/crm/auth", crmAuthRoutes);
app.use("/api/crm/orders", crmOrderRoutes);
app.use("/api/crm/menu", crmMenuRoutes);
app.use("/api/crm/categories", crmCategoryRoutes);
app.use("/api/crm/meal-schedules", crmMealScheduleRoutes);
app.use("/api/crm/tables", crmTableRoutes);
app.use("/api/crm/customers", crmCustomerRoutes);
app.use("/api/crm/reports", crmReportRoutes);
app.use("/api/crm/profile", crmProfileRoutes);
app.use("/api/crm/dashboard", crmDashboardRoutes);
app.use("/api/crm/loyalty", crmLoyaltyRoutes);
// ========================================
// CONNECT DATABASE AND START SERVER
// ========================================

const startServer = async () => {
  try {
    await connectDB();

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();

