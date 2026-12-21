
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Menu,
  Bell,
  Utensils,
  ShoppingCart,
  TrendingUp,
  Armchair,
  ArrowRight,
  Mail,
  RefreshCw,
  Coffee,
  Sparkles,
  Clock3,
  CalendarDays,
  ChevronRight,
  Trophy,
  Package,
  BarChart3,
  Medal,
  LoaderCircle,
} from "lucide-react";

import CRMSidebar from "../../Components/CRM/CRMSidebar";
import api from "../../services/api";

// ========================================
// INITIAL DATA
// ========================================

const INITIAL_SUMMARY = {
  totalOrders: 0,
  newOrders: 0,
  todaySales: 0,
  availableTables: 0,
};

const WEEK_DAYS = [
  { day: "Mon", sales: 0 },
  { day: "Tue", sales: 0 },
  { day: "Wed", sales: 0 },
  { day: "Thu", sales: 0 },
  { day: "Fri", sales: 0 },
  { day: "Sat", sales: 0 },
  { day: "Sun", sales: 0 },
];

// ========================================
// FORMAT CURRENCY (WITHOUT ₹ SYMBOL)
// ========================================

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
};

// ========================================
// FORMAT COMPACT CURRENCY (WITHOUT ₹ SYMBOL)
// ========================================

