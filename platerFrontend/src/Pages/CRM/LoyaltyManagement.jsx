
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Menu,
  Bell,
  Search,
  RefreshCw,
  Coins,
  Users,
  Wallet,
  Plus,
  Minus,
  X,
  CheckCircle2,
  AlertCircle,
  Clock,
  Store,
  LoaderCircle,
  ArrowUpCircle,
  ArrowDownCircle,
  Sparkles,
  TrendingUp,
  ChevronRight,
  ShieldCheck,
  Phone,
  History,
  Gift,
  CircleDollarSign,
  ArrowRight,
  UserRound,
} from "lucide-react";

import CRMSidebar from "../../Components/CRM/CRMSidebar";
import api from "../../services/api";

// ========================================
// HELPERS
// ========================================

const getToken = () =>
  sessionStorage.getItem("platerCRMToken");

const getCafeId = (cafe) => {
  if (!cafe) return "";

  return String(
    cafe.cafeId?._id ||
    cafe.cafeId?.id ||
    cafe.cafeId ||
    cafe._id ||
    ""
  );
};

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
  });
};

const formatAction = (transaction) => {
  const value =
    transaction.adjustmentType ||
    transaction.action ||
    transaction.description ||
    "";

  const normalized = String(value).toUpperCase();

  if (normalized.includes("ADD")) return "Points Added";
  if (normalized.includes("DEDUCT")) return "Points Deducted";

  return "Manual Adjustment";
};

const formatPoints = (points) =>
  Number(points || 0).toLocaleString("en-IN");

// ========================================
// STAT CARD
// ========================================

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  iconStyle,
  loading,
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">

      <div className="absolute -right-7 -top-7 h-24 w-24 rounded-full bg-slate-50 transition group-hover:scale-150" />

      <div className="relative flex items-start justify-between gap-3">

        <div>
          <p className="text-sm font-semibold text-slate-500">
            {title}
          </p>

          <p className="mt-3 text-3xl font-black tracking-tight text-[#03114C]">
            {loading ? "—" : value}
          </p>

          <p className="mt-1.5 text-xs font-medium text-slate-400">
            {description}
          </p>
        </div>

        <div className={`rounded-2xl p-3.5 ${iconStyle}`}>
          <Icon size={23} strokeWidth={2} />
        </div>

      </div>
    </div>
  );
}

// ========================================
// CUSTOMER AVATAR
// ========================================

function CustomerAvatar({ name, size = "large" }) {
  const dimensions =
    size === "small" ? "h-11 w-11" : "h-14 w-14";

  return (
    <div
      className={`${dimensions} flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#E0E7FF] to-[#CBD5E1] text-lg font-black text-[#03114C] shadow-sm`}
    >
      {name?.charAt(0)?.toUpperCase() || "C"}
    </div>
  );
}

// ========================================
// TRANSACTION BADGE
// ========================================

