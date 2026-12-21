
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import AdminSidebar from "../../Components/Admin/AdminSidebar";
import api from "../../services/api";

import {
  Search,
  Menu,
  RefreshCw,
  ArrowUpRight,
  ArrowDownLeft,
  History,
  CircleAlert,
  Coins,
  Store,
  UserRound,
  CalendarDays,
  X,
  SlidersHorizontal,
  FileText,
  ShieldCheck,
  TrendingUp,
  Wallet,
  Activity,
  Sparkles,
  ArrowRight,
  Filter,
  CircleDollarSign,
  Clock3,
  BadgeCheck,
  RotateCcw,
  ChevronRight,
} from "lucide-react";

// ========================================
// CONSTANTS
// ========================================

const FILTERS = [
  "All Transactions",
  "Earned",
  "Redeemed",
  "Manual Adjustment",
];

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

const formatNumber = (value) =>
  Number(value || 0).toLocaleString("en-IN");

const getTransactionType = (transaction) => {
  switch (transaction.transactionType) {
    case "Earn":
      return "Earned";
    case "Redeem":
      return "Redeemed";
    case "ManualAdjustment":
      return "Manual Adjustment";
    default:
      return transaction.transactionType || "Unknown";
  }
};

const getCustomer = (transaction) =>
  transaction.walletId?.customerId || {};

const getCafeName = (transaction) =>
  transaction.cafeId?.cafeName || "Platform";

const getAdminName = (transaction) =>
  transaction.adminId?.name || "System";

const getTransactionReason = (transaction) => {
  const description = transaction.description?.trim();

  if (!description) return "No description provided";

  if (transaction.transactionType === "ManualAdjustment") {
    const match = description.match(/Reason:\s*(.*)$/i);
    return match?.[1]?.trim() || description;
  }

  return description;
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
// SUMMARY CARD
// ========================================

const SummaryCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  theme,
  trend,
}) => {
  const themes = {
    navy: {
      icon: "bg-[#101C45] text-white",
      glow: "bg-blue-100",
      accent: "text-[#101C45]",
    },
    green: {
      icon: "bg-emerald-500 text-white",
      glow: "bg-emerald-100",
      accent: "text-emerald-700",
    },
    orange: {
      icon: "bg-[#F46B0A] text-white",
      glow: "bg-orange-100",
      accent: "text-orange-700",
    },
    red: {
      icon: "bg-rose-500 text-white",
      glow: "bg-rose-100",
      accent: "text-rose-700",
    },
    purple: {
      icon: "bg-violet-500 text-white",
      glow: "bg-violet-100",
      accent: "text-violet-700",
    },
  };

  const selectedTheme = themes[theme] || themes.navy;

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_14px_rgba(15,23,42,0.035)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_30px_rgba(15,23,42,0.08)]">
      <div
        className={`absolute -right-8 -top-8 h-28 w-28 rounded-full ${selectedTheme.glow} opacity-50 blur-2xl transition-transform duration-500 group-hover:scale-150`}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] font-semibold tracking-wide text-slate-500">
            {title}
          </p>

          <h3 className={`mt-3 text-2xl font-extrabold tracking-tight ${selectedTheme.accent}`}>
            {formatNumber(value)}
          </h3>

          <p className="mt-2 text-[11px] font-medium text-slate-400">
            {subtitle}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-sm ${selectedTheme.icon}`}
        >
          <Icon size={20} strokeWidth={2.2} />
        </div>
      </div>

      {trend && (
        <div className="relative mt-4 flex items-center gap-1.5 border-t border-slate-100 pt-3">
          <Activity size={13} className="text-slate-400" />
          <span className="text-[10px] font-semibold text-slate-400">
            {trend}
          </span>
        </div>
      )}
    </div>
  );
};

// ========================================
// TRANSACTION TYPE BADGE
// ========================================

const TransactionBadge = ({ type }) => {
  const styles = {
    Earned: {
      className: "border-emerald-100 bg-emerald-50 text-emerald-700",
      icon: ArrowUpRight,
    },
    Redeemed: {
      className: "border-orange-100 bg-orange-50 text-orange-700",
      icon: ArrowDownLeft,
    },
    "Manual Adjustment": {
      className: "border-violet-100 bg-violet-50 text-violet-700",
      icon: SlidersHorizontal,
    },
  };

  const selected = styles[type] || {
    className: "border-slate-200 bg-slate-50 text-slate-600",
    icon: Activity,
  };

  const Icon = selected.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px] font-bold ${selected.className}`}
    >
      <Icon size={13} strokeWidth={2.5} />
      {type}
    </span>
  );
};

