
import React, { useEffect, useMemo, useState } from "react";

import {
  Search,
  Minus,
  Plus,
  Check,
  RefreshCw,
  History,
  LoaderCircle,
  UserRound,
  Phone,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  X,
  Coins,
  Clock3,
  FileText,
  CircleAlert,
  CheckCircle2,
  ChevronDown,
  RotateCcw,
  Store,
  BadgeCheck,
  SlidersHorizontal,
  Activity,
} from "lucide-react";

import api from "../../services/api";

// ========================================
// CONSTANTS
// ========================================

const QUICK_AMOUNTS = [50, 100, 250, 500];

const formatNumber = (value) =>
  Number(value || 0).toLocaleString("en-IN");

const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const getInitials = (name) => {
  if (!name) return "CU";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
};

// ========================================
// MAIN COMPONENT
// ========================================

export default function ManualLoyaltyAdjustment() {
  const [customers, setCustomers] = useState([]);
  const [history, setHistory] = useState([]);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState("");

  const [mode, setMode] = useState("add");
  const [pointsInput, setPointsInput] = useState(100);
  const [reason, setReason] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [errorMsg, setErrorMsg] = useState("");
  const [toastMsg, setToastMsg] = useState("");
  const [showCustomerResults, setShowCustomerResults] = useState(false);

  // ========================================
  // AUTH CONFIG
  // ========================================

  const getAuthConfig = () => ({
    headers: {
      Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
    },
  });

  // ========================================
  // LOAD CUSTOMERS
  // ========================================

  const loadCustomers = async () => {
    try {
      setLoading(true);
      setErrorMsg("");

      const response = await api.get(
        "/admin/loyalty-adjustments/customers",
        getAuthConfig()
      );

      const customerList = Array.isArray(response.data?.data)
        ? response.data.data
        : [];

      setCustomers(customerList);

      setSelectedCustomerId((previousId) => {
        if (customerList.some((customer) => customer.id === previousId)) {
          return previousId;
        }

        return customerList[0]?.id || "";
      });
    } catch (error) {
      console.error("Load loyalty customers error:", error);

      setErrorMsg(
        error.response?.data?.message ||
          "Failed to load customers. Please refresh."
      );
    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // LOAD ADJUSTMENT HISTORY
  // ========================================

  const loadHistory = async () => {
    try {
      setHistoryLoading(true);

      const response = await api.get(
        "/admin/loyalty-adjustments/history",
        getAuthConfig()
      );

      setHistory(
        Array.isArray(response.data?.data)
          ? response.data.data
          : []
      );
    } catch (error) {
      console.error("Load adjustment history error:", error);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
    loadHistory();
  }, []);

  // ========================================
  // CUSTOMER SEARCH
  // ========================================

  const matchingCustomers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) return [];

    return customers.filter((customer) => {
      const name = String(customer.name || "").toLowerCase();
      const id = String(customer.id || "").toLowerCase();
      const phone = String(customer.phone || "").toLowerCase();

      return (
        name.includes(query) ||
        id.includes(query) ||
        phone.includes(query)
      );
    });
  }, [customers, searchQuery]);

  const selectedCustomer = useMemo(
    () =>
      customers.find(
        (customer) => customer.id === selectedCustomerId
      ) || null,
    [customers, selectedCustomerId]
  );

  // ========================================
  // BALANCE PREVIEW
  // ========================================

  const numericPoints = Number(pointsInput);

  const currentBalance = Number(
    selectedCustomer?.currentPoints || 0
  );

  const previewBalance = selectedCustomer
    ? mode === "add"
      ? currentBalance + (numericPoints || 0)
      : currentBalance - (numericPoints || 0)
    : 0;

  const isInsufficientBalance =
    mode === "deduct" &&
    selectedCustomer &&
    numericPoints > currentBalance;

  // ========================================
  // TOAST
  // ========================================

  const showToast = (message) => {
    setToastMsg(message);

    setTimeout(() => {
      setToastMsg((previous) =>
        previous === message ? "" : previous
      );
    }, 3500);
  };

  // ========================================
  // CUSTOMER SELECTION
  // ========================================

  const handleSelectCustomer = (customer) => {
    setSelectedCustomerId(customer.id);
    setSearchQuery("");
    setShowCustomerResults(false);
    setErrorMsg("");
  };

  // ========================================
  // POINT CONTROLS
  // ========================================

  const handleStepPoints = (delta) => {
    setErrorMsg("");

    setPointsInput((previous) =>
      Math.max(1, (Number(previous) || 0) + delta)
    );
  };

  const handleQuickAmount = (amount) => {
    setErrorMsg("");
    setPointsInput(amount);
  };

  // ========================================
  // MODE CHANGE
  // ========================================

  const handleModeChange = (newMode) => {
    setMode(newMode);
    setErrorMsg("");
  };

  // ========================================
  // RESET FORM
  // ========================================

  const handleReset = () => {
    setPointsInput(100);
    setMode("add");
    setReason("");
    setErrorMsg("");
    setSearchQuery("");
    setShowCustomerResults(false);
  };

  // ========================================
  // SUBMIT ADJUSTMENT
  // ========================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    setErrorMsg("");
    setToastMsg("");

    if (!selectedCustomer) {
      setErrorMsg("Please select a customer first.");
      return;
    }

    if (
      !Number.isSafeInteger(numericPoints) ||
      numericPoints <= 0
    ) {
      setErrorMsg(
        "Please enter a valid positive whole number of points."
      );
      return;
    }

    if (
      mode === "deduct" &&
      numericPoints > currentBalance
    ) {
      setErrorMsg(
        `Cannot deduct ${formatNumber(
          numericPoints
        )} points. Current balance is ${formatNumber(
          currentBalance
        )} points.`
      );
      return;
    }

    if (!reason.trim()) {
      setErrorMsg("Please provide an audit reason.");
      return;
    }

    try {
      setSubmitting(true);

      const payload = {
        customerId: selectedCustomer.id,
        action: mode === "add" ? "ADD_POINTS" : "DEDUCT_POINTS",
        points: numericPoints,
        reason: reason.trim(),
      };

      const response = await api.post(
        "/admin/loyalty-adjustments",
        payload,
        getAuthConfig()
      );

      const result = response.data.data;

      // Update balance only after backend confirmation.
      setCustomers((previous) =>
        previous.map((customer) =>
          customer.id === result.customerId
            ? {
                ...customer,
                currentPoints: result.newBalance,
              }
            : customer
        )
      );

      showToast(
        `${mode === "add" ? "Added" : "Deducted"} ${formatNumber(
          numericPoints
        )} points for ${result.customerName}. New balance: ${formatNumber(
          result.newBalance
        )} points.`
      );

      setReason("");
      setPointsInput(100);
      setMode("add");

      await Promise.all([
        loadCustomers(),
        loadHistory(),
      ]);
    } catch (error) {
      console.error("Manual loyalty adjustment error:", error);

      setErrorMsg(
        error.response?.data?.message ||
          "Failed to submit adjustment. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // ========================================
  // REFRESH
  // ========================================

  const handleRefresh = () => {
    loadCustomers();
    loadHistory();
  };

  // ========================================
  // HISTORY SUMMARY
  // ========================================

  const historySummary = useMemo(() => {
    const added = history
      .filter((item) => Number(item.points) > 0)
      .reduce(
        (sum, item) => sum + Number(item.points || 0),
        0
      );

    const deducted = history
      .filter((item) => Number(item.points) < 0)
      .reduce(
        (sum, item) => sum + Math.abs(Number(item.points || 0)),
        0
      );

    return {
      total: history.length,
      added,
      deducted,
    };
  }, [history]);

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="space-y-7">

      {/* ================================== */}
      {/* SUCCESS NOTIFICATION */}
      {/* ================================== */}

      {toastMsg && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 shadow-sm"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <CheckCircle2 size={21} />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-extrabold text-emerald-800">
              Adjustment completed successfully
            </p>

            <p className="mt-1 text-xs leading-5 text-emerald-700">
              {toastMsg}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setToastMsg("")}
            className="rounded-lg p-1 text-emerald-600 transition hover:bg-emerald-100"
            aria-label="Dismiss notification"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* ================================== */}
      {/* HERO SECTION */}
      {/* ================================== */}

      <section className="relative overflow-hidden rounded-3xl bg-[#101C45] p-6 text-white shadow-[0_12px_35px_rgba(16,28,69,0.13)] sm:p-7">
        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full border-[35px] border-white/[0.04]" />

        <div className="absolute -bottom-28 right-32 h-56 w-56 rounded-full bg-[#F46B0A]/20 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5">
              <Sparkles size={13} className="text-orange-300" />
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-100">
                Centralized Rewards Control
              </span>
            </div>

            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Manual Loyalty Adjustment
            </h2>

            <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100/75">
              Manage customer rewards with precision. Add bonus
              points or deduct points while keeping every adjustment
              transparent and auditable.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.08] px-3 py-2">
                <ShieldCheck size={15} className="text-emerald-300" />
                <span className="text-[11px] font-semibold text-blue-50">
                  Secure adjustments
                </span>
              </div>

              <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.08] px-3 py-2">
                <History size={15} className="text-orange-300" />
                <span className="text-[11px] font-semibold text-blue-50">
                  Audit history
                </span>
              </div>
            </div>
          </div>

          <div className="hidden h-36 w-36 shrink-0 items-center justify-center rounded-[30px] border border-white/10 bg-white/[0.06] shadow-inner backdrop-blur-sm lg:flex">
            <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-orange-400 to-orange-600 shadow-xl shadow-orange-950/30">
              <Coins size={48} strokeWidth={1.5} />

              <span className="absolute -right-3 -top-3 flex h-9 w-9 items-center justify-center rounded-xl border-4 border-[#101C45] bg-emerald-400 text-[#101C45]">
                <Plus size={17} strokeWidth={3} />
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ================================== */}
      {/* SUMMARY CARDS */}
      {/* ================================== */}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#101C45]">
              <History size={20} />
            </div>

            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-700">
              All time
            </span>
          </div>

          <p className="mt-4 text-xs font-semibold text-slate-500">
            Total Adjustments
          </p>

          <h3 className="mt-1 text-2xl font-extrabold text-[#101C45]">
            {formatNumber(historySummary.total)}
          </h3>

          <p className="mt-1 text-[10px] text-slate-400">
            Recorded manual transactions
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <TrendingUp size={20} />
            </div>

            <ArrowUpRight size={18} className="text-emerald-500" />
          </div>

          <p className="mt-4 text-xs font-semibold text-slate-500">
            Total Points Added
          </p>

          <h3 className="mt-1 text-2xl font-extrabold text-emerald-700">
            +{formatNumber(historySummary.added)}
          </h3>

          <p className="mt-1 text-[10px] text-slate-400">
            Positive admin adjustments
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <TrendingDown size={20} />
            </div>

            <ArrowDownLeft size={18} className="text-rose-500" />
          </div>

          <p className="mt-4 text-xs font-semibold text-slate-500">
            Total Points Deducted
          </p>

          <h3 className="mt-1 text-2xl font-extrabold text-rose-700">
            {formatNumber(historySummary.deducted)}
          </h3>

          <p className="mt-1 text-[10px] text-slate-400">
            Negative admin adjustments
          </p>
        </div>
      </section>

      {/* ================================== */}
      {/* ADJUSTMENT FORM */}
      {/* ================================== */}

      <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_4px_20px_rgba(15,23,42,0.035)]">

        {/* FORM HEADER */}

        <div className="flex flex-col gap-3 border-b border-slate-100 bg-gradient-to-r from-white to-slate-50/70 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101C45] text-white shadow-sm">
              <SlidersHorizontal size={20} />
            </div>

            <div>
              <h3 className="text-base font-extrabold text-[#101C45]">
                Create Point Adjustment
              </h3>

              <p className="mt-1 text-[11px] text-slate-400">
                Select a customer and configure their loyalty balance.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading || historyLoading}
            className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-600 shadow-sm transition hover:border-[#101C45] hover:text-[#101C45] disabled:opacity-50 sm:self-auto"
          >
            <RefreshCw
              size={14}
              className={loading || historyLoading ? "animate-spin" : ""}
            />
            Refresh Data
          </button>
        </div>

        {/* LOADING */}

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 px-5 py-20">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50">
              <LoaderCircle
                size={27}
                className="animate-spin text-[#101C45]"
              />
            </div>

            <p className="text-sm font-bold text-slate-700">
              Loading customer accounts
            </p>

            <p className="text-xs text-slate-400">
              Preparing the loyalty adjustment workspace...
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-0">

            {/* CUSTOMER SELECTION */}

            <div className="space-y-5 p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-[#101C45]">
                  <UserRound size={15} />
                </div>

                <h4 className="text-sm font-extrabold text-slate-800">
                  01. Select Customer
                </h4>
              </div>

              <div className="relative">
                <label
                  htmlFor="customerSearchInput"
                  className="mb-2 block text-xs font-bold text-slate-600"
                >
                  Search registered customers
                </label>

                <div className="relative">
                  <Search
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="customerSearchInput"
                    type="text"
                    value={searchQuery}
                    onFocus={() => setShowCustomerResults(true)}
                    onChange={(event) => {
                      setSearchQuery(event.target.value);
                      setShowCustomerResults(true);
                    }}
                    placeholder="Search by customer name, ID or phone number..."
                    autoComplete="off"
                    className="h-12 w-full rounded-xl border border-slate-200 bg-[#F8FAFD] pl-11 pr-11 text-sm outline-none transition placeholder:text-slate-400 focus:border-[#101C45] focus:bg-white focus:ring-4 focus:ring-blue-50"
                  />

                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setShowCustomerResults(false);
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                      aria-label="Clear customer search"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>

                {/* CUSTOMER SEARCH RESULTS */}

                {showCustomerResults && searchQuery.trim() !== "" && (
                  <div className="absolute left-0 right-0 z-30 mt-2 max-h-64 overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-[0_15px_40px_rgba(15,23,42,0.13)]">
                    {matchingCustomers.length > 0 ? (
                      matchingCustomers.map((customer) => (
                        <button
                          key={customer.id}
                          type="button"
                          onClick={() =>
                            handleSelectCustomer(customer)
                          }
                          className="flex w-full items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 text-left transition last:border-0 hover:bg-blue-50/60"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-100 to-indigo-100 text-xs font-extrabold text-[#101C45]">
                              {getInitials(customer.name)}
                            </div>

                            <div className="min-w-0">
                              <p className="truncate text-xs font-extrabold text-slate-800">
                                {customer.name || "Unknown Customer"}
                              </p>

                              <p className="mt-1 truncate text-[10px] text-slate-400">
                                {customer.id} · {customer.phone || "No phone"}
                              </p>
                            </div>
                          </div>

                          <div className="shrink-0 text-right">
                            <p className="text-xs font-extrabold text-[#101C45]">
                              {formatNumber(customer.currentPoints)}
                            </p>

                            <p className="text-[9px] font-semibold text-slate-400">
                              Points
                            </p>
                          </div>
                        </button>
                      ))
                    ) : (
                      <div className="px-5 py-8 text-center">
                        <Search
                          size={23}
                          className="mx-auto text-slate-300"
                        />

                        <p className="mt-2 text-xs font-bold text-slate-600">
                          No matching customers found
                        </p>

                        <p className="mt-1 text-[10px] text-slate-400">
                          Try another name, ID or phone number.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* SELECTED CUSTOMER */}

              {selectedCustomer ? (
                <div className="relative overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50/80 via-white to-indigo-50/70 p-4 sm:p-5">
                  <div className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-blue-100/50 blur-2xl" />

                  <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#101C45] text-lg font-extrabold text-white shadow-lg shadow-blue-950/15">
                        {getInitials(selectedCustomer.name)}
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="truncate text-sm font-extrabold text-[#101C45]">
                            {selectedCustomer.name || "Unknown Customer"}
                          </h4>

                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-100 bg-emerald-50 px-2 py-0.5 text-[9px] font-bold text-emerald-700">
                            <BadgeCheck size={11} />
                            Selected
                          </span>
                        </div>

                        <p className="mt-1 truncate text-[10px] text-slate-500">
                          Customer ID: {selectedCustomer.id}
                        </p>

                        <p className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-500">
                          <Phone size={11} />
                          {selectedCustomer.phone || "Phone unavailable"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 rounded-xl border border-white bg-white/80 px-4 py-3 shadow-sm sm:min-w-[175px] sm:flex-col sm:items-end">
                      <div className="flex items-center gap-2 sm:w-full sm:justify-between">
                        <Wallet
                          size={16}
                          className="text-[#F46B0A]"
                        />

                        <span className="text-[10px] font-bold text-slate-400">
                          CURRENT BALANCE
                        </span>
                      </div>

                      <div className="sm:text-right">
                        <p className="text-xl font-extrabold tracking-tight text-[#101C45]">
                          {formatNumber(currentBalance)}
                        </p>

                        <p className="text-[9px] font-semibold text-slate-400">
                          Loyalty Points
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm">
                    <UserRound size={20} />
                  </div>

                  <div>
                    <p className="text-xs font-bold text-slate-700">
                      No customer selected
                    </p>

                    <p className="mt-1 text-[10px] text-slate-400">
                      {customers.length === 0
                        ? "No approved and active customers are available."
                        : "Search above to choose a customer for this adjustment."}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-slate-100" />

            {/* ADJUSTMENT MODE */}

            <div className="space-y-5 p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                  <Coins size={15} />
                </div>

                <h4 className="text-sm font-extrabold text-slate-800">
                  02. Configure Adjustment
                </h4>
              </div>

              {/* MODE CARDS */}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => handleModeChange("add")}
                  className={`relative flex items-center gap-4 rounded-2xl border p-4 text-left transition-all duration-200 ${
                    mode === "add"
                      ? "border-emerald-300 bg-emerald-50/80 shadow-[0_4px_16px_rgba(16,185,129,0.08)] ring-2 ring-emerald-100"
                      : "border-slate-200 bg-white hover:border-emerald-200 hover:bg-emerald-50/30"
                  }`}
                >
                  <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                    mode === "add"
                      ? "bg-emerald-500 text-white"
                      : "bg-emerald-50 text-emerald-600"
                  }`}>
                    <TrendingUp size={22} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-extrabold ${
                      mode === "add"
                        ? "text-emerald-800"
                        : "text-slate-700"
                    }`}>
                      Add Points
                    </p>

                    <p className="mt-1 text-[10px] leading-4 text-slate-400">
                      Reward a customer with additional points.
                    </p>
                  </div>

                  {mode === "add" && (
                    <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white">
                      <Check size={12} />
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleModeChange("deduct")}
                  className={`relative flex items-center gap-4 rounded-2xl border p-4 text-left transition-all duration-200 ${
                    mode === "deduct"
                      ? "border-rose-300 bg-rose-50/80 shadow-[0_4px_16px_rgba(244,63,94,0.07)] ring-2 ring-rose-100"
                      : "border-slate-200 bg-white hover:border-rose-200 hover:bg-rose-50/30"
                  }`}
                >
                  <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                    mode === "deduct"
                      ? "bg-rose-500 text-white"
                      : "bg-rose-50 text-rose-600"
                  }`}>
                    <TrendingDown size={22} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-extrabold ${
                      mode === "deduct"
                        ? "text-rose-800"
                        : "text-slate-700"
                    }`}>
                      Deduct Points
                    </p>

                    <p className="mt-1 text-[10px] leading-4 text-slate-400">
                      Remove points from a customer's balance.
                    </p>
                  </div>

                  {mode === "deduct" && (
                    <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-white">
                      <Check size={12} />
                    </span>
                  )}
                </button>
              </div>

              {/* POINT INPUT */}

              <div className="rounded-2xl border border-slate-200 bg-[#FAFBFD] p-4 sm:p-5">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <label
                      htmlFor="adjustmentPointsInput"
                      className="text-xs font-extrabold text-slate-700"
                    >
                      Adjustment Amount
                    </label>

                    <p className="mt-1 text-[10px] text-slate-400">
                      Enter the number of loyalty points.
                    </p>
                  </div>

                  <span className={`inline-flex items-center gap-1.5 self-start rounded-lg px-2.5 py-1.5 text-[10px] font-bold ${
                    mode === "add"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-rose-50 text-rose-700"
                  }`}>
                    {mode === "add" ? (
                      <ArrowUpRight size={13} />
                    ) : (
                      <ArrowDownLeft size={13} />
                    )}
                    {mode === "add" ? "Positive adjustment" : "Negative adjustment"}
                  </span>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleStepPoints(-10)}
                    aria-label="Decrease points"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-[#101C45] hover:bg-blue-50 hover:text-[#101C45]"
                  >
                    <Minus size={18} />
                  </button>

                  <div className="relative w-full max-w-[190px] flex-1">
                    <input
                      id="adjustmentPointsInput"
                      type="number"
                      min="1"
                      step="1"
                      value={pointsInput}
                      onChange={(event) => {
                        setErrorMsg("");
                        setPointsInput(event.target.value);
                      }}
                      aria-label="Adjustment points amount"
                      className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 pr-16 text-center text-xl font-extrabold text-[#101C45] outline-none transition focus:border-[#101C45] focus:ring-4 focus:ring-blue-50"
                    />

                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">
                      POINTS
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleStepPoints(10)}
                    aria-label="Increase points"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-[#101C45] hover:bg-blue-50 hover:text-[#101C45]"
                  >
                    <Plus size={18} />
                  </button>
                </div>

                {/* QUICK AMOUNTS */}

                <div className="mt-4">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Quick select
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {QUICK_AMOUNTS.map((amount) => (
                      <button
                        key={amount}
                        type="button"
                        onClick={() => handleQuickAmount(amount)}
                        className={`rounded-lg border px-3.5 py-2 text-xs font-bold transition ${
                          Number(pointsInput) === amount
                            ? mode === "add"
                              ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                              : "border-rose-300 bg-rose-50 text-rose-700"
                            : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-[#101C45]"
                        }`}
                      >
                        {formatNumber(amount)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* BALANCE PREVIEW */}

              <div className={`relative overflow-hidden rounded-2xl border p-5 ${
                mode === "add"
                  ? "border-emerald-100 bg-gradient-to-r from-emerald-50 to-white"
                  : "border-rose-100 bg-gradient-to-r from-rose-50 to-white"
              }`}>
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex items-center gap-2">
                      <Activity
                        size={16}
                        className={mode === "add" ? "text-emerald-600" : "text-rose-600"}
                      />

                      <p className="text-xs font-extrabold text-slate-700">
                        Live Balance Preview
                      </p>
                    </div>

                    <p className="mt-1 text-[10px] text-slate-400">
                      Estimated balance after successful adjustment.
                    </p>

                    {selectedCustomer && (
                      <p className="mt-3 text-[11px] font-semibold text-slate-500">
                        {formatNumber(currentBalance)}{" "}
                        {mode === "add" ? "+" : "−"}{" "}
                        {formatNumber(numericPoints || 0)} points
                      </p>
                    )}
                  </div>

                  <div className="sm:text-right">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      New Balance
                    </p>

                    <p className={`mt-1 text-3xl font-extrabold tracking-tight ${
                      previewBalance < 0 || isInsufficientBalance
                        ? "text-rose-600"
                        : mode === "add"
                          ? "text-emerald-700"
                          : "text-rose-700"
                    }`}>
                      {formatNumber(previewBalance)}
                    </p>

                    <p className="mt-1 text-[10px] font-semibold text-slate-400">
                      Loyalty Points
                    </p>
                  </div>
                </div>

                {isInsufficientBalance && (
                  <p className="mt-3 flex items-center gap-1.5 text-[11px] font-semibold text-rose-600">
                    <CircleAlert size={13} />
                    Deduction exceeds the customer's current balance.
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-slate-100" />

            {/* AUDIT REASON */}

            <div className="space-y-4 p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                  <FileText size={15} />
                </div>

                <h4 className="text-sm font-extrabold text-slate-800">
                  03. Audit Record
                </h4>
              </div>

              <div>
                <label
                  htmlFor="auditReasonInput"
                  className="mb-2 block text-xs font-bold text-slate-600"
                >
                  Reason for adjustment
                  <span className="ml-1 text-rose-500">*</span>
                </label>

                <textarea
                  id="auditReasonInput"
                  rows={4}
                  value={reason}
                  onChange={(event) => {
                    setErrorMsg("");
                    setReason(event.target.value);
                  }}
                  placeholder="Explain why this customer is receiving or losing loyalty points. This reason will be stored in the audit history..."
                  className="w-full resize-y rounded-xl border border-slate-200 bg-[#FAFBFD] p-4 text-sm leading-6 text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#101C45] focus:bg-white focus:ring-4 focus:ring-blue-50"
                />

                <div className="mt-2 flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-[10px] text-slate-400">
                    <ShieldCheck size={12} />
                    This reason will be recorded for auditing.
                  </p>

                  <span className="text-[10px] font-semibold text-slate-400">
                    {reason.length} characters
                  </span>
                </div>
              </div>
            </div>

            {/* ERROR */}

            {errorMsg && (
              <div className="mx-5 mb-5 flex items-start gap-3 rounded-xl border border-rose-100 bg-rose-50 p-4 sm:mx-6">
                <CircleAlert
                  size={18}
                  className="mt-0.5 shrink-0 text-rose-600"
                />

                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold text-rose-800">
                    Adjustment could not be completed
                  </p>

                  <p className="mt-1 text-xs leading-5 text-rose-700">
                    {errorMsg}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setErrorMsg("")}
                  className="rounded-lg p-1 text-rose-500 hover:bg-rose-100"
                  aria-label="Dismiss error"
                >
                  <X size={15} />
                </button>
              </div>
            )}

            {/* FORM ACTIONS */}

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-[#FAFBFD] p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <button
                type="button"
                onClick={handleReset}
                disabled={submitting}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-xs font-bold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
              >
                <RotateCcw size={14} />
                Reset Form
              </button>

              <button
                type="submit"
                disabled={
                  submitting ||
                  !selectedCustomer ||
                  customers.length === 0 ||
                  isInsufficientBalance
                }
                className={`inline-flex h-12 items-center justify-center gap-2 rounded-xl px-6 text-xs font-extrabold text-white shadow-lg transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  mode === "add"
                    ? "bg-emerald-600 shadow-emerald-900/10 hover:bg-emerald-700"
                    : "bg-rose-600 shadow-rose-900/10 hover:bg-rose-700"
                }`}
              >
                {submitting ? (
                  <LoaderCircle size={17} className="animate-spin" />
                ) : (
                  <Check size={17} />
                )}

                {submitting
                  ? "Processing Adjustment..."
                  : mode === "add"
                    ? "Confirm Points Addition"
                    : "Confirm Points Deduction"}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* ================================== */}
      {/* ADJUSTMENT HISTORY */}
      {/* ================================== */}

      <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_4px_20px_rgba(15,23,42,0.035)]">

        {/* HISTORY HEADER */}

        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101C45] text-white">
              <History size={20} />
            </div>

            <div>
              <h3 className="text-base font-extrabold text-[#101C45]">
                Adjustment History
              </h3>

              <p className="mt-1 text-[11px] text-slate-400">
                Complete record of previous manual point adjustments.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-2 text-[10px] font-bold text-slate-500">
              <Activity size={13} className="text-emerald-500" />
              {history.length} Records
            </span>

            <button
              type="button"
              onClick={loadHistory}
              disabled={historyLoading}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-[#101C45] hover:text-[#101C45] disabled:opacity-50"
              aria-label="Refresh adjustment history"
            >
              <RefreshCw
                size={15}
                className={historyLoading ? "animate-spin" : ""}
              />
            </button>
          </div>
        </div>

        {/* HISTORY CONTENT */}

        {historyLoading && history.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-14">
            <LoaderCircle
              size={26}
              className="animate-spin text-[#101C45]"
            />

            <p className="text-xs font-semibold text-slate-500">
              Loading adjustment history...
            </p>
          </div>
        ) : history.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-14 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <History size={29} />
            </div>

            <h4 className="mt-4 text-sm font-extrabold text-slate-700">
              No adjustment history yet
            </h4>

            <p className="mt-1 max-w-sm text-xs leading-5 text-slate-400">
              Once manual loyalty adjustments are completed, their
              records will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-[#F8FAFD]">
                  <th className="px-5 py-4 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Customer
                  </th>

                  <th className="px-5 py-4 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Adjustment
                  </th>

                  <th className="px-5 py-4 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Points
                  </th>

                  <th className="px-5 py-4 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Reason
                  </th>

                  <th className="px-5 py-4 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Date & Time
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {history.map((transaction) => {
                  const customer = transaction.walletId?.customerId;
                  const points = Number(transaction.points || 0);
                  const added = points > 0;

                  return (
                    <tr
                      key={transaction._id}
                      className="group transition-colors hover:bg-[#F8FAFD]"
                    >
                      {/* CUSTOMER */}

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-100 to-indigo-100 text-xs font-extrabold text-[#101C45]">
                            {getInitials(customer?.name)}
                          </div>

                          <div>
                            <p className="text-xs font-extrabold text-slate-800">
                              {customer?.name || "Customer"}
                            </p>

                            <p className="mt-1 text-[10px] text-slate-400">
                              {customer?.phone || "Phone unavailable"}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* ADJUSTMENT */}

                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] font-bold ${
                          added
                            ? "border-emerald-100 bg-emerald-50 text-emerald-700"
                            : "border-rose-100 bg-rose-50 text-rose-700"
                        }`}>
                          {added ? (
                            <ArrowUpRight size={12} />
                          ) : (
                            <ArrowDownLeft size={12} />
                          )}

                          {added ? "Added" : "Deducted"}
                        </span>
                      </td>

                      {/* POINTS */}

                      <td className="px-5 py-4">
                        <p className={`text-sm font-extrabold ${
                          added ? "text-emerald-700" : "text-rose-700"
                        }`}>
                          {added ? "+" : ""}
                          {formatNumber(points)}
                        </p>

                        <p className="mt-0.5 text-[9px] font-semibold text-slate-400">
                          Loyalty Points
                        </p>
                      </td>

                      {/* REASON */}

                      <td className="max-w-[250px] px-5 py-4">
                        <div className="flex items-start gap-2">
                          <FileText
                            size={14}
                            className="mt-0.5 shrink-0 text-slate-400"
                          />

                          <p className="break-words text-xs leading-5 text-slate-600">
                            {transaction.description || "No reason provided"}
                          </p>
                        </div>
                      </td>

                      {/* DATE */}

                      <td className="whitespace-nowrap px-5 py-4">
                        <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                          <Clock3 size={14} className="text-slate-400" />
                          {formatDate(transaction.createdAt)}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* HISTORY FOOTER */}

        {history.length > 0 && (
          <div className="flex flex-col gap-2 border-t border-slate-100 bg-[#FAFBFD] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="text-[10px] font-semibold text-slate-400">
              Showing {history.length} manual adjustment records
            </p>

            <div className="flex flex-wrap items-center gap-4 text-[10px] font-bold">
              <span className="flex items-center gap-1.5 text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Added: {formatNumber(historySummary.added)}
              </span>

              <span className="flex items-center gap-1.5 text-rose-700">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                Deducted: {formatNumber(historySummary.deducted)}
              </span>
            </div>
          </div>
        )}
      </section>

      {/* ================================== */}
      {/* SECURITY FOOTER */}
      {/* ================================== */}

      <div className="flex flex-col items-center justify-between gap-2 pb-2 sm:flex-row">
        <p className="text-[10px] font-semibold tracking-wide text-slate-400">
          SEATSIP · CENTRALIZED LOYALTY MANAGEMENT
        </p>

        <p className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-400">
          <ShieldCheck size={12} className="text-emerald-500" />
          Every adjustment is recorded for auditing.
        </p>
      </div>
    </div>
  );
}
