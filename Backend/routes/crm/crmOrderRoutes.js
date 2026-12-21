
const express = require("express");
const router = express.Router();

const crmAuthMiddleware = require("../../middleware/crmAuthMiddleware");

const {
  getCRMOrders,
  getCRMOrderById,
  updateCRMOrderStatus,
} = require("../../controllers/crm/crmOrderController");

router.use(crmAuthMiddleware("Orders"));

router.get("/", getCRMOrders);
router.get("/:orderId", getCRMOrderById);
router.patch("/:orderId/status", updateCRMOrderStatus);

module.exports = router;