// ========================================
// EMPTY STATE
// ========================================

const EmptyState = ({ searchTerm, activeFilter, error }) => (
  <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
    <div className="relative mb-5">
      <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-slate-100">
        <History size={34} className="text-slate-400" />
      </div>

      <span className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full border-4 border-white bg-orange-100 text-orange-600">
        <Search size={13} />
      </span>
    </div>

    <h3 className="text-base font-extrabold text-slate-800">
      {error ? "Transactions unavailable" : "No transactions found"}
    </h3>

    <p className="mt-2 max-w-sm text-sm leading-6 text-slate-400">
      {error
        ? "Check your connection and try loading the transactions again."
        : searchTerm || activeFilter !== "All Transactions"
          ? "We couldn't find any transactions matching your current search or filter."
          : "Your loyalty transaction history will appear here once activity is recorded."}
    </p>
  </div>
);

// ========================================
// MAIN COMPONENT
// ========================================

const LoyaltyTransactions = () => {
  const navigate = useNavigate();

  const [transactions, setTransactions] = useState([]);
  const [activeFilter, setActiveFilter] = useState("All Transactions");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // ========================================
  // NAVIGATION
  // ========================================

  const handleManualAdjustment = () => {
    navigate("/admin/loyalty-rules");
  };

  // ========================================
  // FETCH TRANSACTIONS
  // ========================================

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("adminToken");

      if (!token) {
        throw new Error(
          "Admin login session not found. Please log in again."
        );
      }

      const response = await api.get("/admin/loyalty-transactions", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setTransactions(
        Array.isArray(response.data?.data)
          ? response.data.data
          : []
      );
    } catch (err) {
      console.error("Loyalty transactions error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load loyalty transactions. Please try again."
      );

      setTransactions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  // ========================================
  // SEARCH AND FILTER
  // ========================================

  const filteredTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      const customer = getCustomer(transaction);
      const search = searchTerm.trim().toLowerCase();

      const searchableValues = [
        customer.name,
        customer.phone,
        customer._id,
        transaction._id,
        getCafeName(transaction),
        getAdminName(transaction),
        getTransactionReason(transaction),
        getTransactionType(transaction),
        transaction.points,
      ];

      const matchesSearch = searchableValues.some((value) =>
        String(value ?? "").toLowerCase().includes(search)
      );

      const matchesFilter =
        activeFilter === "All Transactions" ||
        getTransactionType(transaction) === activeFilter;

      return matchesSearch && matchesFilter;
    });
  }, [transactions, activeFilter, searchTerm]);

  // ========================================
  // SUMMARY CALCULATIONS
  // ========================================

  const summary = useMemo(() => {
    const earned = transactions
      .filter((item) => item.transactionType === "Earn")
      .reduce(
        (sum, item) => sum + Math.abs(Number(item.points || 0)),
        0
      );

    const redeemed = transactions
      .filter((item) => item.transactionType === "Redeem")
      .reduce(
        (sum, item) => sum + Math.abs(Number(item.points || 0)),
        0
      );

    const manualTransactions = transactions.filter(
      (item) => item.transactionType === "ManualAdjustment"
    );

    const manualAdded = manualTransactions
      .filter((item) => Number(item.points) > 0)
      .reduce((sum, item) => sum + Number(item.points), 0);

    const manualDeducted = manualTransactions
      .filter((item) => Number(item.points) < 0)
      .reduce((sum, item) => sum + Math.abs(Number(item.points)), 0);

    return {
      total: transactions.length,
      earned,
      redeemed,
      manualAdded,
      manualDeducted,
      manualCount: manualTransactions.length,
    };
  }, [transactions]);

  // ========================================
  // SUMMARY CARDS
  // ========================================

  const summaryCards = [
    {
      title: "Total Transactions",
      value: summary.total,
      subtitle: "All recorded transactions",
      icon: History,
      theme: "navy",
      trend: "Platform-wide activity",
    },
    {
      title: "Points Earned",
      value: summary.earned,
      subtitle: "Customer reward points",
      icon: TrendingUp,
      theme: "green",
      trend: "From eligible orders",
    },
    {
      title: "Points Redeemed",
      value: summary.redeemed,
      subtitle: "Points used by customers",
      icon: Wallet,
      theme: "orange",
      trend: "Reward redemptions",
    },
    {
      title: "Manual Points Added",
      value: summary.manualAdded,
      subtitle: "Admin point additions",
      icon: ArrowUpRight,
      theme: "purple",
      trend: "Positive adjustments",
    },
    {
      title: "Manual Points Deducted",
      value: summary.manualDeducted,
      subtitle: "Admin point deductions",
      icon: ArrowDownLeft,
      theme: "red",
      trend: "Negative adjustments",
    },
  ];

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="min-h-screen w-full bg-[#F4F6FB] text-slate-800">
      <AdminSidebar
        sidebarOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="min-h-screen min-w-0 transition-all duration-300 lg:ml-64">

        {/* HEADER */}

        <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu size={21} />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-extrabold text-[#101C45] sm:text-base">
                  Loyalty Transactions
                </span>

                <span className="hidden items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700 sm:inline-flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Live Data
                </span>
              </div>

              <p className="hidden text-[11px] text-slate-400 sm:block">
                Admin / Loyalty / Transactions
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 sm:flex">
              <ShieldCheck size={15} className="text-emerald-600" />
              <span className="text-[11px] font-semibold text-slate-500">
                Admin Workspace
              </span>
            </div>

            <button
              type="button"
              onClick={fetchTransactions}
              disabled={loading}
              className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-[#101C45] shadow-sm transition hover:border-[#101C45] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                size={15}
                className={loading ? "animate-spin" : ""}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </header>

        {/* MAIN CONTENT */}

        <main className="mx-auto w-full max-w-[1600px] space-y-7 p-4 sm:p-6 lg:p-8">

          {/* HERO HEADING */}

          <section className="relative overflow-hidden rounded-3xl bg-[#101C45] p-6 text-white shadow-[0_12px_35px_rgba(16,28,69,0.16)] sm:p-8">
            <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/[0.04]" />
            <div className="absolute -bottom-32 right-44 h-64 w-64 rounded-full bg-[#F46B0A]/20 blur-3xl" />
            <div className="absolute right-10 top-8 hidden h-28 w-28 items-center justify-center rounded-3xl border border-white/10 bg-white/[0.06] backdrop-blur-sm lg:flex">
              <Coins size={54} className="text-orange-300" strokeWidth={1.3} />
            </div>

            <div className="relative z-10 max-w-3xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5">
                <Sparkles size={13} className="text-orange-300" />
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-100">
                  Central Loyalty Management
                </span>
              </div>

              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-[34px]">
                Loyalty Transactions
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-6 text-blue-100/75">
                Every point tells a story. Monitor customer rewards, track
                redemptions, and review manual adjustments across your
                entire SeatSip network.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleManualAdjustment}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#F46B0A] px-4 text-xs font-bold text-white shadow-lg shadow-orange-950/20 transition hover:bg-orange-600"
                >
                  <SlidersHorizontal size={15} />
                  Manual Adjustment
                  <ArrowRight size={14} />
                </button>

                <div className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.08] px-4 text-xs font-semibold text-blue-50">
                  <Activity size={15} className="text-emerald-300" />
                  {summary.total.toLocaleString("en-IN")} recorded activities
                </div>
              </div>
            </div>
          </section>

          {/* SUMMARY SECTION */}

          <section>
            <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <div className="h-5 w-1 rounded-full bg-[#F46B0A]" />
                  <h2 className="text-base font-extrabold text-[#101C45]">
                    Loyalty Overview
                  </h2>
                </div>

                <p className="mt-1 text-xs text-slate-400">
                  A complete snapshot of your platform's reward activity.
                </p>
              </div>

              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                All-time summary
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
              {summaryCards.map((card) => (
                <SummaryCard key={card.title} {...card} />
              ))}
            </div>
          </section>

          {/* TRANSACTION HISTORY */}

          <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_4px_20px_rgba(15,23,42,0.035)]">

            {/* SECTION HEADER */}

            <div className="border-b border-slate-100 p-5 sm:p-6">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#101C45] text-white">
                      <History size={18} />
                    </div>

                    <div>
                      <h2 className="text-base font-extrabold text-[#101C45]">
                        Transaction History
                      </h2>

                      <p className="mt-0.5 text-[11px] text-slate-400">
                        Search, filter and review loyalty activity.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-500">
                    <Activity size={13} className="text-emerald-500" />
                    {filteredTransactions.length} results
                  </span>

                  {(searchTerm || activeFilter !== "All Transactions") && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchTerm("");
                        setActiveFilter("All Transactions");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-bold text-slate-500 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-600"
                    >
                      <RotateCcw size={12} />
                      Clear filters
                    </button>
                  )}
                </div>
              </div>

              {/* SEARCH */}

              <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center">
                <div className="relative flex-1">
                  <Search
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="transaction-search"
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search customer, phone, shop, admin, transaction ID or reason..."
                    className="h-12 w-full rounded-xl border border-slate-200 bg-[#F8FAFD] pl-11 pr-11 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#101C45] focus:bg-white focus:ring-4 focus:ring-blue-50"
                  />

                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                      aria-label="Clear search"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                  <Filter size={15} />
                  Filter by type
                </div>
              </div>

              {/* FILTER TABS */}

              <div className="mt-4 flex flex-wrap gap-2">
                {FILTERS.map((filter) => {
                  const isActive = activeFilter === filter;

                  const count =
                    filter === "All Transactions"
                      ? transactions.length
                      : transactions.filter(
                          (item) => getTransactionType(item) === filter
                        ).length;

                  return (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setActiveFilter(filter)}
                      className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-[11px] font-bold transition-all duration-200 sm:text-xs ${
                        isActive
                          ? "border-[#101C45] bg-[#101C45] text-white shadow-md shadow-blue-950/10"
                          : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:bg-slate-50 hover:text-[#101C45]"
                      }`}
                    >
                      {filter}
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                          isActive
                            ? "bg-white/15 text-white"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ERROR MESSAGE */}

            {error && (
              <div className="mx-5 mt-5 flex items-start gap-3 rounded-2xl border border-rose-100 bg-rose-50 p-4 sm:mx-6">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                  <CircleAlert size={18} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-rose-800">
                    Unable to load transactions
                  </p>

                  <p className="mt-1 text-xs leading-5 text-rose-600">
                    {error}
                  </p>

                  <button
                    type="button"
                    onClick={fetchTransactions}
                    disabled={loading}
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 underline underline-offset-2 disabled:opacity-50"
                  >
                    <RefreshCw
                      size={12}
                      className={loading ? "animate-spin" : ""}
                    />
                    Try again
                  </button>
                </div>
              </div>
            )}

            {/* TABLE */}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[1150px] border-collapse text-left">
                <thead>
                  <tr className="border-y border-slate-100 bg-[#F8FAFD]">
                    <th className="px-5 py-4 text-[10px] font-extrabold uppercase tracking-[0.1em] text-slate-400">
                      Date & Time
                    </th>

                    <th className="px-5 py-4 text-[10px] font-extrabold uppercase tracking-[0.1em] text-slate-400">
                      Customer
                    </th>

                    <th className="px-5 py-4 text-[10px] font-extrabold uppercase tracking-[0.1em] text-slate-400">
                      Shop
                    </th>

                    <th className="px-5 py-4 text-[10px] font-extrabold uppercase tracking-[0.1em] text-slate-400">
                      Points
                    </th>

                    <th className="px-5 py-4 text-[10px] font-extrabold uppercase tracking-[0.1em] text-slate-400">
                      Transaction Type
                    </th>

                    <th className="px-5 py-4 text-[10px] font-extrabold uppercase tracking-[0.1em] text-slate-400">
                      Admin
                    </th>

                    <th className="px-5 py-4 text-[10px] font-extrabold uppercase tracking-[0.1em] text-slate-400">
                      Reason / Description
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan="7" className="px-5 py-20 text-center">
                        <div className="mx-auto flex max-w-xs flex-col items-center">
                          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50">
                            <RefreshCw
                              size={25}
                              className="animate-spin text-[#101C45]"
                            />
                          </div>

                          <p className="mt-4 text-sm font-bold text-slate-700">
                            Loading transaction history
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            Fetching the latest loyalty activity...
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : filteredTransactions.length === 0 ? (
                    <tr>
                      <td colSpan="7">
                        <EmptyState
                          searchTerm={searchTerm}
                          activeFilter={activeFilter}
                          error={error}
                        />
                      </td>
                    </tr>
                  ) : (
                    filteredTransactions.map((transaction) => {
                      const customer = getCustomer(transaction);
                      const type = getTransactionType(transaction);
                      const points = Number(transaction.points || 0);
                      const reason = getTransactionReason(transaction);
                      const isNegative = points < 0;

                      return (
                        <tr
                          key={transaction._id}
                          className="group transition-colors duration-200 hover:bg-[#F8FAFD]"
                        >
                          {/* DATE */}

                          <td className="whitespace-nowrap px-5 py-5">
                            <div className="flex items-start gap-2.5">
                              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition group-hover:bg-blue-50 group-hover:text-[#101C45]">
                                <CalendarDays size={15} />
                              </div>

                              <div>
                                <p className="text-xs font-bold text-slate-700">
                                  {transaction.createdAt
                                    ? new Date(transaction.createdAt).toLocaleDateString(
                                        "en-IN",
                                        {
                                          day: "2-digit",
                                          month: "short",
                                          year: "numeric",
                                        }
                                      )
                                    : "—"}
                                </p>

                                <p className="mt-1 flex items-center gap-1 text-[10px] text-slate-400">
                                  <Clock3 size={11} />
                                  {transaction.createdAt
                                    ? new Date(transaction.createdAt).toLocaleTimeString(
                                        "en-IN",
                                        {
                                          hour: "2-digit",
                                          minute: "2-digit",
                                          hour12: true,
                                        }
                                      )
                                    : "Time unavailable"}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* CUSTOMER */}

                          <td className="px-5 py-5">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-100 to-indigo-100 text-xs font-extrabold text-[#101C45] ring-2 ring-white">
                                {getInitials(customer.name)}
                              </div>

                              <div className="min-w-0">
                                <p className="max-w-[180px] truncate text-xs font-extrabold text-slate-800">
                                  {customer.name || "Unknown Customer"}
                                </p>

                                <p className="mt-1 text-[11px] text-slate-500">
                                  {customer.phone || "Phone unavailable"}
                                </p>

                                <p
                                  className="mt-1 max-w-[170px] truncate text-[9px] font-medium text-slate-400"
                                  title={customer._id || ""}
                                >
                                  ID: {customer._id || "—"}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* SHOP */}

                          <td className="px-5 py-5">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                                <Store size={15} />
                              </div>

                              <div>
                                <p className="max-w-[155px] truncate text-xs font-bold text-slate-700">
                                  {getCafeName(transaction)}
                                </p>

                                <p className="mt-1 text-[10px] text-slate-400">
                                  Transaction location
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* POINTS */}

                          <td className="whitespace-nowrap px-5 py-5">
                            <div
                              className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 ${
                                isNegative
                                  ? "bg-orange-50"
                                  : "bg-emerald-50"
                              }`}
                            >
                              <div
                                className={`flex h-6 w-6 items-center justify-center rounded-lg ${
                                  isNegative
                                    ? "bg-orange-100 text-orange-600"
                                    : "bg-emerald-100 text-emerald-600"
                                }`}
                              >
                                {isNegative ? (
                                  <ArrowDownLeft size={14} />
                                ) : (
                                  <ArrowUpRight size={14} />
                                )}
                              </div>

                              <div>
                                <p
                                  className={`text-sm font-extrabold ${
                                    isNegative
                                      ? "text-orange-700"
                                      : "text-emerald-700"
                                  }`}
                                >
                                  {points > 0 ? "+" : ""}
                                  {formatNumber(points)}
                                </p>

                                <p className="text-[9px] font-semibold text-slate-400">
                                  Points
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* TYPE */}

                          <td className="px-5 py-5">
                            <TransactionBadge type={type} />
                          </td>

                          {/* ADMIN */}

                          <td className="px-5 py-5">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                                <ShieldCheck size={15} />
                              </div>

                              <div>
                                <p className="max-w-[125px] truncate text-xs font-bold text-slate-700">
                                  {getAdminName(transaction)}
                                </p>

                                <p className="mt-1 text-[10px] text-slate-400">
                                  Recorded by
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* REASON */}

                          <td className="max-w-[260px] px-5 py-5">
                            <div className="flex items-start gap-2.5">
                              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                                <FileText size={14} />
                              </div>

                              <div className="min-w-0">
                                <p
                                  className="line-clamp-2 break-words text-xs font-medium leading-5 text-slate-600"
                                  title={reason}
                                >
                                  {reason}
                                </p>

                                <p className="mt-1 text-[9px] font-medium text-slate-400">
                                  Transaction reference
                                </p>
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* TABLE FOOTER */}

            {!loading && filteredTransactions.length > 0 && (
              <div className="flex flex-col gap-3 border-t border-slate-100 bg-[#FAFBFD] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <BadgeCheck size={15} />
                  </div>

                  <p className="text-[11px] font-semibold text-slate-500">
                    Showing{" "}
                    <span className="font-extrabold text-[#101C45]">
                      {filteredTransactions.length}
                    </span>{" "}
                    of{" "}
                    <span className="font-extrabold text-[#101C45]">
                      {transactions.length}
                    </span>{" "}
                    transactions
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-[10px] font-semibold text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    Earned
                  </span>

                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-orange-500" />
                    Redeemed
                  </span>

                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-violet-500" />
                    Manual
                  </span>

                  <span className="h-4 w-px bg-slate-200" />

                  <span>
                    Manual adjustments:{" "}
                    <span className="font-extrabold text-slate-600">
                      {summary.manualCount}
                    </span>
                  </span>
                </div>
              </div>
            )}
          </section>

          {/* FOOTER */}

          <footer className="flex flex-col items-center justify-between gap-2 pb-3 text-center sm:flex-row sm:text-left">
            <p className="text-[10px] font-medium tracking-wide text-slate-400">
              SEATSIP ADMIN PANEL · CENTRALIZED LOYALTY MANAGEMENT
            </p>

            <p className="flex items-center gap-1.5 text-[10px] font-medium text-slate-400">
              <ShieldCheck size={12} className="text-emerald-500" />
              Secure platform activity
            </p>
          </footer>
        </main>
      </div>
    </div>
  );
};

export default LoyaltyTransactions;
