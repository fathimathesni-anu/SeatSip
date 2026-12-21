
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Menu,
  Search,
  Eye,
  X,
  RefreshCw,
  LoaderCircle,
  Users,
  ShieldCheck,
  Clock,
  Ban,
  CheckCircle2,
  XCircle,
  UserRound,
  Phone,
  CalendarDays,
  Hash,
  ArrowUpRight,
  ShieldAlert,
  UserCheck,
  Filter,
  Sparkles,
} from "lucide-react";

import AdminSidebar from "../../Components/Admin/AdminSidebar";
import api from "../../services/api";

// ========================================
// CONSTANTS
// ========================================

const FILTER_TABS = [
  "All Requests",
  "Pending",
  "Approved",
  "Rejected",
  "Suspended",
];

const formatDate = (date) => {
  if (!date) return "N/A";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "N/A";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getCustomerStatus = (customer) => {
  if (customer.approvalStatus === "Pending") {
    return "Pending Approval";
  }

  if (customer.approvalStatus === "Rejected") {
    return "Rejected";
  }

  if (
    customer.approvalStatus === "Approved" &&
    customer.accountStatus === "Blocked"
  ) {
    return "Suspended";
  }

  if (
    customer.approvalStatus === "Approved" &&
    customer.accountStatus === "Active"
  ) {
    return "Approved";
  }

  return "Inactive";
};

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "CU";

const getStatusStyle = (status) => {
  switch (status) {
    case "Approved":
      return {
        badge: "bg-emerald-50 text-emerald-700 border-emerald-100",
        dot: "bg-emerald-500",
        icon: CheckCircle2,
      };

    case "Pending Approval":
      return {
        badge: "bg-amber-50 text-amber-700 border-amber-100",
        dot: "bg-amber-500",
        icon: Clock,
      };

    case "Suspended":
      return {
        badge: "bg-orange-50 text-orange-700 border-orange-100",
        dot: "bg-orange-500",
        icon: Ban,
      };

    case "Rejected":
      return {
        badge: "bg-rose-50 text-rose-700 border-rose-100",
        dot: "bg-rose-500",
        icon: XCircle,
      };

    default:
      return {
        badge: "bg-slate-100 text-slate-600 border-slate-200",
        dot: "bg-slate-400",
        icon: ShieldAlert,
      };
  }
};

// ========================================
// MAIN COMPONENT
// ========================================

export default function CustomerApprovals() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("All Requests");

  const [customers, setCustomers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [processingId, setProcessingId] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  // ========================================
  // LOAD CUSTOMERS
  // ========================================

  const loadCustomers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("adminToken");

      if (!token) {
        throw new Error("Admin login required. Please log in again.");
      }

      const response = await api.get("/admin/customer-approvals", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const customerData = response.data?.data || [];

      setCustomers(
        Array.isArray(customerData) ? customerData : []
      );
    } catch (err) {
      console.error("Customer loading error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load customers."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  // ========================================
  // FILTER CUSTOMERS
  // ========================================

  const filteredCustomers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return customers.filter((customer) => {
      const status = getCustomerStatus(customer);

      const matchesTab =
        activeTab === "All Requests" ||
        (activeTab === "Pending" &&
          status === "Pending Approval") ||
        status === activeTab;

      const matchesSearch =
        !query ||
        customer.name?.toLowerCase().includes(query) ||
        customer._id?.toLowerCase().includes(query) ||
        customer.phone?.toLowerCase().includes(query);

      return matchesTab && matchesSearch;
    });
  }, [customers, searchQuery, activeTab]);

  // ========================================
  // SUMMARY COUNTS
  // ========================================

  const counts = useMemo(
    () => ({
      total: customers.length,

      pending: customers.filter(
        (customer) =>
          getCustomerStatus(customer) === "Pending Approval"
      ).length,

      approved: customers.filter(
        (customer) =>
          getCustomerStatus(customer) === "Approved"
      ).length,

      suspended: customers.filter(
        (customer) =>
          getCustomerStatus(customer) === "Suspended"
      ).length,

      rejected: customers.filter(
        (customer) =>
          getCustomerStatus(customer) === "Rejected"
      ).length,
    }),
    [customers]
  );

  // ========================================
  // APPROVE / REJECT CUSTOMER
  // ========================================

  const handleDecision = async (customer, decision) => {
    try {
      setProcessingId(customer._id);
      setError("");
      setSuccessMessage("");

      const token = localStorage.getItem("adminToken");

      if (!token) {
        throw new Error("Admin login required. Please log in again.");
      }

      const response = await api.patch(
        `/admin/customer-approvals/${customer._id}/decision`,
        { decision },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setSuccessMessage(
        response.data?.message ||
          `Customer ${decision.toLowerCase()} successfully.`
      );

      await loadCustomers();
    } catch (err) {
      console.error("Customer decision error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to update customer approval."
      );
    } finally {
      setProcessingId(null);
    }
  };

  // ========================================
  // SUSPEND / REACTIVATE CUSTOMER
  // ========================================

  const handleAccountStatus = async (
    customer,
    accountStatus
  ) => {
    try {
      setProcessingId(customer._id);
      setError("");
      setSuccessMessage("");

      const token = localStorage.getItem("adminToken");

      if (!token) {
        throw new Error("Admin login required. Please log in again.");
      }

      const response = await api.patch(
        `/admin/customer-approvals/${customer._id}/status`,
        { accountStatus },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setSuccessMessage(
        response.data?.message ||
          "Customer status updated successfully."
      );

      await loadCustomers();
    } catch (err) {
      console.error("Customer status error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to update customer status."
      );
    } finally {
      setProcessingId(null);
    }
  };

  // ========================================
  // CUSTOMER ACTIONS
  // ========================================

  const renderCustomerActions = (customer, status) => {
    const isProcessing = processingId === customer._id;

    return (
      <div className="flex items-center justify-end gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => setSelectedCustomer(customer)}
          disabled={isProcessing}
          title="View customer profile"
          className="w-9 h-9 flex items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:text-[#101C45] hover:bg-slate-50 hover:border-slate-300 transition disabled:opacity-50"
        >
          <Eye size={16} />
        </button>

        {status === "Pending Approval" && (
          <>
            <button
              type="button"
              onClick={() =>
                handleDecision(customer, "Approved")
              }
              disabled={isProcessing}
              className="px-3 py-2 rounded-xl bg-[#101C45] hover:bg-[#1b3068] text-white text-xs font-bold transition disabled:opacity-50"
            >
              {isProcessing ? (
                <LoaderCircle
                  size={14}
                  className="animate-spin"
                />
              ) : (
                "Approve"
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                handleDecision(customer, "Rejected")
              }
              disabled={isProcessing}
              className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition disabled:opacity-50"
            >
              Reject
            </button>
          </>
        )}

        {status === "Approved" && (
          <button
            type="button"
            onClick={() =>
              handleAccountStatus(customer, "Blocked")
            }
            disabled={isProcessing}
            className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition disabled:opacity-50"
          >
            {isProcessing ? "Saving..." : "Suspend"}
          </button>
        )}

        {status === "Suspended" && (
          <button
            type="button"
            onClick={() =>
              handleAccountStatus(customer, "Active")
            }
            disabled={isProcessing}
            className="px-3 py-2 rounded-xl bg-[#101C45] hover:bg-[#1b3068] text-white text-xs font-bold transition disabled:opacity-50"
          >
            {isProcessing ? "Saving..." : "Reactivate"}
          </button>
        )}

        {status === "Rejected" && (
          <button
            type="button"
            onClick={() =>
              handleDecision(customer, "Approved")
            }
            disabled={isProcessing}
            className="px-3 py-2 rounded-xl bg-[#101C45] hover:bg-[#1b3068] text-white text-xs font-bold transition disabled:opacity-50"
          >
            {isProcessing ? "Saving..." : "Reapprove"}
          </button>
        )}
      </div>
    );
  };

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="min-h-screen w-full bg-[#F4F6FA] text-slate-800">
      <AdminSidebar
        sidebarOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="lg:pl-64 min-h-screen flex flex-col">

        {/* ================================== */}
        {/* HEADER */}
        {/* ================================== */}

        <header className="h-[72px] bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 sm:px-7 flex items-center justify-between sticky top-0 z-30">

          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden w-10 h-10 flex items-center justify-center rounded-xl hover:bg-slate-100 text-slate-600"
              aria-label="Open navigation"
            >
              <Menu size={21} />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-[#101C45] text-sm sm:text-base truncate">
                  Customer Approvals
                </h1>

                <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-700 text-[10px] font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  LIVE
                </span>
              </div>

              <p className="text-[11px] text-slate-400 mt-0.5 hidden sm:block">
                Customer access management
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadCustomers}
              disabled={loading}
              className="h-10 px-3 sm:px-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold transition disabled:opacity-50"
            >
              <RefreshCw
                size={15}
                className={loading ? "animate-spin" : ""}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </header>

        {/* ================================== */}
        {/* MAIN CONTENT */}
        {/* ================================== */}

        <main className="w-full max-w-[1500px] mx-auto p-4 sm:p-6 lg:p-8 space-y-6 flex-1">

          {/* PAGE INTRO */}

          <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-8 h-1 rounded-full bg-[#F46B0A]" />
                <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#F46B0A]">
                  User Management
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-[#101C45]">
                Customer Approvals
              </h2>

              <p className="text-sm text-slate-500 mt-2 max-w-xl">
                Review registrations, control account access, and
                manage customer approval requests from one place.
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500 bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 shadow-sm">
              <Users size={15} className="text-[#F46B0A]" />
              <span>
                <strong className="text-[#101C45]">
                  {counts.total}
                </strong>{" "}
                registered customers
              </span>
            </div>
          </section>

          {/* SUCCESS MESSAGE */}

          {successMessage && (
            <div className="flex items-start gap-3 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800">
              <CheckCircle2
                size={19}
                className="shrink-0 mt-0.5"
              />

              <div className="flex-1">
                <p className="text-sm font-bold">
                  Action completed
                </p>
                <p className="text-xs mt-1">
                  {successMessage}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSuccessMessage("")}
                className="text-emerald-600 hover:text-emerald-800"
                aria-label="Dismiss success message"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {/* ERROR MESSAGE */}

          {error && (
            <div className="flex items-start gap-3 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800">
              <ShieldAlert
                size={19}
                className="shrink-0 mt-0.5"
              />

              <div className="flex-1">
                <p className="text-sm font-bold">
                  Something went wrong
                </p>
                <p className="text-xs mt-1">{error}</p>
              </div>

              <button
                type="button"
                onClick={() => setError("")}
                className="text-rose-600 hover:text-rose-800"
                aria-label="Dismiss error message"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {/* ================================== */}
          {/* SUMMARY CARDS */}
          {/* ================================== */}

          <section className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">

            <SummaryCard
              title="Total Customers"
              value={counts.total}
              subtitle="All registrations"
              icon={Users}
              iconBg="bg-blue-50"
              iconColor="text-blue-600"
              accent="bg-blue-500"
            />

            <SummaryCard
              title="Pending Approval"
              value={counts.pending}
              subtitle="Awaiting review"
              icon={Clock}
              iconBg="bg-amber-50"
              iconColor="text-amber-600"
              accent="bg-amber-500"
            />

            <SummaryCard
              title="Approved"
              value={counts.approved}
              subtitle="Active accounts"
              icon={ShieldCheck}
              iconBg="bg-emerald-50"
              iconColor="text-emerald-600"
              accent="bg-emerald-500"
            />

            <SummaryCard
              title="Suspended"
              value={counts.suspended}
              subtitle="Restricted accounts"
              icon={Ban}
              iconBg="bg-rose-50"
              iconColor="text-rose-600"
              accent="bg-rose-500"
            />

          </section>

          {/* ================================== */}
          {/* CUSTOMER MANAGEMENT PANEL */}
          {/* ================================== */}

          <section className="bg-white border border-slate-200/80 rounded-2xl shadow-[0_4px_24px_rgba(16,28,69,0.04)] overflow-hidden">

            {/* PANEL HEADER */}

            <div className="p-4 sm:p-5 border-b border-slate-100">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">

                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-xl bg-[#101C45] flex items-center justify-center text-white">
                      <UserCheck size={17} />
                    </div>

                    <div>
                      <h3 className="text-sm font-extrabold text-[#101C45]">
                        Customer Directory
                      </h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Review and manage customer accounts
                      </p>
                    </div>
                  </div>
                </div>

                {/* SEARCH */}

                <div className="relative w-full lg:max-w-sm">
                  <Search
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) =>
                      setSearchQuery(e.target.value)
                    }
                    placeholder="Search name, customer ID or phone..."
                    className="w-full h-11 pl-10 pr-10 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm text-slate-700 placeholder:text-slate-400 outline-none focus:border-[#101C45] focus:ring-4 focus:ring-[#101C45]/5 transition"
                  />

                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                      aria-label="Clear search"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>
              </div>

              {/* FILTER TABS */}

              <div className="flex items-center gap-2 mt-5 overflow-x-auto pb-1">
                <Filter
                  size={15}
                  className="text-slate-400 shrink-0 mr-1"
                />

                {FILTER_TABS.map((tab) => {
                  const isActive = activeTab === tab;

                  const tabCount =
                    tab === "All Requests"
                      ? counts.total
                      : tab === "Pending"
                        ? counts.pending
                        : tab === "Approved"
                          ? counts.approved
                          : tab === "Rejected"
                            ? counts.rejected
                            : counts.suspended;

                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setActiveTab(tab)}
                      className={`shrink-0 inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
                        isActive
                          ? "bg-[#101C45] text-white shadow-md shadow-[#101C45]/15"
                          : "bg-slate-50 text-slate-500 hover:bg-slate-100 border border-slate-100"
                      }`}
                    >
                      {tab}

                      <span
                        className={`min-w-5 h-5 px-1 flex items-center justify-center rounded-md text-[10px] ${
                          isActive
                            ? "bg-white/15 text-white"
                            : "bg-white text-slate-500"
                        }`}
                      >
                        {tabCount}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* DESKTOP TABLE */}

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-slate-100">
                    <th className="py-4 px-5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      Customer
                    </th>

                    <th className="py-4 px-5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      Contact Details
                    </th>

                    <th className="py-4 px-5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      Registered On
                    </th>

                    <th className="py-4 px-5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      Account Status
                    </th>

                    <th className="py-4 px-5 text-right text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">

                  {loading ? (
                    <tr>
                      <td colSpan={5} className="py-16 text-center">
                        <LoaderCircle
                          size={27}
                          className="animate-spin mx-auto text-[#101C45]"
                        />
                        <p className="text-sm font-semibold text-slate-600 mt-3">
                          Loading customer records...
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          Please wait a moment
                        </p>
                      </td>
                    </tr>
                  ) : filteredCustomers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-16 text-center">
                        <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                          <Users size={25} />
                        </div>

                        <p className="text-sm font-bold text-slate-700 mt-4">
                          No customers found
                        </p>

                        <p className="text-xs text-slate-400 mt-1">
                          Try changing your search or filter.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredCustomers.map((customer) => {
                      const status = getCustomerStatus(customer);
                      const style = getStatusStyle(status);
                      const StatusIcon = style.icon;

                      return (
                        <tr
                          key={customer._id}
                          className="group hover:bg-[#F8FAFC] transition-colors"
                        >
                          {/* CUSTOMER */}

                          <td className="py-4 px-5">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#E9EDFA] to-[#F4E8DE] text-[#101C45] flex items-center justify-center font-extrabold text-xs shrink-0">
                                {getInitials(customer.name)}
                              </div>

                              <div className="min-w-0">
                                <p className="text-sm font-bold text-[#101C45] truncate max-w-[190px]">
                                  {customer.name || "Unnamed Customer"}
                                </p>

                                <p className="text-[10px] text-slate-400 mt-1 font-medium">
                                  ID: {customer._id}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* CONTACT */}

                          <td className="py-4 px-5">
                            <div className="flex items-center gap-2 text-slate-700">
                              <Phone
                                size={13}
                                className="text-slate-400"
                              />
                              <span className="text-xs font-semibold">
                                {customer.phone || "N/A"}
                              </span>
                            </div>
                          </td>

                          {/* DATE */}

                          <td className="py-4 px-5">
                            <div className="flex items-center gap-2 text-slate-500">
                              <CalendarDays
                                size={13}
                                className="text-slate-400"
                              />
                              <span className="text-xs font-medium">
                                {formatDate(customer.createdAt)}
                              </span>
                            </div>
                          </td>

                          {/* STATUS */}

                          <td className="py-4 px-5">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[10px] font-extrabold ${style.badge}`}
                            >
                              <StatusIcon size={12} />
                              {status}
                            </span>
                          </td>

                          {/* ACTIONS */}

                          <td className="py-4 px-5">
                            {renderCustomerActions(
                              customer,
                              status
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}

                </tbody>
              </table>
            </div>

            {/* MOBILE CUSTOMER CARDS */}

            <div className="md:hidden divide-y divide-slate-100">

              {loading ? (
                <div className="py-14 text-center">
                  <LoaderCircle
                    size={26}
                    className="animate-spin mx-auto text-[#101C45]"
                  />
                  <p className="text-sm text-slate-500 mt-3">
                    Loading customers...
                  </p>
                </div>
              ) : filteredCustomers.length === 0 ? (
                <div className="py-14 text-center px-5">
                  <Users
                    size={30}
                    className="mx-auto text-slate-300"
                  />
                  <p className="text-sm font-bold text-slate-700 mt-3">
                    No customers found
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Try another search or filter.
                  </p>
                </div>
              ) : (
                filteredCustomers.map((customer) => {
                  const status = getCustomerStatus(customer);
                  const style = getStatusStyle(status);
                  const StatusIcon = style.icon;

                  return (
                    <div
                      key={customer._id}
                      className="p-4 space-y-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#E9EDFA] to-[#F4E8DE] text-[#101C45] flex items-center justify-center font-extrabold text-xs shrink-0">
                            {getInitials(customer.name)}
                          </div>

                          <div className="min-w-0">
                            <p className="text-sm font-extrabold text-[#101C45] truncate">
                              {customer.name || "Unnamed Customer"}
                            </p>
                            <p className="text-[10px] text-slate-400 mt-1 truncate">
                              ID: {customer._id}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`shrink-0 inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-[9px] font-extrabold ${style.badge}`}
                        >
                          <StatusIcon size={11} />
                          {status}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 bg-[#F8FAFC] rounded-xl p-3">
                        <div>
                          <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">
                            Phone
                          </p>
                          <p className="text-xs font-bold text-slate-700 mt-1">
                            {customer.phone || "N/A"}
                          </p>
                        </div>

                        <div>
                          <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">
                            Registered
                          </p>
                          <p className="text-xs font-bold text-slate-700 mt-1">
                            {formatDate(customer.createdAt)}
                          </p>
                        </div>
                      </div>

                      {renderCustomerActions(customer, status)}
                    </div>
                  );
                })
              )}

            </div>

            {/* PANEL FOOTER */}

            <div className="px-4 sm:px-5 py-4 border-t border-slate-100 bg-[#FBFCFE] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <p className="text-[11px] text-slate-400 font-medium">
                Showing{" "}
                <strong className="text-[#101C45]">
                  {filteredCustomers.length}
                </strong>{" "}
                of{" "}
                <strong className="text-[#101C45]">
                  {customers.length}
                </strong>{" "}
                customers
              </p>

              <p className="text-[10px] text-slate-400 flex items-center gap-1">
                <ShieldCheck
                  size={12}
                  className="text-emerald-500"
                />
                Customer access is managed securely
              </p>
            </div>

          </section>

          {/* BOTTOM INFORMATION */}

          <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#101C45] text-white overflow-hidden relative">
            <div className="absolute right-0 top-0 w-40 h-40 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3" />

            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
              <Sparkles size={17} className="text-[#F6A15D]" />
            </div>

            <div className="relative">
              <p className="text-xs font-extrabold">
                Customer access control
              </p>
              <p className="text-[11px] text-slate-300 mt-1 leading-relaxed max-w-2xl">
                Approve new registrations to grant access. Suspended
                customers can be reactivated, while rejected
                registrations can be reviewed and approved again.
              </p>
            </div>
          </div>

        </main>
      </div>

      {/* ================================== */}
      {/* CUSTOMER PROFILE MODAL */}
      {/* ================================== */}

      {selectedCustomer && (
        <div
          className="fixed inset-0 z-[60] bg-[#101C45]/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedCustomer(null)}
        >
          <div
            className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >

            {/* MODAL TOP */}

            <div className="relative bg-[#101C45] px-6 pt-6 pb-16 overflow-hidden">
              <div className="absolute -right-10 -top-16 w-48 h-48 rounded-full bg-white/5" />
              <div className="absolute right-16 -bottom-20 w-36 h-36 rounded-full bg-[#F46B0A]/20" />

              <div className="relative flex items-center justify-between">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#F6A15D] font-extrabold">
                    Customer Details
                  </p>
                  <h3 className="text-xl font-extrabold text-white mt-1">
                    Customer Profile
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedCustomer(null)}
                  className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
                  aria-label="Close profile"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* PROFILE IDENTITY */}

            <div className="px-6 -mt-10 relative">
              <div className="bg-white rounded-2xl border border-slate-100 shadow-lg p-4 flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#E9EDFA] to-[#F4E8DE] text-[#101C45] flex items-center justify-center font-black text-xl shrink-0 border-4 border-white shadow-sm">
                  {getInitials(selectedCustomer.name)}
                </div>

                <div className="min-w-0 flex-1">
                  <h4 className="text-base font-extrabold text-[#101C45] truncate">
                    {selectedCustomer.name || "Unnamed Customer"}
                  </h4>

                  <p className="text-[10px] text-slate-400 mt-1 break-all">
                    ID: {selectedCustomer._id}
                  </p>

                  <div className="mt-2">
                    {(() => {
                      const status = getCustomerStatus(selectedCustomer);
                      const style = getStatusStyle(status);
                      const StatusIcon = style.icon;

                      return (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-extrabold ${style.badge}`}
                        >
                          <StatusIcon size={11} />
                          {status}
                        </span>
                      );
                    })()}
                  </div>
                </div>
              </div>
            </div>

            {/* PROFILE INFORMATION */}

            <div className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 rounded-lg bg-orange-50 flex items-center justify-center text-[#F46B0A]">
                  <UserRound size={14} />
                </div>

                <h4 className="text-xs font-extrabold text-[#101C45] uppercase tracking-wider">
                  Account Information
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                <ProfileInfo
                  icon={Hash}
                  label="Customer ID"
                  value={selectedCustomer._id}
                />

                <ProfileInfo
                  icon={Phone}
                  label="Phone Number"
                  value={selectedCustomer.phone}
                />

                <ProfileInfo
                  icon={ShieldCheck}
                  label="Approval Status"
                  value={selectedCustomer.approvalStatus}
                />

                <ProfileInfo
                  icon={ShieldAlert}
                  label="Account Status"
                  value={selectedCustomer.accountStatus}
                />

                <ProfileInfo
                  icon={CalendarDays}
                  label="Registration Date"
                  value={formatDate(selectedCustomer.createdAt)}
                />

              </div>

              {/* MODAL FOOTER */}

              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="w-full mt-6 h-11 rounded-xl bg-[#101C45] hover:bg-[#1b3068] text-white text-sm font-bold transition shadow-lg shadow-[#101C45]/10"
              >
                Close Profile
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

// ========================================
// SUMMARY CARD
// ========================================

function SummaryCard({
  title,
  value,
  subtitle,
  icon: Icon,
  iconBg,
  iconColor,
  accent,
}) {
  return (
    <div className="relative bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-[0_4px_20px_rgba(16,28,69,0.035)] overflow-hidden group hover:-translate-y-1 hover:shadow-lg transition-all duration-300">
      <div
        className={`absolute top-0 left-0 w-full h-1 ${accent}`}
      />

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] sm:text-xs font-bold text-slate-400">
            {title}
          </p>

          <p className="text-2xl sm:text-3xl font-black text-[#101C45] mt-3 tracking-tight tabular-nums">
            {value}
          </p>

          <p className="text-[10px] text-slate-400 mt-1">
            {subtitle}
          </p>
        </div>

        <div
          className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl ${iconBg} ${iconColor} flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform`}
        >
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

// ========================================
// PROFILE INFORMATION
// ========================================

function ProfileInfo({ icon: Icon, label, value }) {
  return (
    <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-100 min-w-0">
      <div className="flex items-center gap-2 text-slate-400 mb-2">
        <Icon size={13} />
        <span className="text-[9px] font-extrabold uppercase tracking-wider">
          {label}
        </span>
      </div>

      <p className="text-xs font-bold text-[#101C45] break-all">
        {value || "N/A"}
      </p>
    </div>
  );
}
