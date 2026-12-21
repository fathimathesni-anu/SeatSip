
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import AdminSidebar from "../../Components/Admin/AdminSidebar";
import api from "../../services/api";

import {
  Menu,
  Store,
  Users,
  UserRound,
  Award,
  ShoppingBag,
  ArrowUpRight,
  ArrowRight,
  CheckCircle2,
  Activity,
  Coffee,
  Bell,
  Globe,
  ExternalLink,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  Clock,
  ShieldCheck,
  ChevronRight,
  LayoutDashboard,
  Sparkles,
  MapPin,
  CalendarDays,
} from "lucide-react";

// ========================================
// DASHBOARD CONFIGURATION
// ========================================

const STAT_CONFIG = [
  {
    title: "Total Shops",
    key: "totalShops",
    description: "Registered partner shops",
    icon: Store,
    iconBg: "bg-blue-50",
    iconColor: "text-blue-600",
    path: "/admin/shops",
  },
  {
    title: "Active CRM",
    key: "activeCRM",
    description: "Active CRM accounts",
    icon: Users,
    iconBg: "bg-violet-50",
    iconColor: "text-violet-600",
    path: "/admin/crm",
  },
  {
    title: "Total Customers",
    key: "totalCustomers",
    description: "Registered customers",
    icon: UserRound,
    iconBg: "bg-orange-50",
    iconColor: "text-orange-600",
    path: "/admin/customer-approvals",
  },
  {
    title: "Loyalty Points",
    key: "totalLoyaltyPoints",
    description: "Points in circulation",
    icon: Award,
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-600",
    path: "/admin/loyalty-transactions",
  },
];

const ALERT_ICONS = {
  "new-shops": {
    icon: Store,
    color: "bg-blue-50 text-blue-600",
  },
  "customer-approvals": {
    icon: Users,
    color: "bg-orange-50 text-orange-600",
  },
  "new-orders": {
    icon: ShoppingBag,
    color: "bg-violet-50 text-violet-600",
  },
  "loyalty-activity": {
    icon: Award,
    color: "bg-emerald-50 text-emerald-600",
  },
};

// ========================================
// HELPER FUNCTIONS
// ========================================

const formatNumber = (value) =>
  Number(value || 0).toLocaleString("en-IN");

const formatCurrency = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN")}`;

const formatDate = (date) => {
  if (!date) return "Recently";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Recently";
  }

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getOrderStatusStyle = (status) => {
  switch (status) {
    case "Completed":
      return "bg-emerald-50 text-emerald-700 border-emerald-100";

    case "Preparing":
      return "bg-blue-50 text-blue-700 border-blue-100";

    case "Accepted":
      return "bg-indigo-50 text-indigo-700 border-indigo-100";

    case "Ready to Serve":
      return "bg-violet-50 text-violet-700 border-violet-100";

    case "Cancelled":
      return "bg-red-50 text-red-700 border-red-100";

    case "Order Received":
    default:
      return "bg-orange-50 text-orange-700 border-orange-100";
  }
};

const getShopStatus = (shop) => {
  if (shop.status) return shop.status;

  if (shop.isActive === true) return "Active";
  if (shop.isActive === false) return "Inactive";

  return "Registered";
};

const getShopStatusStyle = (status) => {
  if (status === "Active") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (status === "Inactive") {
    return "bg-red-50 text-red-700";
  }

  return "bg-blue-50 text-blue-700";
};

// ========================================
// REUSABLE SECTION HEADING
// ========================================

function SectionHeading({ eyebrow, title, description, action }) {
  return (
    <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
      <div>
        {eyebrow && (
          <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#F46B0A]">
            {eyebrow}
          </p>
        )}

        <h2 className="mt-1 text-xl font-extrabold tracking-tight text-[#101C45]">
          {title}
        </h2>

        {description && (
          <p className="mt-1 text-xs text-slate-400">
            {description}
          </p>
        )}
      </div>

      {action}
    </div>
  );
}

