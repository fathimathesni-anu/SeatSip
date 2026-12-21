
const mongoose = require("mongoose");

const Customer = require("../../models/customer/Customer");
const CustomerApproval = require("../../models/admin/CustomerApproval");
const ActivityLog = require("../../models/admin/ActivityLog");

// ========================================
// GET ALL REGISTERED CUSTOMERS
// ========================================

const getAllCustomers = async (req, res) => {
  try {
    const customers = await Customer.find()
      .select(
        "_id name phone approvalStatus accountStatus createdAt updatedAt"
      )
      .sort({ createdAt: -1, _id: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: customers.length,
      data: customers,
    });
  } catch (error) {
    console.error("Get Customers Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch customers.",
    });
  }
};

// ========================================
// APPROVE OR REJECT CUSTOMER
// ========================================

const updateCustomerDecision = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { id } = req.params;
    const { decision, reason = "" } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID.",
      });
    }

    if (!["Approved", "Rejected"].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: "Decision must be Approved or Rejected.",
      });
    }

    if (typeof reason !== "string") {
      return res.status(400).json({
        success: false,
        message: "Reason must be a string.",
      });
    }

    if (!req.admin?._id) {
      return res.status(401).json({
        success: false,
        message: "Admin authentication required.",
      });
    }

    let updatedCustomer = null;

    await session.withTransaction(async () => {
      const previousCustomer = await Customer.findById(id).session(session);

      if (!previousCustomer) {
        return;
      }

      const previousApprovalStatus = previousCustomer.approvalStatus;
      const previousAccountStatus = previousCustomer.accountStatus;

      previousCustomer.approvalStatus = decision;
      previousCustomer.accountStatus =
        decision === "Approved" ? "Active" : "Inactive";

      updatedCustomer = await previousCustomer.save({ session });

      // Save approval history
      await CustomerApproval.create(
        [
          {
            customerId: updatedCustomer._id,
            reviewedBy: req.admin._id,
            decision,
            reason: reason.trim(),
            reviewedAt: new Date(),
          },
        ],
        { session }
      );

      // Create activity log
      await ActivityLog.create(
        [
          {
            actorId: req.admin._id,
            actorRole: "Admin",
            cafeId: null,
            action:
              decision === "Approved"
                ? "CUSTOMER_APPROVED"
                : "CUSTOMER_REJECTED",
            description:
              `Admin ${decision.toLowerCase()} customer ${updatedCustomer.name}.` +
              (reason.trim() ? ` Reason: ${reason.trim()}` : ""),
            changes: {
              customerId: updatedCustomer._id,
              customerName: updatedCustomer.name,
              customerPhone: updatedCustomer.phone,
              decision,
              reason: reason.trim(),
              before: {
                approvalStatus: previousApprovalStatus,
                accountStatus: previousAccountStatus,
              },
              after: {
                approvalStatus: updatedCustomer.approvalStatus,
                accountStatus: updatedCustomer.accountStatus,
              },
            },
          },
        ],
        { session }
      );
    });

    if (!updatedCustomer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Customer ${decision.toLowerCase()} successfully.`,
      data: updatedCustomer,
    });
  } catch (error) {
    console.error("Customer Decision Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update customer decision.",
    });
  } finally {
    await session.endSession();
  }
};

// ========================================
// SUSPEND OR REACTIVATE CUSTOMER
// ========================================

const updateCustomerAccountStatus = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { id } = req.params;
    const { accountStatus } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID.",
      });
    }

    if (!["Active", "Blocked"].includes(accountStatus)) {
      return res.status(400).json({
        success: false,
        message: "Account status must be Active or Blocked.",
      });
    }

    if (!req.admin?._id) {
      return res.status(401).json({
        success: false,
        message: "Admin authentication required.",
      });
    }

    let updatedCustomer = null;
    let customerNotFound = false;
    let approvalNotValid = false;
    let statusUnchanged = false;

    await session.withTransaction(async () => {
      const customer = await Customer.findById(id).session(session);

      if (!customer) {
        customerNotFound = true;
        return;
      }

      if (customer.approvalStatus !== "Approved") {
        approvalNotValid = true;
        return;
      }

      const previousStatus = customer.accountStatus;

      if (previousStatus === accountStatus) {
        statusUnchanged = true;
        updatedCustomer = customer;
        return;
      }

      customer.accountStatus = accountStatus;

      updatedCustomer = await customer.save({ session });

      // Create activity log
      await ActivityLog.create(
        [
          {
            actorId: req.admin._id,
            actorRole: "Admin",
            cafeId: null,
            action:
              accountStatus === "Blocked"
                ? "CUSTOMER_SUSPENDED"
                : "CUSTOMER_REACTIVATED",
            description:
              accountStatus === "Blocked"
                ? `Admin suspended customer ${customer.name}.`
                : `Admin reactivated customer ${customer.name}.`,
            changes: {
              customerId: customer._id,
              customerName: customer.name,
              customerPhone: customer.phone,
              before: {
                accountStatus: previousStatus,
              },
              after: {
                accountStatus,
              },
            },
          },
        ],
        { session }
      );
    });

    if (customerNotFound) {
      return res.status(404).json({
        success: false,
        message: "Customer not found.",
      });
    }

    if (approvalNotValid) {
      return res.status(400).json({
        success: false,
        message:
          "Only approved customers can be suspended or reactivated.",
      });
    }

    if (!updatedCustomer) {
      return res.status(500).json({
        success: false,
        message: "Failed to update customer account status.",
      });
    }

    return res.status(200).json({
      success: true,
      message: statusUnchanged
        ? `Customer account is already ${accountStatus.toLowerCase()}.`
        : accountStatus === "Blocked"
          ? "Customer suspended successfully."
          : "Customer reactivated successfully.",
      data: updatedCustomer,
    });
  } catch (error) {
    console.error("Customer Account Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update customer account status.",
    });
  } finally {
    await session.endSession();
  }
};

module.exports = {
  getAllCustomers,
  updateCustomerDecision,
  updateCustomerAccountStatus,
};