function TransactionBadge({ action }) {
  const isAddition = action === "Points Added";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold ${
        isAddition
          ? "bg-emerald-50 text-emerald-700"
          : "bg-rose-50 text-rose-700"
      }`}
    >
      {isAddition ? (
        <ArrowUpCircle size={14} />
      ) : (
        <ArrowDownCircle size={14} />
      )}

      {action}
    </span>
  );
}

// ========================================
// MAIN COMPONENT
// ========================================

export default function LoyaltyManagement() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [customers, setCustomers] = useState([]);
  const [history, setHistory] = useState([]);
  const [assignedCafes, setAssignedCafes] = useState([]);

  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const [showAdjustmentModal, setShowAdjustmentModal] =
    useState(false);

  const [adjustmentType, setAdjustmentType] =
    useState("ADD_POINTS");

  const [selectedCafeId, setSelectedCafeId] = useState("");
  const [points, setPoints] = useState("");
  const [reason, setReason] = useState("");

  const [submitting, setSubmitting] = useState(false);

  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // ========================================
  // AUTH CONFIG
  // ========================================

  const getAuthConfig = () => {
    const token = getToken();

    return {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    };
  };

  // ========================================
  // FETCH CUSTOMERS
  // ========================================

  const fetchCustomers = useCallback(async () => {
    const token = getToken();

    if (!token) {
      throw new Error(
        "Your CRM session has expired. Please log in again."
      );
    }

    const response = await api.get(
      "/crm/loyalty/customers",
      getAuthConfig()
    );

    if (response.data.success) {
      setCustomers(response.data.data || []);
    } else {
      throw new Error(
        response.data.message ||
        "Unable to load loyalty customers."
      );
    }
  }, []);

  // ========================================
  // FETCH HISTORY
  // ========================================

  const fetchHistory = useCallback(async () => {
    setHistoryLoading(true);

    try {
      const response = await api.get(
        "/crm/loyalty/history",
        getAuthConfig()
      );

      if (response.data.success) {
        setHistory(response.data.data || []);
      } else {
        throw new Error(
          response.data.message ||
          "Unable to load adjustment history."
        );
      }
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  // ========================================
  // INITIAL DATA
  // ========================================

  const loadPageData = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");

    try {
      const storedCafes = JSON.parse(
        sessionStorage.getItem(
          "platerCRMAssignedCafes"
        ) || "[]"
      );

      setAssignedCafes(
        Array.isArray(storedCafes) ? storedCafes : []
      );

      const results = await Promise.allSettled([
        fetchCustomers(),
        fetchHistory(),
      ]);

      const failedResult = results.find(
        (result) => result.status === "rejected"
      );

      if (failedResult) {
        throw failedResult.reason;
      }
    } catch (error) {
      console.error("Loyalty Management Error:", error);

      setErrorMessage(
        error.response?.data?.message ||
        error.message ||
        "Unable to load loyalty management data."
      );
    } finally {
      setLoading(false);
    }
  }, [fetchCustomers, fetchHistory]);

  useEffect(() => {
    loadPageData();
  }, [loadPageData]);

  // ========================================
  // REFRESH
  // ========================================

  const handleRefresh = async () => {
    setRefreshing(true);
    setSuccessMessage("");
    setErrorMessage("");

    try {
      const results = await Promise.allSettled([
        fetchCustomers(),
        fetchHistory(),
      ]);

      const failedResult = results.find(
        (result) => result.status === "rejected"
      );

      if (failedResult) {
        throw failedResult.reason;
      }
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
        error.message ||
        "Unable to refresh loyalty data."
      );
    } finally {
      setRefreshing(false);
    }
  };

  // ========================================
  // FILTER CUSTOMERS
  // ========================================

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return customers.filter((customer) => {
      const matchesSearch =
        !query ||
        String(customer.name || "")
          .toLowerCase()
          .includes(query) ||
        String(customer.phone || "")
          .toLowerCase()
          .includes(query);

      const matchesFilter =
        activeFilter === "All" ||
        (activeFilter === "With Points" &&
          Number(customer.currentPoints || 0) > 0) ||
        (activeFilter === "Zero Balance" &&
          Number(customer.currentPoints || 0) === 0);

      return matchesSearch && matchesFilter;
    });
  }, [customers, search, activeFilter]);

  // ========================================
  // CUSTOMER CAFES
  // ========================================

  const getCustomerCafes = (customer) => {
    if (!customer) return [];

    const customerCafeIds = (
      customer.cafeIds || []
    ).map((id) => String(id?._id || id?.id || id));

    return assignedCafes.filter((cafe) =>
      customerCafeIds.includes(getCafeId(cafe))
    );
  };

  // ========================================
  // OPEN ADJUSTMENT MODAL
  // ========================================

  const openAdjustmentModal = (customer, type) => {
    const eligibleCafes = getCustomerCafes(customer);

    setSelectedCustomer(customer);
    setAdjustmentType(type);

    setSelectedCafeId(
      eligibleCafes.length > 0
        ? getCafeId(eligibleCafes[0])
        : ""
    );

    setPoints("");
    setReason("");
    setErrorMessage("");
    setShowAdjustmentModal(true);
  };

  // ========================================
  // CLOSE MODAL
  // ========================================

  const closeAdjustmentModal = () => {
    if (submitting) return;

    setShowAdjustmentModal(false);
    setSelectedCustomer(null);
    setPoints("");
    setReason("");
    setSelectedCafeId("");
    setErrorMessage("");
  };

  // ========================================
  // SUBMIT ADJUSTMENT
  // ========================================

  const handleAdjustment = async (e) => {
    e.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    const numericPoints = Number(points);

    if (!selectedCustomer) {
      setErrorMessage("Please select a customer.");
      return;
    }

    if (!selectedCafeId) {
      setErrorMessage("Please select a cafe.");
      return;
    }

    if (
      !Number.isSafeInteger(numericPoints) ||
      numericPoints <= 0
    ) {
      setErrorMessage(
        "Enter a valid positive whole number of points."
      );
      return;
    }

    const currentBalance = Number(
      selectedCustomer.currentPoints || 0
    );

    if (
      adjustmentType === "DEDUCT_POINTS" &&
      numericPoints > currentBalance
    ) {
      setErrorMessage(
        "You cannot deduct more points than the available balance."
      );
      return;
    }

    if (!reason.trim()) {
      setErrorMessage(
        "Please enter a reason for this adjustment."
      );
      return;
    }

    if (reason.trim().length > 500) {
      setErrorMessage(
        "Reason cannot exceed 500 characters."
      );
      return;
    }

    const payload = {
      customerId: selectedCustomer.id,
      cafeId: selectedCafeId,
      action: adjustmentType,
      points: numericPoints,
      reason: reason.trim(),
    };

    try {
      setSubmitting(true);

      const response = await api.post(
        "/crm/loyalty/adjustments",
        payload,
        getAuthConfig()
      );

      if (!response.data.success) {
        throw new Error(
          response.data.message || "Adjustment failed."
        );
      }

      setShowAdjustmentModal(false);
      setSelectedCustomer(null);

      setPoints("");
      setReason("");
      setSelectedCafeId("");

      setSuccessMessage(
        response.data.message ||
        "Loyalty points adjusted successfully."
      );

      const results = await Promise.allSettled([
        fetchCustomers(),
        fetchHistory(),
      ]);

      if (
        results.some((result) => result.status === "rejected")
      ) {
        setErrorMessage(
          "Adjustment succeeded, but the latest data could not be refreshed. Please refresh the page."
        );
      }
    } catch (error) {
      console.error("Loyalty Adjustment Error:", error);

      setErrorMessage(
        error.response?.data?.message ||
        error.message ||
        "Unable to adjust loyalty points."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // ========================================
  // SUMMARY VALUES
  // ========================================

  const totalCustomers = customers.length;

  const totalPoints = customers.reduce(
    (total, customer) =>
      total + Number(customer.currentPoints || 0),
    0
  );

  const totalAdjustments = history.length;

  const customersWithPoints = customers.filter(
    (customer) => Number(customer.currentPoints || 0) > 0
  ).length;

  const totalAdded = history
    .filter(
      (transaction) =>
        formatAction(transaction) === "Points Added"
    )
    .reduce(
      (total, transaction) =>
        total + Number(transaction.points || 0),
      0
    );

  // ========================================
  // UI
  // ========================================

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F3F5FA] font-sans text-slate-900">

      {/* SIDEBAR */}

      <CRMSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="min-h-screen w-full lg:ml-64 lg:w-[calc(100%-16rem)]">

        {/* TOP NAVIGATION */}

        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-xl sm:px-6 lg:px-8">

          <div className="flex items-center gap-3">

            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="rounded-xl p-2 text-[#03114C] transition hover:bg-slate-100"
            >
              <Menu size={22} />
            </button>

            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-black tracking-tight text-[#03114C]">
                SeatSip
              </span>

              <span className="text-sm font-semibold text-slate-500">
                Partner
              </span>
            </div>

          </div>

          <div className="flex items-center gap-3 sm:gap-5">

            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing || loading}
              aria-label="Refresh loyalty data"
              className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
            >
              <RefreshCw
                size={19}
                className={
                  refreshing ? "animate-spin" : ""
                }
              />
            </button>

            <button
              type="button"
              aria-label="Notifications"
              className="relative rounded-xl p-2 text-slate-600 transition hover:bg-slate-100"
            >
              <Bell size={20} />

              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-orange-500 ring-2 ring-white" />
            </button>

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#03114C] text-white shadow-sm">
              <UserRound size={20} />
            </div>

          </div>

        </header>

        {/* MAIN */}

        <main className="mx-auto w-full max-w-[1550px] px-4 py-6 sm:px-6 lg:px-8 xl:px-10">

          {/* HERO */}

          <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#03114C] via-[#10245F] to-[#263E82] p-6 text-white shadow-xl sm:p-9">

            <div className="pointer-events-none absolute -right-16 -top-24 h-80 w-80 rounded-full border-[45px] border-white/[0.045]" />

            <div className="pointer-events-none absolute -bottom-36 right-36 h-72 w-72 rounded-full bg-orange-400/10 blur-3xl" />

            <div className="pointer-events-none absolute right-1/3 top-1/2 h-40 w-40 -translate-y-1/2 rounded-full bg-blue-300/10 blur-3xl" />

            <div className="relative z-10 flex flex-col justify-between gap-8 lg:flex-row lg:items-center">

              <div className="max-w-2xl">

                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-[10px] font-bold tracking-[0.18em] text-blue-100 backdrop-blur-sm">
                  <Sparkles
                    size={14}
                    className="text-orange-300"
                  />
                  CUSTOMER REWARDS ECOSYSTEM
                </div>

                <h1 className="text-3xl font-black tracking-tight sm:text-4xl lg:text-[42px]">
                  Loyalty Management
                </h1>

                <p className="mt-4 max-w-xl text-sm leading-7 text-blue-100/80 sm:text-base">
                  Reward customer loyalty, manage wallet balances,
                  and create memorable experiences with every visit.
                </p>

                <div className="mt-6 flex flex-wrap gap-3">

                  <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/10 px-3.5 py-2.5 text-xs font-semibold text-blue-50">
                    <ShieldCheck
                      size={16}
                      className="text-emerald-300"
                    />
                    Secure Adjustments
                  </div>

                  <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/10 px-3.5 py-2.5 text-xs font-semibold text-blue-50">
                    <Gift
                      size={16}
                      className="text-orange-300"
                    />
                    Customer Rewards
                  </div>

                </div>

              </div>

              {/* HERO WALLET */}

              <div className="relative w-full max-w-[340px] overflow-hidden rounded-3xl border border-white/20 bg-gradient-to-br from-white/15 to-white/[0.04] p-5 shadow-2xl backdrop-blur-xl">

                <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full border-[20px] border-white/[0.06]" />

                <div className="relative">

                  <div className="flex items-center justify-between">

                    <div className="rounded-xl bg-orange-400/20 p-3 text-orange-200">
                      <Wallet size={24} />
                    </div>

                    <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-[10px] font-bold text-emerald-200">
                      LIVE BALANCE
                    </span>

                  </div>

                  <p className="mt-6 text-xs font-semibold text-blue-100/70">
                    Total Customer Points
                  </p>

                  <p className="mt-1 text-4xl font-black tracking-tight">
                    {loading ? "—" : formatPoints(totalPoints)}
                  </p>

                  <div className="mt-5 flex items-center justify-between border-t border-white/15 pt-4">

                    <div>
                      <p className="text-[10px] text-blue-100/60">
                        Customers with points
                      </p>

                      <p className="mt-1 text-sm font-bold">
                        {loading ? "—" : customersWithPoints}
                      </p>
                    </div>

                    <div className="rounded-full bg-white/10 p-2.5">
                      <Coins
                        size={20}
                        className="text-orange-200"
                      />
                    </div>

                  </div>

                </div>

              </div>

            </div>

          </section>

          {/* ALERT MESSAGES */}

          {successMessage && (
            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 shadow-sm">

              <CheckCircle2
                size={19}
                className="mt-0.5 shrink-0"
              />

              <p className="flex-1 font-semibold">
                {successMessage}
              </p>

              <button
                type="button"
                onClick={() => setSuccessMessage("")}
                aria-label="Dismiss success message"
              >
                <X size={17} />
              </button>

            </div>
          )}

          {errorMessage && !showAdjustmentModal && (
            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 shadow-sm">

              <AlertCircle
                size={19}
                className="mt-0.5 shrink-0"
              />

              <p className="flex-1 font-semibold">
                {errorMessage}
              </p>

              <button
                type="button"
                onClick={() => setErrorMessage("")}
                aria-label="Dismiss error message"
              >
                <X size={17} />
              </button>

            </div>
          )}

          {/* STATISTICS */}

          <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <StatCard
              title="Loyalty Customers"
              value={totalCustomers}
              description="Eligible customer wallets"
              icon={Users}
              iconStyle="bg-blue-50 text-blue-700"
              loading={loading}
            />

            <StatCard
              title="Available Points"
              value={formatPoints(totalPoints)}
              description="Combined customer balance"
              icon={Wallet}
              iconStyle="bg-orange-50 text-orange-600"
              loading={loading}
            />

            <StatCard
              title="Manual Adjustments"
              value={totalAdjustments}
              description="Recorded transactions"
              icon={History}
              iconStyle="bg-violet-50 text-violet-700"
              loading={historyLoading}
            />

            <StatCard
              title="Points Added"
              value={formatPoints(totalAdded)}
              description="Recorded manual additions"
              icon={TrendingUp}
              iconStyle="bg-emerald-50 text-emerald-700"
              loading={historyLoading}
            />

          </section>

          {/* CUSTOMER WALLETS */}

          <section className="mt-9">

            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">

              <div>
                <div className="flex items-center gap-2">

                  <div className="rounded-xl bg-orange-50 p-2.5 text-orange-600">
                    <Wallet size={20} />
                  </div>

                  <h2 className="text-xl font-black tracking-tight text-[#03114C]">
                    Customer Wallets
                  </h2>

                </div>

                <p className="mt-2 text-sm text-slate-500">
                  Manage available loyalty points for your assigned cafes.
                </p>

              </div>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing || loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#03114C] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#14265F] disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={
                    refreshing ? "animate-spin" : ""
                  }
                />
                Refresh Data
              </button>

            </div>

            {/* SEARCH AND FILTER */}

            <div className="mt-5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">

              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

                <div className="relative w-full lg:max-w-md">

                  <Search
                    size={19}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search customer name or phone..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-[#263E82] focus:bg-white focus:ring-4 focus:ring-blue-50"
                  />

                </div>

                <div className="flex flex-wrap items-center gap-2">

                  {[
                    "All",
                    "With Points",
                    "Zero Balance",
                  ].map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setActiveFilter(filter)}
                      className={`rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                        activeFilter === filter
                          ? "bg-[#03114C] text-white shadow-md"
                          : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {filter}
                    </button>
                  ))}

                </div>

              </div>

            </div>

            {/* CUSTOMER RESULTS */}

            <div className="mt-5 flex items-center justify-between gap-3">

              <div>
                <h3 className="text-sm font-extrabold text-[#03114C]">
                  Loyalty Wallet Directory
                </h3>

                <p className="mt-1 text-xs text-slate-400">
                  {filteredCustomers.length} of {customers.length} customers
                </p>
              </div>

              <span className="rounded-full bg-blue-50 px-3 py-1.5 text-[11px] font-bold text-blue-700">
                {activeFilter}
              </span>

            </div>

            {/* LOADING */}

            {loading && (
              <div className="mt-5 flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white py-20 shadow-sm">

                <div className="rounded-2xl bg-orange-50 p-4 text-orange-500">
                  <LoaderCircle
                    size={30}
                    className="animate-spin"
                  />
                </div>

                <p className="mt-4 text-sm font-bold text-[#03114C]">
                  Loading loyalty wallets
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Retrieving customer reward balances...
                </p>

              </div>
            )}

            {/* EMPTY STATE */}

            {!loading && filteredCustomers.length === 0 && (
              <div className="mt-5 rounded-3xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">

                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <Wallet size={29} />
                </div>

                <h3 className="mt-4 text-base font-extrabold text-[#03114C]">
                  No loyalty customers found
                </h3>

                <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">
                  {search
                    ? "Try another customer name or phone number."
                    : "Eligible customer wallets will appear here."}
                </p>

                {(search || activeFilter !== "All") && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setActiveFilter("All");
                    }}
                    className="mt-5 rounded-xl bg-[#03114C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#14265F]"
                  >
                    Clear Filters
                  </button>
                )}

              </div>
            )}

            {/* CUSTOMER CARDS */}

            {!loading && filteredCustomers.length > 0 && (
              <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-2">

                {filteredCustomers.map((customer) => {
                  const customerCafes =
                    getCustomerCafes(customer);

                  const balance = Number(
                    customer.currentPoints || 0
                  );

                  return (
                    <article
                      key={customer.id}
                      className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl"
                    >

                      <div className="h-1.5 bg-gradient-to-r from-[#03114C] via-[#3556A5] to-orange-400" />

                      <div className="p-5 sm:p-6">

                        {/* CUSTOMER INFORMATION */}

                        <div className="flex flex-wrap items-start justify-between gap-4">

                          <div className="flex min-w-0 items-center gap-3.5">

                            <CustomerAvatar
                              name={customer.name}
                            />

                            <div className="min-w-0">

                              <h3 className="truncate text-lg font-extrabold text-[#03114C]">
                                {customer.name || "Unnamed Customer"}
                              </h3>

                              <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                                <Phone size={13} />
                                {customer.phone || "No phone number"}
                              </p>

                              <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-700">
                                <ShieldCheck size={12} />
                                Loyalty Wallet
                              </span>

                            </div>

                          </div>

                          <div className="rounded-2xl bg-gradient-to-br from-orange-50 to-amber-50 px-4 py-3 text-right ring-1 ring-orange-100">

                            <p className="text-[10px] font-bold uppercase tracking-wider text-orange-700">
                              Point Balance
                            </p>

                            <p className="mt-1 text-2xl font-black text-[#EA7C24]">
                              {formatPoints(balance)}
                            </p>

                            <p className="text-[10px] font-semibold text-orange-500">
                              Available points
                            </p>

                          </div>

                        </div>

                        {/* CAFE INFORMATION */}

                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3.5">

                          <div className="flex items-center gap-2 text-slate-500">

                            <div className="rounded-lg bg-white p-2 text-[#03114C] shadow-sm">
                              <Store size={16} />
                            </div>

                            <div>
                              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                                Assigned Cafe Access
                              </p>

                              <p className="mt-0.5 text-xs font-bold text-[#03114C]">
                                {customerCafes.length} assigned cafe
                                {customerCafes.length === 1 ? "" : "s"}
                              </p>
                            </div>

                          </div>

                          <span
                            className={`rounded-full px-3 py-1.5 text-[10px] font-bold ${
                              balance > 0
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {balance > 0
                              ? "ACTIVE BALANCE"
                              : "ZERO BALANCE"}
                          </span>

                        </div>

                        {/* ACTION BUTTONS */}

                        <div className="mt-5 grid grid-cols-2 gap-3">

                          <button
                            type="button"
                            onClick={() =>
                              openAdjustmentModal(
                                customer,
                                "ADD_POINTS"
                              )
                            }
                            disabled={customerCafes.length === 0}
                            className="flex items-center justify-center gap-2 rounded-xl bg-[#03114C] px-3 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#14265F] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Plus size={17} />
                            Add Points
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              openAdjustmentModal(
                                customer,
                                "DEDUCT_POINTS"
                              )
                            }
                            disabled={
                              customerCafes.length === 0 ||
                              balance <= 0
                            }
                            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-bold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Minus size={17} />
                            Deduct Points
                          </button>

                        </div>

                      </div>

                    </article>
                  );
                })}

              </div>
            )}

          </section>

          {/* ADJUSTMENT HISTORY */}

          <section className="mt-10 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">

            {/* HISTORY HEADER */}

            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:p-6">

              <div>

                <div className="flex items-center gap-2.5">

                  <div className="rounded-xl bg-violet-50 p-2.5 text-violet-600">
                    <History size={20} />
                  </div>

                  <h2 className="text-xl font-black tracking-tight text-[#03114C]">
                    Adjustment History
                  </h2>

                </div>

                <p className="mt-2 text-sm text-slate-500">
                  Track every manual loyalty point addition and deduction.
                </p>

              </div>

              <div className="rounded-xl bg-slate-50 px-4 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Total Transactions
                </p>

                <p className="mt-1 text-xl font-black text-[#03114C]">
                  {historyLoading ? "—" : totalAdjustments}
                </p>
              </div>

            </div>

            {/* HISTORY LOADING */}

            {historyLoading && (
              <div className="flex items-center justify-center gap-2 py-14 text-sm font-medium text-slate-500">
                <LoaderCircle
                  size={20}
                  className="animate-spin"
                />
                Loading adjustment history...
              </div>
            )}

            {/* HISTORY EMPTY */}

            {!historyLoading && history.length === 0 && (
              <div className="px-5 py-14 text-center">

                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-500">
                  <History size={25} />
                </div>

                <h3 className="mt-4 font-extrabold text-[#03114C]">
                  No adjustments recorded
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Manual loyalty transactions will appear here.
                </p>

              </div>
            )}

            {/* HISTORY TABLE */}

            {!historyLoading && history.length > 0 && (
              <div className="overflow-x-auto">

                <table className="w-full min-w-[850px] text-left">

                  <thead className="bg-[#F7F8FC]">

                    <tr className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">

                      <th className="px-5 py-4">
                        Customer
                      </th>

                      <th className="px-5 py-4">
                        Adjustment
                      </th>

                      <th className="px-5 py-4">
                        Points
                      </th>

                      <th className="px-5 py-4">
                        Reason
                      </th>

                      <th className="px-5 py-4">
                        CRM User
                      </th>

                      <th className="px-5 py-4">
                        Date
                      </th>

                    </tr>

                  </thead>

                  <tbody className="divide-y divide-slate-100">

                    {history.map((transaction, index) => {
                      const customer =
                        transaction.walletId?.customerId ||
                        transaction.customerId ||
                        {};

                      const crmUser =
                        transaction.crmUserId || {};

                      const action =
                        formatAction(transaction);

                      const isAddition =
                        action === "Points Added";

                      return (
                        <tr
                          key={
                            transaction._id ||
                            transaction.id ||
                            index
                          }
                          className="transition hover:bg-slate-50"
                        >

                          <td className="px-5 py-4">

                            <div className="flex items-center gap-3">

                              <CustomerAvatar
                                name={customer.name}
                                size="small"
                              />

                              <div>
                                <p className="text-sm font-bold text-[#03114C]">
                                  {customer.name || "Customer"}
                                </p>

                                <p className="mt-1 text-xs text-slate-400">
                                  {customer.phone || "—"}
                                </p>
                              </div>

                            </div>

                          </td>

                          <td className="px-5 py-4">
                            <TransactionBadge action={action} />
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`text-sm font-black ${
                                isAddition
                                  ? "text-emerald-700"
                                  : "text-rose-700"
                              }`}
                            >
                              {isAddition ? "+" : "-"}
                              {formatPoints(transaction.points)}
                            </span>
                          </td>

                          <td className="max-w-[200px] px-5 py-4">
                            <p className="truncate text-sm text-slate-600">
                              {transaction.reason ||
                                transaction.description ||
                                "—"}
                            </p>
                          </td>

                          <td className="px-5 py-4 text-sm font-semibold text-slate-600">
                            {crmUser.name || "—"}
                          </td>

                          <td className="px-5 py-4 text-xs font-medium text-slate-500">
                            {formatDate(transaction.createdAt)}
                          </td>

                        </tr>
                      );
                    })}

                  </tbody>

                </table>

              </div>
            )}

            {!historyLoading && history.length > 0 && (
              <div className="border-t border-slate-100 px-5 py-4">
                <p className="text-xs font-medium text-slate-400">
                  Showing {history.length} recorded transactions.
                </p>
              </div>
            )}

          </section>

          {/* FOOTER */}

          <footer className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-slate-200 py-6 text-center sm:flex-row sm:text-left">

            <p className="text-xs font-semibold text-slate-400">
              SeatSip Partner · Loyalty Management
            </p>

            <p className="text-xs text-slate-400">
              Every point creates a better customer experience.
            </p>

          </footer>

        </main>

      </div>

      {/* ========================================
          ADJUSTMENT MODAL
      ======================================== */}

      {showAdjustmentModal && selectedCustomer && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#020817]/65 p-4 backdrop-blur-sm"
          onClick={closeAdjustmentModal}
        >

          <div
            className="my-auto w-full max-w-[500px] overflow-hidden rounded-[28px] border border-white/20 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >

            {/* MODAL HEADER */}

            <div className="relative overflow-hidden bg-gradient-to-br from-[#03114C] via-[#142A68] to-[#263E82] p-6 text-white sm:p-7">

              <div className="pointer-events-none absolute -right-10 -top-16 h-44 w-44 rounded-full border-[25px] border-white/[0.06]" />

              <div className="relative flex items-start justify-between gap-3">

                <div>

                  <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-bold tracking-wider text-blue-100">
                    <Sparkles
                      size={13}
                      className="text-orange-300"
                    />
                    LOYALTY WALLET
                  </div>

                  <h2 className="text-2xl font-black tracking-tight">
                    {adjustmentType === "ADD_POINTS"
                      ? "Add Points"
                      : "Deduct Points"}
                  </h2>

                  <p className="mt-2 text-xs text-blue-100/70">
                    Update the customer's loyalty balance securely.
                  </p>

                </div>

                <button
                  type="button"
                  onClick={closeAdjustmentModal}
                  disabled={submitting}
                  aria-label="Close modal"
                  className="rounded-xl bg-white/10 p-2.5 text-white transition hover:bg-white/20 disabled:opacity-40"
                >
                  <X size={20} />
                </button>

              </div>

            </div>

            {/* FORM */}

            <form
              onSubmit={handleAdjustment}
              className="space-y-5 p-5 sm:p-7"
            >

              {/* CUSTOMER CARD */}

              <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">

                <div className="flex min-w-0 items-center gap-3">

                  <CustomerAvatar
                    name={selectedCustomer.name}
                  />

                  <div className="min-w-0">

                    <p className="truncate font-extrabold text-[#03114C]">
                      {selectedCustomer.name || "Customer"}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {selectedCustomer.phone || "No phone number"}
                    </p>

                  </div>

                </div>

                <div className="shrink-0 text-right">

                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Balance
                  </p>

                  <p className="mt-1 text-xl font-black text-[#EA7C24]">
                    {formatPoints(
                      selectedCustomer.currentPoints
                    )}
                  </p>

                  <p className="text-[10px] font-semibold text-slate-400">
                    points
                  </p>

                </div>

              </div>

              {/* ADJUSTMENT TYPE */}

              <div>

                <label className="mb-2.5 block text-sm font-extrabold text-[#03114C]">
                  Adjustment Type
                </label>

                <div className="grid grid-cols-2 gap-3">

                  <button
                    type="button"
                    onClick={() => {
                      setAdjustmentType("ADD_POINTS");
                      setErrorMessage("");
                    }}
                    className={`flex items-center justify-center gap-2 rounded-xl border-2 px-3 py-3.5 text-sm font-bold transition ${
                      adjustmentType === "ADD_POINTS"
                        ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                        : "border-slate-200 text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    <Plus size={18} />
                    Add Points
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAdjustmentType("DEDUCT_POINTS");
                      setErrorMessage("");
                    }}
                    className={`flex items-center justify-center gap-2 rounded-xl border-2 px-3 py-3.5 text-sm font-bold transition ${
                      adjustmentType === "DEDUCT_POINTS"
                        ? "border-rose-500 bg-rose-50 text-rose-700"
                        : "border-slate-200 text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    <Minus size={18} />
                    Deduct Points
                  </button>

                </div>

              </div>

              {/* CAFE */}

              <div>

                <label
                  htmlFor="loyalty-cafe"
                  className="mb-2 block text-sm font-extrabold text-[#03114C]"
                >
                  Select Cafe
                </label>

                <div className="relative">

                  <Store
                    size={17}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <select
                    id="loyalty-cafe"
                    value={selectedCafeId}
                    onChange={(e) =>
                      setSelectedCafeId(e.target.value)
                    }
                    required
                    className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-10 text-sm outline-none transition focus:border-[#263E82] focus:ring-4 focus:ring-blue-50"
                  >
                    {getCustomerCafes(selectedCustomer).map(
                      (cafe) => (
                        <option
                          key={getCafeId(cafe)}
                          value={getCafeId(cafe)}
                        >
                          {cafe.cafeName ||
                            cafe.name ||
                            "Assigned Cafe"}
                        </option>
                      )
                    )}
                  </select>

                  <ChevronRight
                    size={17}
                    className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 rotate-90 text-slate-400"
                  />

                </div>

              </div>

              {/* POINTS */}

              <div>

                <label
                  htmlFor="loyalty-points"
                  className="mb-2 block text-sm font-extrabold text-[#03114C]"
                >
                  Number of Points
                </label>

                <div className="relative">

                  <Coins
                    size={18}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-orange-500"
                  />

                  <input
                    id="loyalty-points"
                    type="number"
                    min="1"
                    max={
                      adjustmentType === "DEDUCT_POINTS"
                        ? Number(
                            selectedCustomer.currentPoints || 0
                          )
                        : undefined
                    }
                    step="1"
                    value={points}
                    onChange={(e) => setPoints(e.target.value)}
                    placeholder="Enter points"
                    required
                    className="w-full rounded-xl border border-slate-200 py-3.5 pl-11 pr-4 text-sm font-semibold outline-none transition placeholder:font-normal focus:border-[#263E82] focus:ring-4 focus:ring-blue-50"
                  />

                </div>

                {adjustmentType === "DEDUCT_POINTS" && (
                  <p className="mt-2 text-xs font-medium text-slate-400">
                    Maximum available: {formatPoints(
                      selectedCustomer.currentPoints
                    )} points.
                  </p>
                )}

              </div>

              {/* REASON */}

              <div>

                <div className="mb-2 flex items-center justify-between">

                  <label
                    htmlFor="loyalty-reason"
                    className="text-sm font-extrabold text-[#03114C]"
                  >
                    Reason for Adjustment
                    <span className="ml-1 text-rose-500">*</span>
                  </label>

                  <span className="text-[10px] font-medium text-slate-400">
                    {reason.length}/500
                  </span>

                </div>

                <textarea
                  id="loyalty-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Explain why these points are being adjusted..."
                  rows={3}
                  maxLength={500}
                  required
                  className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-[#263E82] focus:ring-4 focus:ring-blue-50"
                />

              </div>

              {/* ERROR */}

              {errorMessage && (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-medium text-rose-700">

                  <AlertCircle
                    size={18}
                    className="mt-0.5 shrink-0"
                  />

                  <p>{errorMessage}</p>

                </div>
              )}

              {/* BUTTONS */}

              <div className="grid grid-cols-2 gap-3 pt-1">

                <button
                  type="button"
                  onClick={closeAdjustmentModal}
                  disabled={submitting}
                  className="rounded-xl border border-slate-200 px-4 py-3.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-bold text-white shadow-sm transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    adjustmentType === "ADD_POINTS"
                      ? "bg-[#03114C] hover:bg-[#14265F]"
                      : "bg-rose-600 hover:bg-rose-700"
                  }`}
                >

                  {submitting ? (
                    <>
                      <LoaderCircle
                        size={17}
                        className="animate-spin"
                      />
                      Processing...
                    </>
                  ) : (
                    <>
                      {adjustmentType === "ADD_POINTS" ? (
                        <Plus size={17} />
                      ) : (
                        <Minus size={17} />
                      )}

                      Confirm
                    </>
                  )}

                </button>

              </div>

            </form>

          </div>

        </div>
      )}

    </div>
  );
}
