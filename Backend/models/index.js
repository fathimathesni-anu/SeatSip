
const Customer = require("./customer/Customer");
const OTPVerification = require("./customer/OTPVerification");

// Shared models
const Cafe = require("./shared/Cafe");
const CafeTable = require("./shared/CafeTable");
const Category = require("./shared/Category");
const Product = require("./shared/Product");
const MealSchedule = require("./shared/MealSchedule");
const GuestSession = require("./shared/GuestSession");
const GuestCart = require("./shared/GuestCart");
const Cart = require("./shared/Cart");
const Order = require("./shared/Order");
const OrderStatusHistory = require("./shared/OrderStatusHistory");

// Admin models
const Admin = require("./admin/Admin");
const CustomerApproval = require("./admin/CustomerApproval");
const LoyaltyRule = require("./admin/LoyaltyRule");
const LoyaltyWallet = require("./admin/LoyaltyWallet");
const LoyaltyTransaction = require("./admin/LoyaltyTransaction");
const PlatformSetting = require("./admin/PlatformSetting");
const Notification = require("./admin/Notification");
const ActivityLog = require("./admin/ActivityLog");

// CRM models
const CRMUser = require("./crm/CRMUser");
const CRMUserCafe = require("./crm/CRMUserCafe");

module.exports = {
  // Customer models
  Customer,
  OTPVerification,

  // Shared models
  Cafe,
  CafeTable,
  Category,
  Product,
  MealSchedule,
  GuestSession,
  GuestCart,
  Cart,
  Order,
  OrderStatusHistory,

  // Admin models
  Admin,
  CustomerApproval,
  LoyaltyRule,
  LoyaltyWallet,
  LoyaltyTransaction,
  PlatformSetting,
  Notification,
  ActivityLog,

  // CRM models
  CRMUser,
  CRMUserCafe,
};