const formatCompactCurrency = (amount) => {
  const value = Number(amount) || 0;

  if (value >= 100000) {
    return `${(value / 100000).toFixed(1)}L`;
  }

  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)}k`;
  }

  return `${Math.round(value)}`;
};

// ========================================
// ORDER STATUS
// ========================================

const getOrderStatus = (status) => {
  const statusMap = {
    "Order Received": {
      label: "New Order",
      style: "bg-blue-50 text-blue-700 border-blue-100",
      dot: "bg-blue-500",
    },
    Accepted: {
      label: "Accepted",
      style: "bg-indigo-50 text-indigo-700 border-indigo-100",
      dot: "bg-indigo-500",
    },
    Preparing: {
      label: "Preparing",
      style: "bg-amber-50 text-amber-700 border-amber-100",
      dot: "bg-amber-500",
    },
    "Ready to Serve": {
      label: "Ready to Serve",
      style: "bg-emerald-50 text-emerald-700 border-emerald-100",
      dot: "bg-emerald-500",
    },
    Completed: {
      label: "Completed",
      style: "bg-slate-100 text-slate-600 border-slate-200",
      dot: "bg-slate-400",
    },
    Cancelled: {
      label: "Cancelled",
      style: "bg-red-50 text-red-700 border-red-100",
      dot: "bg-red-500",
    },
  };

  return (
    statusMap[status] || {
      label: status || "Unknown",
      style: "bg-gray-100 text-gray-600 border-gray-200",
      dot: "bg-gray-400",
    }
  );
};

// ========================================
// FORMAT RELATIVE TIME
// ========================================

const formatRelativeTime = (date) => {
  if (!date) return "-";

  const timestamp = new Date(date).getTime();

  if (Number.isNaN(timestamp)) return "-";

  const difference = Math.max(0, Date.now() - timestamp);
  const minutes = Math.floor(difference / 60000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);

  if (hours < 24) return `${hours} hr ago`;

  const days = Math.floor(hours / 24);

  return `${days} day${days > 1 ? "s" : ""} ago`;
};

// ========================================
// DASHBOARD DATE
// ========================================

const getCurrentDate = () => {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
};

// ========================================
// WEEKLY SALES CHART
// ========================================

function WeeklySalesChart({ weeklySales, loading }) {
  const chartWidth = 700;
  const chartHeight = 250;

  const paddingLeft = 55;
  const paddingRight = 18;
  const paddingTop = 20;
  const paddingBottom = 40;

  const chartInnerWidth = chartWidth - paddingLeft - paddingRight;
  const chartInnerHeight = chartHeight - paddingTop - paddingBottom;

  const maxSales = Math.max(
    ...weeklySales.map((item) => Number(item.sales) || 0),
    0
  );

  const chartMax = maxSales > 0 ? maxSales * 1.2 : 100;

  const points = weeklySales.map((item, index) => {
    const x =
      paddingLeft +
      (index / Math.max(weeklySales.length - 1, 1)) *
        chartInnerWidth;

    const sales = Number(item.sales) || 0;

    const y =
      paddingTop +
      chartInnerHeight -
      (sales / chartMax) * chartInnerHeight;

    return {
      ...item,
      x,
      y,
      sales,
    };
  });

  const linePath = points
    .map((point, index) => {
      return `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`;
    })
    .join(" ");

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${
          paddingTop + chartInnerHeight
        } L ${points[0].x} ${
          paddingTop + chartInnerHeight
        } Z`
      : "";

  const gridValues = [0, 0.25, 0.5, 0.75, 1];

  if (loading) {
    return (
      <div className="flex h-[280px] flex-col items-center justify-center gap-3">
        <LoaderCircle
          size={28}
          className="animate-spin text-[#FB7500]"
        />
        <p className="text-sm font-medium text-slate-400">
          Loading weekly sales...
        </p>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="overflow-hidden">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="h-auto w-full overflow-visible"
          role="img"
          aria-label="Weekly sales chart from Monday to Sunday"
        >
          <defs>
            <linearGradient
              id="salesAreaGradient"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop
                offset="0%"
                stopColor="#FB7500"
                stopOpacity="0.25"
              />
              <stop
                offset="100%"
                stopColor="#FB7500"
                stopOpacity="0.01"
              />
            </linearGradient>
          </defs>

          {gridValues.map((ratio, index) => {
            const y =
              paddingTop +
              chartInnerHeight -
              ratio * chartInnerHeight;

            const value = chartMax * ratio;

            return (
              <g key={index}>
                <line
                  x1={paddingLeft}
                  y1={y}
                  x2={chartWidth - paddingRight}
                  y2={y}
                  stroke="#E9EDF5"
                  strokeDasharray="4 5"
                />

                <text
                  x={paddingLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  fill="#94A3B8"
                  fontSize="11"
                  fontWeight="500"
                >
                  {formatCompactCurrency(value)}
                </text>
              </g>
            );
          })}

          {maxSales > 0 && (
            <path
              d={areaPath}
              fill="url(#salesAreaGradient)"
            />
          )}

          {maxSales > 0 && (
            <path
              d={linePath}
              fill="none"
              stroke="#FB7500"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {points.map((point, index) => (
            <g key={point.date || index}>
              {maxSales > 0 && (
                <>
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r="9"
                    fill="#FB7500"
                    opacity="0.12"
                  />

                  <circle
                    cx={point.x}
                    cy={point.y}
                    r="4.5"
                    fill="#FB7500"
                    stroke="white"
                    strokeWidth="2"
                  />
                </>
              )}

              <text
                x={point.x}
                y={chartHeight - 12}
                textAnchor="middle"
                fill="#64748B"
                fontSize="12"
                fontWeight="600"
              >
                {point.day}
              </text>
            </g>
          ))}
        </svg>
      </div>

      {maxSales === 0 && (
        <div className="mt-2 rounded-xl bg-slate-50 px-4 py-3 text-center">
          <p className="text-xs font-medium text-slate-500">
            No paid sales recorded this week yet.
          </p>
        </div>
      )}
    </div>
  );
}

// ========================================
// BEST-SELLING PRODUCTS CARD
// ========================================

function BestSellingProducts({ products, loading }) {
  const maximumUnits = Math.max(
    ...products.map(
      (product) => Number(product.unitsSold) || 0
    ),
    1
  );

  const rankStyles = [
    "bg-[#FFECD8] text-[#E56800]",
    "bg-slate-100 text-slate-600",
    "bg-orange-50 text-orange-700",
    "bg-blue-50 text-blue-600",
    "bg-violet-50 text-violet-600",
  ];

  return (
    <section className="overflow-hidden rounded-[24px] border border-slate-200/80 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFECD8] text-[#FB7500]">
            <Trophy size={20} />
          </div>

          <div>
            <h2 className="text-lg font-extrabold text-[#03114C]">
              Best-Selling Products
            </h2>

            <p className="mt-0.5 text-xs text-slate-500">
              Your cafe's most popular menu items
            </p>
          </div>
        </div>

        <span className="rounded-full bg-orange-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#E56800]">
          Top 5
        </span>
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        {loading ? (
          <div className="space-y-5">
            {[1, 2, 3, 4, 5].map((item) => (
              <div
                key={item}
                className="flex animate-pulse items-center gap-3"
              >
                <div className="h-8 w-8 rounded-xl bg-slate-100" />
                <div className="h-[66px] w-[66px] rounded-2xl bg-slate-100" />

                <div className="flex-1 space-y-2">
                  <div className="h-3 w-32 rounded bg-slate-200" />
                  <div className="h-2 w-full rounded bg-slate-100" />
                  <div className="h-2 w-20 rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="flex min-h-[250px] flex-col items-center justify-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EDF2FA] text-[#03114C]">
              <Package size={27} />
            </div>

            <h3 className="mt-4 text-sm font-bold text-[#03114C]">
              No best sellers yet
            </h3>

            <p className="mt-2 max-w-[230px] text-xs leading-5 text-slate-500">
              Your popular products will appear here after
              customers make paid purchases.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {products.map((product, index) => {
              const units = Number(product.unitsSold) || 0;
              const percentage = (units / maximumUnits) * 100;

              return (
                <div
                  key={
                    product.productId ||
                    `${product.productName}-${index}`
                  }
                  className="group flex items-center gap-3 sm:gap-4"
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${
                      rankStyles[index] ||
                      "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {index === 0 ? (
                      <Medal size={18} />
                    ) : (
                      `0${index + 1}`
                    )}
                  </div>

                  <div className="relative h-[66px] w-[66px] shrink-0 overflow-hidden rounded-2xl border border-slate-100 bg-[#EDF2FA]">
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.productName || "Menu product"}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                        onError={(event) => {
                          event.currentTarget.style.display = "none";
                          const fallback = event.currentTarget.nextElementSibling;

                          if (fallback) {
                            fallback.style.display = "flex";
                          }
                        }}
                      />
                    ) : null}

                    <div
                      className={`absolute inset-0 items-center justify-center text-[#03114C] ${
                        product.image ? "hidden" : "flex"
                      }`}
                    >
                      <Utensils size={24} />
                    </div>

                    {index === 0 && (
                      <span className="absolute bottom-1 right-1 rounded-md bg-[#FB7500] p-1 text-white shadow-sm">
                        <Trophy size={10} />
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                      <p className="truncate text-sm font-extrabold text-[#03114C]">
                        {product.productName || "Unnamed Product"}
                      </p>

                      <span className="shrink-0 text-[11px] font-extrabold text-[#FB7500]">
                        {units} sold
                      </span>
                    </div>

                    <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#FB7500] to-[#FFB36D] transition-all duration-700"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-medium text-slate-400">
                        {index === 0 ? "Best seller" : "Popular item"}
                      </span>

                      <span className="text-xs font-bold text-slate-600">
                        {formatCurrency(product.totalSales)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex items-center gap-2 rounded-xl bg-[#FFF8F1] p-3">
          <Sparkles size={15} className="shrink-0 text-[#FB7500]" />

          <p className="text-[11px] leading-5 text-slate-600">
            Ranked by units sold from paid, non-cancelled orders.
          </p>
        </div>
      </div>
    </section>
  );
}

// ========================================
// WEEKLY SALES CARD
// ========================================

function WeeklySalesCard({ weeklySales, loading }) {
  const totalWeeklySales = useMemo(() => {
    return weeklySales.reduce(
      (total, item) => total + (Number(item.sales) || 0),
      0
    );
  }, [weeklySales]);

  const bestDay = useMemo(() => {
    if (!weeklySales.length) return null;

    return weeklySales.reduce((best, current) => {
      return Number(current.sales) > Number(best.sales)
        ? current
        : best;
    }, weeklySales[0]);
  }, [weeklySales]);

  return (
    <section className="overflow-hidden rounded-[24px] border border-slate-200/80 bg-white shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDF2FA] text-[#03114C]">
            <BarChart3 size={20} />
          </div>

          <div>
            <h2 className="text-lg font-extrabold text-[#03114C]">
              Weekly Sales
            </h2>

            <p className="mt-0.5 text-xs text-slate-500">
              Your sales performance this week
            </p>
          </div>
        </div>

        <span className="rounded-full bg-blue-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-blue-700">
          Mon - Sun
        </span>
      </div>

      <div className="p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-400">
              Total weekly sales
            </p>

            <p className="mt-1 text-2xl font-extrabold tracking-tight text-[#03114C] sm:text-3xl">
              {loading ? "..." : formatCurrency(totalWeeklySales)}
            </p>
          </div>

          <div className="rounded-xl bg-emerald-50 px-3 py-2">
            <div className="flex items-center gap-1.5 text-emerald-700">
              <TrendingUp size={14} />

              <span className="text-[10px] font-bold">
                {bestDay && Number(bestDay.sales) > 0
                  ? `Best: ${bestDay.day}`
                  : "This week"}
              </span>
            </div>
          </div>
        </div>

        <WeeklySalesChart
          weeklySales={weeklySales}
          loading={loading}
        />

        <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4">
          <span className="h-2 w-2 rounded-full bg-[#FB7500]" />

          <p className="text-[11px] font-medium text-slate-500">
            Daily revenue from paid, non-cancelled orders
          </p>
        </div>
      </div>
    </section>
  );
}

// ========================================
// CRM DASHBOARD
// ========================================

export default function CRMDashboard() {
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [crmUser, setCrmUser] = useState(null);
  const [assignedCafes, setAssignedCafes] = useState([]);

  const [summary, setSummary] = useState(INITIAL_SUMMARY);
  const [recentOrders, setRecentOrders] = useState([]);

  const [bestSellingProducts, setBestSellingProducts] = useState([]);
  const [weeklySales, setWeeklySales] = useState(WEEK_DAYS);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ========================================
  // LOAD DASHBOARD DATA
  // ========================================

  const loadDashboard = useCallback(async () => {
    try {
      setError("");

      const token = sessionStorage.getItem("platerCRMToken");
      const storedUser = sessionStorage.getItem("platerCRMUser");
      const storedCafes = sessionStorage.getItem(
        "platerCRMAssignedCafes"
      );

      if (!token || !storedUser) {
        navigate("/crm/login", { replace: true });
        return;
      }

      const parsedUser = JSON.parse(storedUser);
      const parsedCafes = storedCafes
        ? JSON.parse(storedCafes)
        : [];

      if (!parsedUser?.id && !parsedUser?._id) {
        throw new Error("Invalid CRM session information.");
      }

      if (!Array.isArray(parsedCafes)) {
        throw new Error("Invalid assigned cafe information.");
      }

      setCrmUser(parsedUser);
      setAssignedCafes(parsedCafes);

      const response = await api.get("/crm/dashboard", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Unable to load dashboard."
        );
      }

      const dashboardData = response.data.data || {};

      setSummary({
        ...INITIAL_SUMMARY,
        ...(dashboardData.summary || {}),
      });

      setRecentOrders(
        Array.isArray(dashboardData.recentOrders)
          ? dashboardData.recentOrders
          : []
      );

      setBestSellingProducts(
        Array.isArray(dashboardData.bestSellingProducts)
          ? dashboardData.bestSellingProducts
          : []
      );

      setWeeklySales(
        Array.isArray(dashboardData.weeklySales)
          ? dashboardData.weeklySales
          : WEEK_DAYS
      );

    } catch (err) {
      console.error("CRM Dashboard Error:", err);

      if (
        err.response?.status === 401 ||
        err.response?.status === 403
      ) {
        sessionStorage.removeItem("platerCRMToken");
        sessionStorage.removeItem("platerCRMUser");
        sessionStorage.removeItem("platerCRMAssignedCafes");

        navigate("/crm/login", { replace: true });
        return;
      }

      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load dashboard data."
      );
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // ========================================
  // GUEST MENU
  // ========================================

  const handleGuestMenu = () => {
    const assignedCafe = assignedCafes[0];

    const cafeId =
      typeof assignedCafe?.cafeId === "object"
        ? assignedCafe?.cafeId?._id
        : assignedCafe?.cafeId;

    if (!cafeId) {
      alert("No active cafe is assigned to your CRM account.");
      return;
    }

    navigate("/customer/home", {
      state: {
        cafeId,
        cafeName: assignedCafe.cafeName,
        guest: true,
        source: "crm",
      },
    });
  };

  // ========================================
  // REFRESH
  // ========================================

  const handleRefresh = () => {
    setLoading(true);
    loadDashboard();
  };

  // ========================================
  // USER DETAILS
  // ========================================

  const userName =
    crmUser?.name ||
    crmUser?.fullName ||
    "CRM User";

  const userEmail = crmUser?.email || "";

  const cafeName =
    assignedCafes[0]?.cafeName || "No assigned cafe";

  const firstName = userName.split(" ")[0];

  // ========================================
  // KPI CARDS
  // ========================================

  const dashboardCards = [
    {
      title: "Total Orders",
      value: summary.totalOrders,
      description: "Orders received",
      icon: ShoppingCart,
      iconBackground: "bg-orange-50",
      iconColor: "text-[#FB7500]",
      accent: "bg-[#FB7500]",
    },
    {
      title: "New Orders",
      value: summary.newOrders,
      description: "Waiting for attention",
      icon: Bell,
      iconBackground: "bg-blue-50",
      iconColor: "text-blue-600",
      accent: "bg-blue-500",
    },
    {
      title: "Today's Sales",
      value: formatCurrency(summary.todaySales),
      description: "Sales generated today",
      icon: TrendingUp,
      iconBackground: "bg-emerald-50",
      iconColor: "text-emerald-600",
      accent: "bg-emerald-500",
    },
    {
      title: "Available Tables",
      value: summary.availableTables,
      description: "Tables ready for guests",
      icon: Armchair,
      iconBackground: "bg-violet-50",
      iconColor: "text-violet-600",
      accent: "bg-violet-600",
    },
  ];

  // ========================================
  // UI
  // ========================================

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F4F6FB] font-sans text-[#17213B]">
      <CRMSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="min-h-screen w-full lg:ml-64 lg:w-[calc(100%-16rem)]">

        {/* TOP HEADER */}
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="rounded-xl p-2 text-[#03114C] transition hover:bg-slate-100 lg:hidden"
            >
              <Menu size={22} />
            </button>

            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#03114C] text-white shadow-sm">
                <Coffee size={19} />
              </div>

              <div className="min-w-0">
                <p className="truncate text-lg font-extrabold tracking-tight text-[#03114C]">
                  SeatSip
                  <span className="ml-1 font-semibold text-[#FB7500]">
                    Partner
                  </span>
                </p>

                <p className="hidden text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400 sm:block">
                  Cafe management workspace
                </p>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3 sm:gap-5">
            <button
              type="button"
              onClick={handleGuestMenu}
              className="flex items-center gap-2 rounded-xl bg-[#FB7500] px-3 py-2.5 text-xs font-bold text-white shadow-sm shadow-orange-200 transition hover:-translate-y-0.5 hover:bg-[#E56800] sm:px-4 sm:text-sm"
            >
              <Utensils size={16} />
              <span className="hidden sm:inline">Guest Menu</span>
              <span className="sm:hidden">Menu</span>
            </button>

            <button
              type="button"
              aria-label="Notifications"
              className="relative flex h-10 w-10 items-center justify-center rounded-xl text-[#03114C] transition hover:bg-[#EDF2FA]"
            >
              <Bell size={21} />

              {summary.newOrders > 0 && (
                <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#FB7500]" />
              )}
            </button>

            <div className="hidden items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 sm:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="text-xs font-bold text-emerald-700">
                Online
              </span>
            </div>
          </div>
        </header>

        {/* DASHBOARD CONTENT */}
        <main className="mx-auto w-full max-w-[1400px] space-y-7 p-4 sm:p-6 lg:p-8">

          {/* WELCOME HERO */}
          <section className="relative overflow-hidden rounded-[26px] bg-[#03114C] p-6 text-white shadow-xl shadow-blue-950/10 sm:p-8 lg:p-9">
            <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/[0.04]" />
            <div className="pointer-events-none absolute -bottom-28 right-36 h-64 w-64 rounded-full bg-[#FB7500]/10 blur-3xl" />

            <div className="relative z-10 flex flex-col justify-between gap-7 md:flex-row md:items-center">
              <div className="min-w-0">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5">
                  <Sparkles size={14} className="text-[#FFAA59]" />
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-100">
                    Partner dashboard
                  </span>
                </div>

                <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-[38px]">
                  Welcome back, {firstName}!
                </h1>

                <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100/80 sm:text-base">
                  Here's what's happening at your cafe today. Let's make
                  every guest experience exceptional.
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
                  <div className="flex items-center gap-2 text-sm text-blue-100">
                    <Coffee size={16} className="text-[#FFAA59]" />
                    <span className="font-semibold text-white">
                      {cafeName}
                    </span>
                  </div>

                  {userEmail && (
                    <div className="flex min-w-0 items-center gap-2 text-sm text-blue-100/70">
                      <Mail size={15} />
                      <span className="truncate">{userEmail}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 flex-col gap-3 md:items-end">
                <div className="flex items-center gap-2 text-sm font-medium text-blue-100/80">
                  <CalendarDays size={16} />
                  {getCurrentDate()}
                </div>

                <button
                  type="button"
                  onClick={() => navigate("/crm/orders")}
                  className="flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#03114C] shadow-lg transition hover:-translate-y-0.5 hover:bg-[#FFECD8]"
                >
                  Manage Orders
                  <ArrowRight size={17} />
                </button>
              </div>
            </div>
          </section>

          {/* OVERVIEW */}
          <section>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FB7500]">
                  Overview
                </p>

                <h2 className="mt-1 text-xl font-extrabold tracking-tight text-[#03114C] sm:text-2xl">
                  Your Cafe at a Glance
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  A quick overview of your cafe's performance.
                </p>
              </div>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={loading}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-600 shadow-sm transition hover:border-[#FB7500] hover:text-[#FB7500] disabled:opacity-50"
              >
                <RefreshCw
                  size={14}
                  className={loading ? "animate-spin" : ""}
                />
                Refresh Data
              </button>
            </div>

            {error && (
              <div className="mb-5 flex flex-col justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center">
                <p className="text-sm font-medium text-red-700">
                  {error}
                </p>

                <button
                  type="button"
                  onClick={handleRefresh}
                  className="flex shrink-0 items-center gap-2 self-start rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-red-700"
                >
                  <RefreshCw size={14} />
                  Try Again
                </button>
              </div>
            )}

            {/* KPI CARDS */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {dashboardCards.map((card) => {
                const Icon = card.icon;

                return (
                  <div
                    key={card.title}
                    className="group relative min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-orange-200 hover:shadow-lg hover:shadow-slate-200/60 sm:p-6"
                  >
                    <div
                      className={`absolute left-0 top-0 h-full w-1 ${card.accent} opacity-0 transition group-hover:opacity-100`}
                    />

                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-500">
                          {card.title}
                        </p>

                        <p className="mt-3 break-words text-2xl font-extrabold tracking-tight text-[#03114C] sm:text-[30px]">
                          {loading ? "..." : card.value}
                        </p>

                        <p className="mt-2 text-xs font-medium text-slate-400">
                          {card.description}
                        </p>
                      </div>

                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${card.iconBackground} ${card.iconColor} transition duration-300 group-hover:scale-110`}
                      >
                        <Icon size={23} strokeWidth={2.2} />
                      </div>
                    </div>

                    {card.title === "New Orders" &&
                      summary.newOrders > 0 && (
                        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-2.5 py-1 text-[10px] font-bold text-[#E56800]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#FB7500]" />
                          Needs attention
                        </div>
                      )}

                    <div className="mt-5 h-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full w-1/3 rounded-full ${card.accent} opacity-70`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* PERFORMANCE ANALYTICS */}
          <section>
            <div className="mb-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FB7500]">
                Performance insights
              </p>

              <h2 className="mt-1 text-xl font-extrabold tracking-tight text-[#03114C] sm:text-2xl">
                Sales & Product Analytics
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Understand your popular products and weekly revenue.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              <BestSellingProducts
                products={bestSellingProducts}
                loading={loading}
              />

              <WeeklySalesCard
                weeklySales={weeklySales}
                loading={loading}
              />
            </div>
          </section>

          {/* RECENT ORDERS */}
          <section className="overflow-hidden rounded-[24px] border border-slate-200/80 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-7">
              <div>
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFECD8] text-[#FB7500]">
                    <ShoppingCart size={18} />
                  </div>

                  <h2 className="text-lg font-extrabold text-[#03114C] sm:text-xl">
                    Recent Orders
                  </h2>
                </div>

                <p className="mt-2 text-xs text-slate-500 sm:text-sm">
                  Keep track of the latest orders from your guests.
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigate("/crm/orders")}
                className="group flex items-center gap-2 rounded-xl bg-[#03114C] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#FB7500] sm:text-sm"
              >
                View All Orders

                <ChevronRight
                  size={16}
                  className="transition group-hover:translate-x-1"
                />
              </button>
            </div>

            <div className="p-4 sm:p-6">
              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((item) => (
                    <div
                      key={item}
                      className="animate-pulse rounded-2xl border border-slate-100 p-5"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="space-y-3">
                          <div className="h-4 w-28 rounded bg-slate-200" />
                          <div className="h-3 w-40 rounded bg-slate-100" />
                        </div>

                        <div className="h-6 w-20 rounded-full bg-slate-100" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : recentOrders.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-[#FAFBFE] px-5 py-12 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EDF2FA] text-[#03114C]">
                    <ShoppingCart size={28} />
                  </div>

                  <h3 className="mt-4 text-base font-bold text-[#03114C]">
                    No orders yet
                  </h3>

                  <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-slate-500">
                    New customer orders will appear here as soon as your
                    cafe receives them.
                  </p>

                  <button
                    type="button"
                    onClick={handleRefresh}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:border-[#FB7500] hover:text-[#FB7500]"
                  >
                    <RefreshCw size={14} />
                    Check Again
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentOrders.map((order, index) => {
                    const statusInfo = getOrderStatus(
                      order.status || order.orderStatus
                    );

                    return (
                      <div
                        key={order.id || order._id || index}
                        className="group rounded-2xl border border-slate-100 bg-white p-4 transition duration-200 hover:border-orange-200 hover:bg-[#FFFCF8] sm:p-5"
                      >
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span
                                className={`h-2.5 w-2.5 shrink-0 rounded-full ${statusInfo.dot}`}
                              />

                              <h3 className="text-sm font-extrabold text-[#03114C] sm:text-base">
                                {order.orderNumber || order.id || "Order"}
                              </h3>

                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-bold ${statusInfo.style}`}
                              >
                                {statusInfo.label}
                              </span>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                              <span className="flex items-center gap-1.5">
                                <Armchair size={14} />
                                {order.table ||
                                  order.tableNumber ||
                                  "Guest Order"}
                              </span>

                              <span className="flex items-center gap-1.5">
                                <Clock3 size={14} />
                                {formatRelativeTime(order.createdAt)}
                              </span>
                            </div>

                            <p className="mt-3 line-clamp-2 break-words text-sm font-medium text-slate-600">
                              {Array.isArray(order.items)
                                ? order.items
                                    .map((item) =>
                                      `${item.productName || item.name || "Item"} × ${item.quantity || 1}`
                                    )
                                    .join(", ")
                                : order.items || "No items"}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center justify-between border-t border-slate-100 pt-3 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                              Order Total
                            </p>

                            <p className="text-lg font-extrabold text-[#03114C]">
                              {formatCurrency(order.totalAmount)}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* BOTTOM INFORMATION */}
          <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="flex items-center gap-4 rounded-2xl border border-orange-100 bg-[#FFECD8]/50 p-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-[#FB7500] shadow-sm">
                <Coffee size={23} />
              </div>

              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-[#03114C]">
                  Your Cafe, Your Control
                </h3>

                <p className="mt-1 text-xs leading-5 text-slate-600">
                  Manage orders, tables, menu items and daily operations
                  from one workspace.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-2xl border border-blue-100 bg-[#EDF2FA] p-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-[#03114C] shadow-sm">
                <TrendingUp size={23} />
              </div>

              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-[#03114C]">
                  Keep Growing with SeatSip
                </h3>

                <p className="mt-1 text-xs leading-5 text-slate-600">
                  Stay updated with your cafe activity and deliver
                  memorable guest experiences.
                </p>
              </div>
            </div>
          </section>

          {/* FOOTER */}
          <footer className="flex flex-col items-center justify-between gap-2 border-t border-slate-200 py-5 text-center sm:flex-row sm:text-left">
            <p className="text-xs font-medium text-slate-400">
              © {new Date().getFullYear()} SeatSip Partner. All rights reserved.
            </p>

            <p className="text-[11px] font-semibold tracking-wide text-slate-400">
              MADE FOR BETTER CAFE EXPERIENCES
            </p>
          </footer>
        </main>
      </div>
    </div>
  );
}