// ========================================
// ADMIN DASHBOARD
// ========================================

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [apiConnected, setApiConnected] = useState(false);

  const [stats, setStats] = useState({
    totalShops: 0,
    activeCRM: 0,
    totalCustomers: 0,
    totalLoyaltyPoints: 0,
  });

  const [recentOrders, setRecentOrders] = useState([]);
  const [recentShops, setRecentShops] = useState([]);
  const [platformAlerts, setPlatformAlerts] = useState([]);

  const [shopsLoading, setShopsLoading] = useState(true);
  const [shopsError, setShopsError] = useState("");

  // ========================================
  // FETCH RECENT SHOPS
  // ========================================

  const fetchRecentShops = useCallback(async () => {
    try {
      setShopsLoading(true);
      setShopsError("");

      const response = await api.get("/admin/cafes");

      const payload = response.data;

      // Support common API response structures.
      const shops = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.data)
        ? payload.data
        : Array.isArray(payload?.data?.cafes)
        ? payload.data.cafes
        : Array.isArray(payload?.cafes)
        ? payload.cafes
        : [];

      const sortedShops = [...shops].sort((a, b) => {
        const dateA = new Date(a.createdAt || 0).getTime();
        const dateB = new Date(b.createdAt || 0).getTime();

        return dateB - dateA;
      });

      setRecentShops(sortedShops.slice(0, 5));
    } catch (err) {
      console.error("Recent Shops Error:", err);

      setRecentShops([]);
      setShopsError(
        err.response?.data?.message ||
          "Unable to load recent shops."
      );
    } finally {
      setShopsLoading(false);
    }
  }, []);

  // ========================================
  // FETCH DASHBOARD DATA
  // ========================================

  const fetchDashboardData = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        // Fetch dashboard and shop data independently.
        const dashboardRequest = api.get(
          "/admin/dashboard/alerts"
        );

        const shopsRequest = fetchRecentShops();

        const response = await dashboardRequest;

        if (!response.data?.success) {
          throw new Error(
            response.data?.message ||
              "Unable to load dashboard data."
          );
        }

        const dashboardData = response.data;

        setApiConnected(true);

        setStats({
          totalShops:
            dashboardData.stats?.totalShops || 0,
          activeCRM:
            dashboardData.stats?.activeCRM || 0,
          totalCustomers:
            dashboardData.stats?.totalCustomers || 0,
          totalLoyaltyPoints:
            dashboardData.stats?.totalLoyaltyPoints || 0,
        });

        setRecentOrders(
          Array.isArray(dashboardData.recentOrders)
            ? dashboardData.recentOrders
            : []
        );

        setPlatformAlerts(
          Array.isArray(dashboardData.data)
            ? dashboardData.data
            : []
        );

        // Wait for the independent shop request to finish.
        await shopsRequest;
      } catch (err) {
        console.error("Admin Dashboard Error:", err);

        setApiConnected(false);

        const status = err.response?.status;

        if (status === 401 || status === 403) {
          setError(
            "Your admin session is invalid or expired. Please log in again."
          );
        } else {
          setError(
            err.response?.data?.message ||
              err.message ||
              "Unable to load dashboard data. Please try again."
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [fetchRecentShops]
  );

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // ========================================
  // NAVIGATION
  // ========================================

  const handleNavigation = (path) => {
    navigate(path);
    setSidebarOpen(false);
  };

  const handleRetry = () => {
    fetchDashboardData(true);
  };

  // ========================================
  // RECENT ORDERS
  // ========================================

  const renderRecentOrders = () => {
    if (loading) {
      return (
        <div className="flex min-h-48 flex-col items-center justify-center gap-3">
          <LoaderCircle
            size={28}
            className="animate-spin text-[#F46B0A]"
          />

          <p className="text-sm text-slate-400">
            Loading recent orders...
          </p>
        </div>
      );
    }

    if (recentOrders.length === 0) {
      return (
        <div className="flex min-h-48 flex-col items-center justify-center rounded-2xl bg-[#F7F8FC] px-4 text-center">
          <ShoppingBag size={28} className="text-slate-300" />

          <p className="mt-3 text-sm font-bold text-[#101C45]">
            No recent orders
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Orders from your partner shops will appear here.
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {recentOrders.slice(0, 5).map((order, index) => (
          <div
            key={
              order.id ||
              order._id ||
              order.orderNumber ||
              index
            }
            className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-orange-200 hover:bg-orange-50/30"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#101C45]">
              <ShoppingBag size={19} />
            </div>

            <div className="min-w-0 flex-1">
              <h4 className="truncate text-sm font-extrabold text-[#101C45]">
                {order.orderNumber || "Order"}
              </h4>

              <p className="mt-1 truncate text-xs text-slate-500">
                {order.customer || "Guest Customer"}
              </p>

              <p className="mt-1 truncate text-[11px] text-slate-400">
                {order.shop || "Unknown Shop"}
              </p>

              <p className="mt-1 flex items-center gap-1 text-[10px] text-slate-400">
                <Clock size={10} />
                {formatDate(order.createdAt)}
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-end gap-2">
              <p className="text-sm font-black text-[#101C45]">
                {formatCurrency(order.amount)}
              </p>

              <span
                className={`rounded-full border px-2 py-1 text-[9px] font-bold ${getOrderStatusStyle(
                  order.status
                )}`}
              >
                {order.status || "Order Received"}
              </span>
            </div>
          </div>
        ))}
      </div>
    );
  };

  // ========================================
  // RECENT SHOPS
  // ========================================

  const renderRecentShops = () => {
    if (shopsLoading) {
      return (
        <div className="flex min-h-48 flex-col items-center justify-center gap-3">
          <LoaderCircle
            size={28}
            className="animate-spin text-[#F46B0A]"
          />

          <p className="text-sm text-slate-400">
            Loading recent shops...
          </p>
        </div>
      );
    }

    if (shopsError) {
      return (
        <div className="rounded-xl bg-red-50 px-4 py-6 text-center">
          <AlertCircle
            size={25}
            className="mx-auto text-red-500"
          />

          <p className="mt-2 text-sm font-bold text-red-700">
            Unable to load shops
          </p>

          <p className="mt-1 text-xs text-red-600">
            {shopsError}
          </p>

          <button
            type="button"
            onClick={fetchRecentShops}
            className="mt-3 text-xs font-bold text-red-700 underline"
          >
            Try Again
          </button>
        </div>
      );
    }

    if (recentShops.length === 0) {
      return (
        <div className="flex min-h-48 flex-col items-center justify-center rounded-2xl bg-[#F7F8FC] px-4 text-center">
          <Store size={28} className="text-slate-300" />

          <p className="mt-3 text-sm font-bold text-[#101C45]">
            No shops found
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Newly registered shops will appear here.
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {recentShops.map((shop, index) => {
          const shopName =
            shop.cafeName ||
            shop.shopName ||
            shop.name ||
            "Unnamed Shop";

          const status = getShopStatus(shop);

          return (
            <div
              key={shop._id || shop.id || index}
              className="rounded-xl border border-slate-100 p-3 transition hover:border-orange-200 hover:bg-orange-50/30"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Store size={19} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="min-w-0 truncate text-sm font-extrabold text-[#101C45]">
                      {shopName}
                    </h4>

                    <span
                      className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-bold ${getShopStatusStyle(
                        status
                      )}`}
                    >
                      {status}
                    </span>
                  </div>

                  <p className="mt-1 flex items-start gap-1 text-xs text-slate-500">
                    <MapPin
                      size={12}
                      className="mt-0.5 shrink-0"
                    />

                    <span className="line-clamp-2">
                      {shop.address ||
                        shop.location ||
                        "Address not available"}
                    </span>
                  </p>

                  <p className="mt-2 flex items-center gap-1 text-[10px] text-slate-400">
                    <CalendarDays size={11} />
                    Registered: {formatDate(shop.createdAt)}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  // ========================================
  // PLATFORM ALERTS
  // ========================================

  const renderPlatformAlerts = () => {
    if (loading) {
      return (
        <div className="flex min-h-48 flex-col items-center justify-center gap-3">
          <LoaderCircle
            size={27}
            className="animate-spin text-[#F46B0A]"
          />

          <p className="text-sm text-slate-400">
            Loading platform alerts...
          </p>
        </div>
      );
    }

    if (platformAlerts.length === 0) {
      return (
        <div className="rounded-2xl bg-[#F7F8FC] px-4 py-8 text-center">
          <CheckCircle2
            size={25}
            className="mx-auto text-emerald-600"
          />

          <p className="mt-3 text-sm font-bold text-[#101C45]">
            All caught up!
          </p>

          <p className="mt-1 text-xs text-slate-400">
            There are no pending platform alerts.
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-5">
        {platformAlerts.map((alert, index) => {
          const config = ALERT_ICONS[alert.id] || {
            icon: Bell,
            color: "bg-slate-100 text-slate-600",
          };

          const Icon = config.icon;

          return (
            <div
              key={alert.id || index}
              className="flex gap-3"
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${config.color}`}
              >
                <Icon size={19} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-bold text-[#101C45]">
                    {alert.title}
                  </h4>

                  <span className="shrink-0 rounded-lg bg-[#F3F5FA] px-2.5 py-1 text-xs font-bold text-slate-600">
                    {formatNumber(alert.count)}
                  </span>
                </div>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  {alert.description}
                </p>

                <p className="mt-2 flex items-center gap-1 text-[11px] text-slate-400">
                  <Clock size={11} />
                  {formatDate(alert.latestAt)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F4F6FB] font-sans text-slate-800">
      <AdminSidebar
        sidebarOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="min-h-screen w-full lg:ml-64 lg:w-[calc(100%-16rem)]">

        {/* HEADER */}

        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-[#101C45] transition hover:bg-slate-50 lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu size={21} />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <LayoutDashboard
                  size={18}
                  className="hidden text-[#F46B0A] sm:block"
                />

                <h2 className="truncate text-base font-extrabold text-[#101C45] sm:text-lg">
                  Dashboard
                </h2>
              </div>

              <p className="hidden text-xs text-slate-400 sm:block">
                SeatSip Platform Administration
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div
              className={`hidden items-center gap-2 rounded-full border px-3 py-2 sm:inline-flex ${
                apiConnected
                  ? "border-emerald-100 bg-emerald-50 text-emerald-700"
                  : "border-red-100 bg-red-50 text-red-700"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  apiConnected
                    ? "bg-emerald-500"
                    : "bg-red-500"
                }`}
              />

              <span className="text-xs font-bold">
                {apiConnected ? "Connected" : "Disconnected"}
              </span>
            </div>

            <button
              type="button"
              onClick={handleRetry}
              disabled={refreshing || loading}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#F46B0A] disabled:cursor-not-allowed disabled:opacity-50"
              title="Refresh dashboard"
              aria-label="Refresh dashboard"
            >
              <RefreshCw
                size={18}
                className={refreshing ? "animate-spin" : ""}
              />
            </button>

            <button
              type="button"
              onClick={() => navigate("/crm/dashboard")}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#101C45] px-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#1B3267] sm:px-4 sm:text-sm"
            >
              <Store size={16} />
              <span className="hidden sm:inline">
                Partner View
              </span>
              <ExternalLink size={13} />
            </button>
          </div>
        </header>

        {/* MAIN CONTENT */}

        <main className="mx-auto w-full max-w-[1550px] space-y-7 px-4 py-6 sm:px-6 lg:px-8 xl:px-10">

          {/* WELCOME BANNER */}

          <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#101C45] via-[#192F61] to-[#09142F] px-5 py-7 text-white shadow-xl shadow-[#101C45]/10 sm:px-8 sm:py-9">
            <div className="pointer-events-none absolute -right-16 -top-28 h-72 w-72 rounded-full border-[35px] border-white/[0.04]" />

            <div className="pointer-events-none absolute -right-3 -top-16 h-52 w-52 rounded-full border-[22px] border-orange-400/[0.08]" />

            <div className="pointer-events-none absolute -bottom-20 right-1/3 h-48 w-48 rounded-full bg-blue-400/[0.06] blur-2xl" />

            <div className="relative z-10 flex flex-col justify-between gap-7 md:flex-row md:items-center">
              <div className="max-w-2xl">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1.5">
                  <Sparkles size={14} className="text-[#FF9A3D]" />

                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-100">
                    Super Admin Workspace
                  </span>
                </div>

                <p className="text-sm font-medium text-blue-200">
                  Welcome back,
                </p>

                <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">
                  Super Admin<span className="text-[#FF922E]">.</span>
                </h1>

                <p className="mt-3 max-w-lg text-sm leading-6 text-blue-100/80">
                  Your central command centre for managing partner shops,
                  CRM accounts, customers and the SeatSip loyalty ecosystem.
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-blue-100/80">
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck size={15} className="text-[#FF9A3D]" />
                    Centralized Control
                  </span>

                  <span className="h-1 w-1 rounded-full bg-blue-300/60" />

                  <span className="flex items-center gap-1.5">
                    <Activity size={14} />
                    Platform Overview
                  </span>
                </div>
              </div>

              <div className="relative flex shrink-0 flex-col items-start gap-3 md:items-end">
                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.08] p-3.5 backdrop-blur-sm">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#FFAA50] to-[#F46B0A] shadow-lg">
                    <Coffee size={26} />
                  </div>

                  <div>
                    <p className="text-lg font-black tracking-tight">
                      SeatSip
                    </p>

                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-blue-200">
                      Admin Control
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleNavigation("/admin/shops")}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF9A3D] to-[#F46B0A] px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:brightness-110 active:scale-[0.98]"
                >
                  <Store size={17} />
                  Manage Shops
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </section>

          {/* ERROR MESSAGE */}

          {error && (
            <div className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <AlertCircle
                  size={21}
                  className="mt-0.5 shrink-0 text-red-600"
                />

                <div>
                  <h3 className="text-sm font-bold text-red-800">
                    Dashboard Loading Failed
                  </h3>

                  <p className="mt-1 text-sm text-red-700">
                    {error}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRetry}
                disabled={refreshing}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                <RefreshCw
                  size={15}
                  className={refreshing ? "animate-spin" : ""}
                />
                Try Again
              </button>
            </div>
          )}

          {/* PLATFORM STATISTICS */}

          <section>
            <SectionHeading
              eyebrow="At a glance"
              title="Platform Overview"
              description="A snapshot of your SeatSip ecosystem."
              action={
                <span className="text-xs text-slate-400">
                  Live dashboard statistics
                </span>
              }
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {STAT_CONFIG.map((stat) => {
                const Icon = stat.icon;

                return (
                  <button
                    key={stat.key}
                    type="button"
                    onClick={() => handleNavigation(stat.path)}
                    className="group relative overflow-hidden rounded-2xl border border-slate-100 bg-white p-5 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-orange-200 hover:shadow-lg"
                  >
                    <div className="flex items-start justify-between">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-500">
                          {stat.title}
                        </p>

                        <h3 className="mt-3 text-3xl font-black tracking-tight text-[#101C45]">
                          {loading
                            ? "..."
                            : formatNumber(stats[stat.key])}
                        </h3>
                      </div>

                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${stat.iconBg} ${stat.iconColor} transition group-hover:scale-110`}
                      >
                        <Icon size={23} />
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                      <span className="text-xs text-slate-400">
                        {stat.description}
                      </span>

                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-50 text-slate-400 transition group-hover:bg-orange-50 group-hover:text-[#F46B0A]">
                        <ArrowUpRight size={16} />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* LOYALTY AND SYSTEM OVERVIEW */}

          <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">

            {/* LOYALTY MANAGEMENT */}

            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#F46B0A]">
                    <Award size={23} />
                  </div>

                  <div>
                    <h3 className="font-extrabold text-[#101C45]">
                      Loyalty Management
                    </h3>

                    <p className="mt-1 text-xs text-slate-400">
                      Centralized loyalty programme
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleNavigation("/admin/loyalty-rules")}
                  className="text-xs font-bold text-[#F46B0A] transition hover:text-orange-700"
                >
                  Manage Rules
                </button>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-gradient-to-br from-orange-50 to-[#FFF9F3] p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Total Loyalty Points
                  </p>

                  <h3 className="mt-2 text-2xl font-black text-[#101C45]">
                    {loading
                      ? "..."
                      : formatNumber(stats.totalLoyaltyPoints)}
                  </h3>

                  <p className="mt-1 text-[10px] text-orange-600">
                    Points in circulation
                  </p>
                </div>

                <div className="rounded-2xl bg-gradient-to-br from-blue-50 to-[#F7F9FF] p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Registered Customers
                  </p>

                  <h3 className="mt-2 text-2xl font-black text-[#101C45]">
                    {loading
                      ? "..."
                      : formatNumber(stats.totalCustomers)}
                  </h3>

                  <p className="mt-1 text-[10px] text-blue-600">
                    Customer accounts
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => handleNavigation("/admin/loyalty-rules")}
                  className="flex w-full items-center justify-between text-sm font-semibold text-slate-600 transition hover:text-[#F46B0A]"
                >
                  Loyalty Rules
                  <ChevronRight size={17} />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleNavigation("/admin/loyalty-transactions")
                  }
                  className="flex w-full items-center justify-between text-sm font-semibold text-slate-600 transition hover:text-[#F46B0A]"
                >
                  Loyalty Transactions
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>

            {/* SYSTEM OVERVIEW */}

            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                  <Activity size={23} />
                </div>

                <div>
                  <h3 className="font-extrabold text-[#101C45]">
                    System Overview
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    Platform connection and resources
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Globe size={17} className="text-slate-400" />
                    <span className="text-sm text-slate-600">
                      API Connection
                    </span>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1.5 text-[11px] font-bold ${
                      apiConnected
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    {apiConnected ? "Connected" : "Disconnected"}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Store size={17} className="text-slate-400" />
                    <span className="text-sm text-slate-600">
                      Registered Shops
                    </span>
                  </div>

                  <span className="text-sm font-extrabold text-[#101C45]">
                    {loading
                      ? "..."
                      : formatNumber(stats.totalShops)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Users size={17} className="text-slate-400" />
                    <span className="text-sm text-slate-600">
                      Active CRM Users
                    </span>
                  </div>

                  <span className="text-sm font-extrabold text-[#101C45]">
                    {loading
                      ? "..."
                      : formatNumber(stats.activeCRM)}
                  </span>
                </div>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => handleNavigation("/admin/settings")}
                  className="flex w-full items-center justify-between text-sm font-semibold text-slate-600 transition hover:text-[#F46B0A]"
                >
                  Platform Settings
                  <ArrowRight size={17} />
                </button>
              </div>
            </div>
          </section>

          {/* RECENT ORDERS, RECENT SHOPS AND PLATFORM ALERTS */}

          <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">

            {/* RECENT ORDERS */}

            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-extrabold text-[#101C45]">
                    Recent Orders
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    Latest orders across all shops
                  </p>
                </div>

                <ShoppingBag
                  size={20}
                  className="text-[#F46B0A]"
                />
              </div>

              {renderRecentOrders()}

              <button
                type="button"
                onClick={() => handleNavigation("/admin/reports")}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-600 transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#F46B0A]"
              >
                View Reports
                <ArrowRight size={16} />
              </button>
            </div>

            {/* RECENT SHOPS */}

            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-extrabold text-[#101C45]">
                    Recent Shops
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    Latest registered partner shops
                  </p>
                </div>

                <Store
                  size={20}
                  className="text-blue-600"
                />
              </div>

              {renderRecentShops()}

              <button
                type="button"
                onClick={() => handleNavigation("/admin/shops")}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-600 transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#F46B0A]"
              >
                View All Shops
                <ArrowRight size={16} />
              </button>
            </div>

            {/* PLATFORM ALERTS */}

            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-6 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-[#101C45]">
                      Platform Alerts
                    </h3>

                    {platformAlerts.length > 0 && (
                      <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-[#F46B0A]">
                        {platformAlerts.length}
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-xs text-slate-400">
                    Important platform updates
                  </p>
                </div>

                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#F46B0A]">
                  <Bell size={19} />
                </div>
              </div>

              {renderPlatformAlerts()}

              <div className="mt-6 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() =>
                    handleNavigation("/admin/customer-approvals")
                  }
                  className="flex w-full items-center justify-between text-sm font-semibold text-slate-600 transition hover:text-[#F46B0A]"
                >
                  Customer Approvals
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </section>

          {/* QUICK ACCESS */}

          <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-r from-[#101C45] to-[#1A3267] p-5 text-white shadow-lg sm:p-7">
            <div className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full border-[35px] border-white/[0.04]" />

            <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <div className="flex items-center gap-2">
                  <Coffee
                    size={23}
                    className="text-[#FF9A3D]"
                  />

                  <h3 className="text-lg font-extrabold sm:text-xl">
                    Your Platform, One Dashboard.
                  </h3>
                </div>

                <p className="mt-2 text-sm leading-6 text-blue-100/80">
                  Manage partner shops, CRM accounts, customer approvals
                  and loyalty activities from your centralized SeatSip
                  control panel.
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => handleNavigation("/admin/crm")}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-bold text-white transition hover:bg-white/20"
                >
                  <Users size={17} />
                  Manage CRM
                </button>

                <button
                  type="button"
                  onClick={() => handleNavigation("/admin/shops")}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF9A3D] to-[#F46B0A] px-4 py-3 text-sm font-bold text-white shadow-md transition hover:brightness-110"
                >
                  <Store size={17} />
                  Manage Shops
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </section>

          {/* FOOTER */}

          <footer className="flex flex-col items-center justify-between gap-2 border-t border-slate-200/70 pb-4 pt-5 text-center sm:flex-row sm:text-left">
            <p className="text-xs text-slate-400">
              © {new Date().getFullYear()} SeatSip. All rights reserved.
            </p>

            <div className="flex items-center gap-2 text-xs text-slate-400">
              <ShieldCheck
                size={14}
                className="text-[#F46B0A]"
              />
              Centralized Platform Administration
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
