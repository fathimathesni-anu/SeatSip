
import React, { useCallback, useEffect, useMemo, useState } from "react";

import {
  Activity,
  AlertCircle,
  BarChart3,
  CalendarDays,
  ChartNoAxesCombined,
  CheckCircle2,
  Clock,
  Clock3,
  Coffee,
  Crown,
  ImageOff,
  Menu,
  Package,
  Receipt,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Store,
  TrendingUp,
  UserPlus,
  UserRoundCheck,
  UserRoundX,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";

import AdminSidebar from "../../Components/Admin/AdminSidebar";
import api from "../../services/api";

// ========================================
// CONSTANTS
// ========================================

const PERIOD_OPTIONS = [
  { label: "Today", value: "today" },
  { label: "Last 7 Days", value: "7days" },
  { label: "Last 30 Days", value: "30days" },
  { label: "This Month", value: "thisMonth" },
  { label: "All Time", value: "all" },
];

const STAT_ACCENTS = {
  orange: {
    icon: "bg-orange-50 text-orange-600",
    line: "bg-orange-500",
  },
  blue: {
    icon: "bg-blue-50 text-blue-600",
    line: "bg-blue-500",
  },
  green: {
    icon: "bg-emerald-50 text-emerald-600",
    line: "bg-emerald-500",
  },
  purple: {
    icon: "bg-purple-50 text-purple-600",
    line: "bg-purple-500",
  },
  red: {
    icon: "bg-rose-50 text-rose-600",
    line: "bg-rose-500",
  },
};

const RANK_STYLES = [
  "bg-amber-100 text-amber-700",
  "bg-slate-200 text-slate-700",
  "bg-orange-100 text-orange-700",
];

// ========================================
// FORMATTERS
// ========================================

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const formatNumber = (value) =>
  new Intl.NumberFormat("en-IN").format(Number(value) || 0);

const parseReportDate = (date) => {
  if (!date) return null;

  const isoCandidate = /^\d{4}-\d{2}-\d{2}$/.test(date)
    ? `${date}T00:00:00`
    : date;

  const parsed = new Date(isoCandidate);

  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const formatDate = (date) => {
  const parsed = parseReportDate(date);

  if (!parsed) return date || "—";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatShortDate = (date) => {
  const parsed = parseReportDate(date);

  if (!parsed) return date || "";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });
};

const toPercentage = (part, total) =>
  Number(total) > 0
    ? ((Number(part || 0) / Number(total)) * 100).toFixed(1)
    : "0.0";

// ========================================
// REUSABLE COMPONENTS
// ========================================

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = "orange",
  loading = false,
}) {
  const style = STAT_ACCENTS[accent] || STAT_ACCENTS.orange;

  return (
    <div className="group relative overflow-hidden rounded-3xl border border-slate-100 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-200/60 sm:p-6">
      <div className={`absolute left-0 top-0 h-1 w-full ${style.line}`} />

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-500">
            {title}
          </p>

          {loading ? (
            <div className="mt-3 h-9 w-28 animate-pulse rounded-lg bg-slate-100" />
          ) : (
            <h3 className="mt-3 break-words text-2xl font-black tracking-tight text-[#101C45] sm:text-3xl">
              {value}
            </h3>
          )}

          <p className="mt-2 text-xs font-medium text-slate-400">
            {subtitle}
          </p>
        </div>

        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${style.icon}`}
        >
          <Icon size={23} strokeWidth={2.2} />
        </div>
      </div>
    </div>
  );
}

function SectionHeader({ title, subtitle, icon: Icon, rightContent }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#101C45] text-white">
          <Icon size={20} />
        </div>

        <div>
          <h2 className="text-base font-extrabold text-[#101C45] sm:text-lg">
            {title}
          </h2>

          <p className="mt-0.5 text-xs text-slate-400">
            {subtitle}
          </p>
        </div>
      </div>

      {rightContent}
    </div>
  );
}

function EmptyState({
  message = "No data available for this period.",
  icon: Icon = Package,
}) {
  return (
    <div className="flex min-h-[190px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-8 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm">
        <Icon size={23} />
      </div>

      <p className="text-sm font-semibold text-slate-500">
        {message}
      </p>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, index) => (
        <div
          key={index}
          className="h-36 animate-pulse rounded-3xl bg-white shadow-sm"
        />
      ))}
    </div>
  );
}

function ProgressBar({ value, max, color = "bg-orange-500" }) {
  const percentage =
    max > 0
      ? Math.min((Number(value || 0) / max) * 100, 100)
      : 0;

  return (
    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
      <div
        className={`h-full rounded-full transition-all duration-700 ${color}`}
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
}

// ========================================
// PRODUCT CARD
// ========================================

function ProductCard({ product, index }) {
  const [imageError, setImageError] = useState(false);

  const image = product.productImage || "";
  const productName = product.productName || "Unnamed Product";

  return (
    <div className="group flex flex-col overflow-hidden rounded-3xl border border-slate-100 bg-white transition duration-300 hover:-translate-y-1 hover:border-orange-100 hover:shadow-xl hover:shadow-orange-100/40">
      <div className="relative h-44 overflow-hidden bg-slate-100 sm:h-48">
        {image && !imageError ? (
          <img
            src={image}
            alt={productName}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400">
            <ImageOff size={34} />
            <span className="text-xs font-semibold">
              Image unavailable
            </span>
          </div>
        )}

        <div
          className={`absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-xl font-black shadow-sm ${
            RANK_STYLES[index] || "bg-white text-[#101C45]"
          }`}
        >
          #{index + 1}
        </div>

        {index === 0 && (
          <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-amber-600 shadow-sm">
            <Crown size={13} />
            Most Ordered
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="min-h-[76px]">
          <h3 className="line-clamp-2 text-base font-extrabold text-[#101C45]">
            {productName}
          </h3>

          <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-400">
            {product.productDescription ||
              "No product description available."}
          </p>
        </div>

        <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-slate-500">
          <Store size={14} className="shrink-0 text-orange-500" />

          <span className="truncate">
            {product.cafeName || "Unknown Shop"}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-orange-50 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-orange-500">
              Units ordered
            </p>

            <p className="mt-1 text-lg font-black text-[#101C45]">
              {formatNumber(product.quantitySold)}
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Menu price
            </p>

            <p className="mt-1 text-lg font-black text-[#101C45]">
              {formatCurrency(product.productPrice)}
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
          <span className="text-xs font-semibold text-slate-400">
            Order value
          </span>

          <span className="text-sm font-black text-emerald-600">
            {formatCurrency(product.totalSales)}
          </span>
        </div>
      </div>
    </div>
  );
}

// ========================================
// MAIN REPORTS COMPONENT
// ========================================

export default function Reports() {
  const [period, setPeriod] = useState("30days");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // ========================================
  // FETCH REPORTS
  // ========================================

  const fetchReports = useCallback(async (selectedPeriod) => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get(
        `/admin/reports/orders?period=${encodeURIComponent(selectedPeriod)}`
      );

      if (!response.data?.success || !response.data?.data) {
        throw new Error("Invalid report response received.");
      }

      setReport(response.data.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load reports. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReports(period);
  }, [period, fetchReports]);

  // ========================================
  // REPORT DATA
  // ========================================

  const orderSummary = report?.orderSummary || {};
  const revenueSummary = report?.revenueSummary || {};

  const customerAnalytics = report?.customerAnalytics || {};
  const customerSummary = customerAnalytics.customerSummary || {};

  const registrationTrend = customerAnalytics.registrationTrend || [];
  const topProducts = report?.topProducts || [];
  const shopPerformance = report?.shopPerformance || [];
  const dailySales = report?.dailySales || [];

  // ========================================
  // CALCULATIONS
  // ========================================

  const maxRegistrations = useMemo(
    () =>
      Math.max(
        ...registrationTrend.map(
          (item) => Number(item.registrations) || 0
        ),
        0
      ),
    [registrationTrend]
  );

  const maxRevenue = useMemo(
    () =>
      Math.max(
        ...dailySales.map(
          (item) => Number(item.totalRevenue) || 0
        ),
        0
      ),
    [dailySales]
  );

  const totalRegistrations = useMemo(
    () =>
      registrationTrend.reduce(
        (sum, item) => sum + (Number(item.registrations) || 0),
        0
      ),
    [registrationTrend]
  );

  const totalShopRevenue = useMemo(
    () =>
      shopPerformance.reduce(
        (sum, shop) => sum + (Number(shop.totalRevenue) || 0),
        0
      ),
    [shopPerformance]
  );

  const totalDailyOrders = useMemo(
    () =>
      dailySales.reduce(
        (sum, item) => sum + (Number(item.totalOrders) || 0),
        0
      ),
    [dailySales]
  );

  const completionRate = toPercentage(
    orderSummary.completedOrders,
    orderSummary.totalOrders
  );

  const paidOrderRate = toPercentage(
    revenueSummary.paidOrders,
    orderSummary.totalOrders
  );

  const selectedPeriodLabel =
    PERIOD_OPTIONS.find((item) => item.value === period)?.label ||
    "Last 30 Days";

  const hasReport = Boolean(report);

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="min-h-screen bg-[#F4F6FB]">
      <AdminSidebar
        sidebarOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <main className="min-h-screen w-full lg:ml-64 lg:w-[calc(100%-16rem)]">
        {/* HEADER */}

        <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/90 px-4 py-4 backdrop-blur-xl sm:px-7 lg:px-9">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="rounded-xl border border-slate-200 p-2.5 text-[#101C45] transition hover:bg-slate-100 lg:hidden"
                aria-label="Open sidebar"
              >
                <Menu size={21} />
              </button>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange-500">
                  SEATSIP ADMINISTRATION
                </p>

                <h1 className="text-lg font-black text-[#101C45] sm:text-xl">
                  Reports & Analytics
                </h1>
              </div>
            </div>

            <div className="hidden items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-4 py-2 sm:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />

              <span className="text-xs font-bold text-emerald-700">
                Analytics Overview
              </span>
            </div>

            <button
              type="button"
              onClick={() => fetchReports(period)}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl bg-[#101C45] px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-950/10 transition hover:bg-[#192d60] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                size={15}
                className={loading ? "animate-spin" : ""}
              />

              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </header>

        <div className="space-y-7 px-4 py-6 sm:px-7 sm:py-8 lg:px-9">

          {/* HERO */}

          <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#101C45] via-[#172B5C] to-[#253D75] p-6 text-white shadow-xl shadow-blue-950/10 sm:p-9">
            <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full border-[35px] border-white/5" />

            <div className="absolute -bottom-28 right-32 h-64 w-64 rounded-full bg-orange-500/10 blur-3xl" />

            <div className="relative z-10 flex flex-col justify-between gap-7 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5">
                  <Sparkles size={14} className="text-orange-300" />

                  <span className="text-[10px] font-bold uppercase tracking-[0.17em] text-blue-100">
                    Business Intelligence
                  </span>
                </div>

                <h2 className="text-3xl font-black leading-tight tracking-tight sm:text-4xl">
                  Your business,
                  <br />
                  <span className="text-orange-400">
                    at a glance.
                  </span>
                </h2>

                <p className="mt-4 max-w-lg text-sm leading-6 text-blue-100/75">
                  Discover your sales performance, understand customer
                  activity, compare shop performance, and identify your
                  most popular menu items.
                </p>
              </div>

              <div className="relative min-w-0 rounded-3xl border border-white/15 bg-white/10 p-5 backdrop-blur-md lg:min-w-[245px]">
                <div className="flex items-center gap-2 text-blue-100">
                  <CalendarDays size={16} />

                  <span className="text-xs font-semibold">
                    Selected period
                  </span>
                </div>

                <p className="mt-3 text-2xl font-black">
                  {selectedPeriodLabel}
                </p>

                <p className="mt-2 text-xs text-blue-100/65">
                  Live report data from SeatSip
                </p>

                <div className="mt-5 flex items-center gap-2 text-xs font-bold text-orange-300">
                  <Activity size={15} />
                  Business performance
                </div>
              </div>
            </div>
          </section>

          {/* PERIOD FILTER */}

          <section className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                <CalendarDays size={19} />
              </div>

              <div>
                <h3 className="text-sm font-extrabold text-[#101C45]">
                  Report period
                </h3>

                <p className="text-xs text-slate-400">
                  Choose a period to update your analytics
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {PERIOD_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setPeriod(option.value)}
                  className={`rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                    period === option.value
                      ? "bg-[#101C45] text-white shadow-lg shadow-blue-950/15"
                      : "border border-slate-200 bg-white text-slate-500 hover:border-orange-200 hover:bg-orange-50 hover:text-orange-600"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </section>

          {/* ERROR */}

          {error && (
            <div className="flex flex-col gap-4 rounded-2xl border border-rose-100 bg-rose-50 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <AlertCircle
                  className="mt-0.5 shrink-0 text-rose-600"
                  size={21}
                />

                <div>
                  <h3 className="text-sm font-bold text-rose-800">
                    Unable to load reports
                  </h3>

                  <p className="mt-1 text-xs leading-5 text-rose-600">
                    {error}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => fetchReports(period)}
                className="rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-rose-700"
              >
                Try again
              </button>
            </div>
          )}

          {loading && !hasReport && <LoadingState />}

          {!loading && hasReport && (
            <>
              {/* ORDER OVERVIEW */}

              <section>
                <SectionHeader
                  title="Order Overview"
                  subtitle="A snapshot of your order activity"
                  icon={ShoppingBag}
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard
                    title="Total Orders"
                    value={formatNumber(orderSummary.totalOrders)}
                    subtitle="Orders received"
                    icon={ShoppingBag}
                    accent="blue"
                  />

                  <StatCard
                    title="Completed Orders"
                    value={formatNumber(orderSummary.completedOrders)}
                    subtitle={`${completionRate}% completion rate`}
                    icon={CheckCircle2}
                    accent="green"
                  />

                  <StatCard
                    title="Pending Orders"
                    value={formatNumber(orderSummary.pendingOrders)}
                    subtitle="Awaiting completion"
                    icon={Clock}
                    accent="orange"
                  />

                  <StatCard
                    title="Cancelled Orders"
                    value={formatNumber(orderSummary.cancelledOrders)}
                    subtitle="Cancelled order count"
                    icon={XCircle}
                    accent="red"
                  />
                </div>
              </section>

              {/* REVENUE OVERVIEW */}

              <section>
                <SectionHeader
                  title="Revenue Overview"
                  subtitle="Understand your payment and sales performance"
                  icon={Wallet}
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  <StatCard
                    title="Total Revenue"
                    value={formatCurrency(revenueSummary.totalRevenue)}
                    subtitle="Revenue from paid orders"
                    icon={Wallet}
                    accent="green"
                  />

                  <StatCard
                    title="Paid Orders"
                    value={formatNumber(revenueSummary.paidOrders)}
                    subtitle={`${paidOrderRate}% of total orders`}
                    icon={Receipt}
                    accent="blue"
                  />

                  <StatCard
                    title="Average Order Value"
                    value={formatCurrency(revenueSummary.averageOrderValue)}
                    subtitle="Average revenue per paid order"
                    icon={TrendingUp}
                    accent="orange"
                  />
                </div>
              </section>

              {/* PERFORMANCE CARDS */}

              <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">

                <div className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-extrabold text-[#101C45]">
                        Order Completion
                      </h3>

                      <p className="mt-1 text-xs text-slate-400">
                        Completed versus total orders
                      </p>
                    </div>

                    <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                      <ChartNoAxesCombined size={20} />
                    </div>
                  </div>

                  <div className="mt-6 flex items-end justify-between">
                    <div>
                      <p className="text-4xl font-black text-[#101C45]">
                        {completionRate}%
                      </p>

                      <p className="mt-1 text-xs font-medium text-slate-400">
                        Completion rate
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-lg font-black text-emerald-600">
                        {formatNumber(orderSummary.completedOrders)}
                      </p>

                      <p className="text-xs text-slate-400">
                        Completed
                      </p>
                    </div>
                  </div>

                  <div className="mt-5">
                    <ProgressBar
                      value={orderSummary.completedOrders}
                      max={orderSummary.totalOrders}
                      color="bg-emerald-500"
                    />
                  </div>

                  <div className="mt-4 flex justify-between text-xs font-semibold text-slate-400">
                    <span>
                      Total: {formatNumber(orderSummary.totalOrders)}
                    </span>

                    <span>
                      Pending: {formatNumber(orderSummary.pendingOrders)}
                    </span>
                  </div>
                </div>

                <div className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-extrabold text-[#101C45]">
                        Payment Performance
                      </h3>

                      <p className="mt-1 text-xs text-slate-400">
                        Paid orders compared with all orders
                      </p>
                    </div>

                    <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                      <Wallet size={20} />
                    </div>
                  </div>

                  <div className="mt-6 flex items-end justify-between">
                    <div>
                      <p className="text-4xl font-black text-[#101C45]">
                        {paidOrderRate}%
                      </p>

                      <p className="mt-1 text-xs font-medium text-slate-400">
                        Paid order rate
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-lg font-black text-blue-600">
                        {formatNumber(revenueSummary.paidOrders)}
                      </p>

                      <p className="text-xs text-slate-400">
                        Paid orders
                      </p>
                    </div>
                  </div>

                  <div className="mt-5">
                    <ProgressBar
                      value={revenueSummary.paidOrders}
                      max={orderSummary.totalOrders}
                      color="bg-blue-500"
                    />
                  </div>

                  <div className="mt-4 flex justify-between text-xs font-semibold text-slate-400">
                    <span>
                      Total: {formatNumber(orderSummary.totalOrders)}
                    </span>

                    <span>
                      Revenue: {formatCurrency(revenueSummary.totalRevenue)}
                    </span>
                  </div>
                </div>
              </section>

              {/* CUSTOMER ANALYTICS */}

              <section>
                <SectionHeader
                  title="Customer Analytics"
                  subtitle="Understand your customer base and approval activity"
                  icon={Users}
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard
                    title="Total Customers"
                    value={formatNumber(customerSummary.totalCustomers)}
                    subtitle="Registered customers"
                    icon={Users}
                    accent="blue"
                  />

                  <StatCard
                    title="Approved Customers"
                    value={formatNumber(customerSummary.approvedCustomers)}
                    subtitle="Approved accounts"
                    icon={UserRoundCheck}
                    accent="green"
                  />

                  <StatCard
                    title="Pending Approvals"
                    value={formatNumber(customerSummary.pendingCustomers)}
                    subtitle="Waiting for approval"
                    icon={Clock3}
                    accent="orange"
                  />

                  <StatCard
                    title="Rejected Customers"
                    value={formatNumber(customerSummary.rejectedCustomers)}
                    subtitle="Rejected applications"
                    icon={UserRoundX}
                    accent="red"
                  />
                </div>
              </section>

              {/* REGISTRATION TREND */}

              <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
                <SectionHeader
                  title="Customer Registration Trend"
                  subtitle="New customer registrations over the selected period"
                  icon={UserPlus}
                  rightContent={
                    <div className="rounded-xl bg-orange-50 px-3 py-2 text-xs font-bold text-orange-600">
                      {formatNumber(totalRegistrations)} registrations
                    </div>
                  }
                />

                {registrationTrend.length === 0 ? (
                  <EmptyState
                    message="No customer registrations during this period."
                    icon={UserPlus}
                  />
                ) : (
                  <div className="space-y-4">
                    {registrationTrend.map((item) => (
                      <div
                        key={item.date}
                        className="grid grid-cols-[75px_1fr_40px] items-center gap-3 sm:grid-cols-[100px_1fr_50px]"
                      >
                        <span className="text-xs font-semibold text-slate-500">
                          {formatShortDate(item.date)}
                        </span>

                        <ProgressBar
                          value={item.registrations}
                          max={maxRegistrations}
                          color="bg-gradient-to-r from-orange-400 to-orange-600"
                        />

                        <span className="text-right text-xs font-black text-[#101C45]">
                          {formatNumber(item.registrations)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* SHOP PERFORMANCE */}

              <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
                <SectionHeader
                  title="Shop-wise Performance"
                  subtitle="Compare revenue and order contributions across your shops"
                  icon={Store}
                  rightContent={
                    <span className="rounded-xl bg-blue-50 px-3 py-2 text-xs font-bold text-blue-600">
                      {shopPerformance.length} Shops
                    </span>
                  }
                />

                {shopPerformance.length === 0 ? (
                  <EmptyState
                    message="No shop performance data available."
                    icon={Store}
                  />
                ) : (
                  <>
                    <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="rounded-2xl bg-[#101C45] p-4 text-white">
                        <p className="text-xs font-semibold text-blue-100/70">
                          Combined shop revenue
                        </p>

                        <p className="mt-2 text-2xl font-black">
                          {formatCurrency(totalShopRevenue)}
                        </p>
                      </div>

                      <div className="rounded-2xl bg-orange-50 p-4">
                        <p className="text-xs font-semibold text-orange-600">
                          Active reporting shops
                        </p>

                        <p className="mt-2 text-2xl font-black text-[#101C45]">
                          {formatNumber(shopPerformance.length)}
                        </p>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[600px] text-left">
                        <thead>
                          <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            <th className="px-4 py-4">Shop</th>
                            <th className="px-4 py-4 text-center">Orders</th>
                            <th className="px-4 py-4">Revenue contribution</th>
                            <th className="px-4 py-4 text-right">Revenue</th>
                          </tr>
                        </thead>

                        <tbody>
                          {shopPerformance.map((shop, index) => {
                            const percentage =
                              totalShopRevenue > 0
                                ? (Number(shop.totalRevenue || 0) /
                                    totalShopRevenue) *
                                  100
                                : 0;

                            return (
                              <tr
                                key={shop.cafeId || index}
                                className="border-b border-slate-50 last:border-0 hover:bg-slate-50/70"
                              >
                                <td className="px-4 py-4">
                                  <div className="flex items-center gap-3">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                                      <Coffee size={19} />
                                    </div>

                                    <div>
                                      <p className="text-sm font-bold text-[#101C45]">
                                        {shop.cafeName || "Unknown Shop"}
                                      </p>

                                      <p className="text-[10px] text-slate-400">
                                        Shop #{index + 1}
                                      </p>
                                    </div>
                                  </div>
                                </td>

                                <td className="px-4 py-4 text-center text-sm font-bold text-slate-600">
                                  {formatNumber(shop.totalOrders)}
                                </td>

                                <td className="px-4 py-4">
                                  <div className="flex items-center gap-3">
                                    <div className="min-w-[100px] flex-1">
                                      <ProgressBar
                                        value={percentage}
                                        max={100}
                                        color="bg-orange-500"
                                      />
                                    </div>

                                    <span className="text-xs font-bold text-slate-500">
                                      {percentage.toFixed(1)}%
                                    </span>
                                  </div>
                                </td>

                                <td className="px-4 py-4 text-right text-sm font-black text-emerald-600">
                                  {formatCurrency(shop.totalRevenue)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </section>

              {/* MOST ORDERED PRODUCTS */}

              <section>
                <SectionHeader
                  title="Most Ordered Products"
                  subtitle="Top menu items across all shops, ranked by quantity ordered"
                  icon={Crown}
                  rightContent={
                    <div className="flex items-center gap-2 rounded-xl bg-orange-50 px-3 py-2 text-xs font-bold text-orange-600">
                      <TrendingUp size={15} />
                      Top 10 Products
                    </div>
                  }
                />

                {topProducts.length === 0 ? (
                  <EmptyState
                    message="No product orders available for this period."
                    icon={Package}
                  />
                ) : (
                  <>
                    <div className="mb-5 flex items-start gap-3 rounded-2xl border border-orange-100 bg-gradient-to-r from-orange-50 to-white p-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-500 text-white shadow-lg shadow-orange-200">
                        <Crown size={21} />
                      </div>

                      <div>
                        <h3 className="text-sm font-extrabold text-[#101C45]">
                          Customer favourites
                        </h3>

                        <p className="mt-1 text-xs leading-5 text-slate-500">
                          Ranked by quantity ordered. Includes Pending
                          and Paid orders, excluding Cancelled orders.
                        </p>

                        <p className="mt-1 text-[10px] font-semibold text-orange-600">
                          Product popularity is separate from verified revenue.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                      {topProducts.map((product, index) => (
                        <ProductCard
                          key={product.productId || index}
                          product={product}
                          index={index}
                        />
                      ))}
                    </div>
                  </>
                )}
              </section>

              {/* DAILY SALES */}

              <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
                <SectionHeader
                  title="Daily Sales Performance"
                  subtitle="Track revenue generated on each day"
                  icon={BarChart3}
                  rightContent={
                    <span className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-600">
                      {formatNumber(totalDailyOrders)} Paid Orders
                    </span>
                  }
                />

                {dailySales.length === 0 ? (
                  <EmptyState
                    message="No paid sales recorded during this period."
                    icon={BarChart3}
                  />
                ) : (
                  <div className="space-y-5">
                    {dailySales.map((item) => (
                      <div key={item.date} className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                              <CalendarDays size={15} />
                            </div>

                            <span className="text-xs font-bold text-[#101C45]">
                              {formatDate(item.date)}
                            </span>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="text-[10px] font-semibold text-slate-400">
                              {formatNumber(item.totalOrders)} orders
                            </span>

                            <span className="text-sm font-black text-emerald-600">
                              {formatCurrency(item.totalRevenue)}
                            </span>
                          </div>
                        </div>

                        <ProgressBar
                          value={item.totalRevenue}
                          max={maxRevenue}
                          color="bg-gradient-to-r from-[#101C45] to-orange-500"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* BUSINESS SNAPSHOT */}

              <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-purple-50 text-purple-600">
                    <Sparkles size={21} />
                  </div>

                  <div>
                    <h3 className="text-base font-extrabold text-[#101C45]">
                      Business snapshot
                    </h3>

                    <p className="text-xs text-slate-400">
                      Key figures from the selected reporting period
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs font-semibold text-slate-400">
                      Revenue per paid order
                    </p>

                    <p className="mt-2 text-lg font-black text-[#101C45]">
                      {formatCurrency(revenueSummary.averageOrderValue)}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs font-semibold text-slate-400">
                      Customer registrations
                    </p>

                    <p className="mt-2 text-lg font-black text-[#101C45]">
                      {formatNumber(totalRegistrations)}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs font-semibold text-slate-400">
                      Most ordered item
                    </p>

                    <p className="mt-2 truncate text-lg font-black text-[#101C45]">
                      {topProducts[0]?.productName || "No data"}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs font-semibold text-slate-400">
                      Highest revenue shop
                    </p>

                    <p className="mt-2 truncate text-lg font-black text-[#101C45]">
                      {shopPerformance[0]?.cafeName || "No data"}
                    </p>
                  </div>
                </div>
              </section>
            </>
          )}

          {!loading && !error && !hasReport && (
            <EmptyState
              message="No report data is available yet."
              icon={BarChart3}
            />
          )}

          {/* FOOTER */}

          <footer className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 py-5 text-center sm:flex-row sm:text-left">
            <div>
              <p className="text-xs font-bold text-[#101C45]">
                SeatSip Admin Dashboard
              </p>

              <p className="mt-1 text-[10px] text-slate-400">
                Reports & Analytics · Business Intelligence
              </p>
            </div>

            <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-400">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />

              Reporting period: {selectedPeriodLabel}
            </div>
          </footer>
        </div>
      </main>
    </div>
  );
}
