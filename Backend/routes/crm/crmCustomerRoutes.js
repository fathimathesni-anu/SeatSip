
const express = require("express");
const router = express.Router();

const crmAuthMiddleware = require("../../middleware/crmAuthMiddleware");

const {
  getCRMCustomers,
} = require("../../controllers/crm/crmCustomerController");

// CRM users must have Customers permission.
router.use(crmAuthMiddleware("Customers"));

// GET /api/crm/customers
router.get("/", getCRMCustomers);

module.exports = router;
