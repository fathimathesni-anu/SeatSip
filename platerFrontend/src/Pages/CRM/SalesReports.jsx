
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Menu,
  Coffee,
  ArrowUpRight,
  ArrowDownRight,
  Download,
  RefreshCw,
  AlertCircle,
  ShoppingBag,
  CheckCircle2,
  TrendingUp,
  CalendarDays,
  BarChart3,
  FileSpreadsheet,
  Sparkles,
  XCircle,
  Activity,
} from "lucide-react";

import CRMSidebar from "../../Components/CRM/CRMSidebar";
import api from "../../services/api";

// ========================================
// CONSTANTS
// ========================================

const PERIODS = ["Daily", "Weekly", "Monthly"];

const EMPTY_REPORT = {
  totalSales: 0,
  paidSales: 0,
  totalOrders: 0,
  completedOrders: 0,
  cancelledOrders: 0,
  growth: 0,
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));

const formatNumber = (number) =>
  new Intl.NumberFormat("en-IN").format(Number(number || 0));

const formatPercentage = (value) => {
  const number = Number(value || 0);
  return `${number > 0 ? "+" : ""}${number.toFixed(1)}%`;
};

// ========================================
// MAIN COMPONENT
// ========================================

export default function SalesReports() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState("Daily");

  const [report, setReport] = useState(EMPTY_REPORT);
  const [chartData, setChartData] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  // ========================================
  // FETCH REPORT
  // ========================================

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = sessionStorage.getItem("platerCRMToken");

      const response = await api.get("/crm/reports", {
        params: {
          period: selectedPeriod,
        },
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = response.data?.data || response.data;

      setReport({
        ...EMPTY_REPORT,
        ...(result?.summary || {}),
      });

      setChartData(
        Array.isArray(result?.chart) ? result.chart : []
      );
    } catch (err) {
      console.error("Sales Report Error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load sales reports. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [selectedPeriod]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  // ========================================
  // CHART CALCULATIONS
  // ========================================

  const maxSales = useMemo(() => {
    return Math.max(
      ...chartData.map((item) => Number(item.sales || 0)),
      1
    );
  }, [chartData]);

  const totalChartOrders = useMemo(() => {
    return chartData.reduce(
      (total, item) => total + Number(item.orders || 0),
      0
    );
  }, [chartData]);

  const averageOrderValue = useMemo(() => {
    const orders = Number(report.totalOrders || 0);

    if (!orders) return 0;

    return Number(report.totalSales || 0) / orders;
  }, [report.totalSales, report.totalOrders]);

  // ========================================
  // CSV EXPORT
  // ========================================

  const downloadCSV = () => {
    try {
      setDownloading(true);

      const headers = [
        "Period",
        "Sales (INR)",
        "Orders",
      ];

      const rows = chartData.map((item) => [
        item.label || "",
        Number(item.sales || 0),
        Number(item.orders || 0),
      ]);

      const csvContent = [
        headers.join(","),
        ...rows.map((row) =>
          row
            .map((value) =>
              `"${String(value).replace(/"/g, '""')}"`
            )
            .join(",")
        ),
      ].join("\n");

      const blob = new Blob(
        ["\uFEFF" + csvContent],
        {
          type: "text/csv;charset=utf-8;",
        }
      );

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `seatsip-sales-report-${selectedPeriod.toLowerCase()}.csv`;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("CSV Download Error:", err);
      setError("Unable to download the report.");
    } finally {
      setDownloading(false);
    }
  };

  // ========================================
  // STAT CARD
  // ========================================

  const StatCard = ({
    icon,
    title,
    value,
    description,
    iconColor = "orange",
  }) => {
    const colorStyles = {
      orange: "bg-orange-50 text-orange-600",
      blue: "bg-blue-50 text-blue-600",
      green: "bg-emerald-50 text-emerald-600",
      red: "bg-rose-50 text-rose-600",
    };

    return (
      <div className="group relative overflow-hidden rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
        <div className="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-orange-400 to-orange-600 opacity-0 transition-opacity group-hover:opacity-100" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-slate-500">
              {title}
            </p>

            <h3 className="mt-3 text-2xl font-bold tracking-tight text-[#071638]">
              {value}
            </h3>

            <p className="mt-2 text-xs text-slate-400">
              {description}
            </p>
          </div>

          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${colorStyles[iconColor]}`}
          >
            {icon}
          </div>
        </div>
      </div>
    );
  };

  // ========================================
  // LOADING STATE
  // ========================================

  if (loading && !chartData.length) {
    return (
      <div className="min-h-screen bg-[#F5F7FB]">
        <CRMSidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        <div className="flex min-h-screen items-center justify-center lg:ml-72">
          <div className="text-center">
            <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-orange-100 border-t-orange-500" />

            <p className="mt-4 text-sm font-semibold text-slate-600">
              Preparing your sales reports...
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ========================================
  // MAIN UI
  // ========================================

  return (
    <div className="min-h-screen bg-[#F5F7FB]">
      <CRMSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <main className="min-h-screen lg:ml-72">
        {/* HEADER */}
        <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/90 px-4 py-4 backdrop-blur-xl sm:px-7 lg:px-10">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 lg:hidden"
                aria-label="Open sidebar"
              >
                <Menu size={21} />
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Coffee
                    size={17}
                    className="text-orange-500"
                  />

                  <span className="text-xs font-bold uppercase tracking-[0.18em] text-orange-500">
                    SeatSip Partner
                  </span>
                </div>

                <h1 className="mt-1 truncate text-xl font-bold text-[#071638] sm:text-2xl">
                  Sales Reports
                </h1>
              </div>
            </div>

            <button
              onClick={fetchReport}
              disabled={loading}
              className="flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-orange-200 hover:text-orange-600 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />

              <span className="hidden sm:inline">
                Refresh
              </span>
            </button>
          </div>
        </header>

        <div className="space-y-7 px-4 py-6 sm:px-7 lg:px-10">
          {/* INTRODUCTION */}
          <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Business performance
              </p>

              <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#071638] sm:text-3xl">
                Understand your sales.
                <span className="text-orange-500">
                  {" "}Grow smarter.
                </span>
              </h2>

              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
                Track your cafe's sales, completed orders,
                and business performance in one place.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm sm:self-auto">
              {PERIODS.map((period) => (
                <button
                  key={period}
                  onClick={() => setSelectedPeriod(period)}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                    selectedPeriod === period
                      ? "bg-[#071638] text-white shadow-md"
                      : "text-slate-500 hover:bg-slate-50 hover:text-[#071638]"
                  }`}
                >
                  {period}
                </button>
              ))}
            </div>
          </section>

          {/* ERROR MESSAGE */}
          {error && (
            <div className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <AlertCircle
                  size={20}
                  className="mt-0.5 shrink-0 text-rose-500"
                />

                <p className="text-sm font-medium text-rose-700">
                  {error}
                </p>
              </div>

              <button
                onClick={fetchReport}
                className="self-start rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-700 sm:self-auto"
              >
                Try Again
              </button>
            </div>
          )}

          {/* SALES HERO */}
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#071638] via-[#10264F] to-[#193766] p-6 text-white shadow-xl sm:p-8">
            <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/5" />
            <div className="pointer-events-none absolute -bottom-28 right-36 h-64 w-64 rounded-full bg-orange-500/10 blur-3xl" />

            <div className="relative grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-white/10 p-2">
                    <Activity
                      size={18}
                      className="text-orange-400"
                    />
                  </div>

                  <span className="text-xs font-bold uppercase tracking-[0.18em] text-blue-100">
                    {selectedPeriod} performance
                  </span>
                </div>

                <p className="mt-6 text-sm font-medium text-blue-100">
                  Total Sales
                </p>

                <h2 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">
                  {formatCurrency(report.totalSales)}
                </h2>

                <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-2">
                  {Number(report.growth || 0) >= 0 ? (
                    <ArrowUpRight
                      size={16}
                      className="text-emerald-400"
                    />
                  ) : (
                    <ArrowDownRight
                      size={16}
                      className="text-rose-400"
                    />
                  )}

                  <span
                    className={`text-sm font-bold ${
                      Number(report.growth || 0) >= 0
                        ? "text-emerald-300"
                        : "text-rose-300"
                    }`}
                  >
                    {formatPercentage(report.growth)}
                  </span>

                  <span className="text-xs text-blue-100">
                    growth
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
                  <ShoppingBag
                    size={20}
                    className="text-orange-300"
                  />

                  <p className="mt-4 text-2xl font-bold">
                    {formatNumber(report.totalOrders)}
                  </p>

                  <p className="mt-1 text-xs text-blue-100">
                    Total Orders
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
                  <CheckCircle2
                    size={20}
                    className="text-emerald-300"
                  />

                  <p className="mt-4 text-2xl font-bold">
                    {formatNumber(report.completedOrders)}
                  </p>

                  <p className="mt-1 text-xs text-blue-100">
                    Completed Orders
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* KPI CARDS */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={<TrendingUp size={20} />}
              title="Paid Sales"
              value={formatCurrency(report.paidSales)}
              description="Verified paid orders"
              iconColor="orange"
            />

            <StatCard
              icon={<ShoppingBag size={20} />}
              title="Total Orders"
              value={formatNumber(report.totalOrders)}
              description="Orders received"
              iconColor="blue"
            />

            <StatCard
              icon={<CheckCircle2 size={20} />}
              title="Completed Orders"
              value={formatNumber(report.completedOrders)}
              description="Successfully completed"
              iconColor="green"
            />

            <StatCard
              icon={<XCircle size={20} />}
              title="Cancelled Orders"
              value={formatNumber(report.cancelledOrders)}
              description="Cancelled orders"
              iconColor="red"
            />
          </section>

          {/* CHART SECTION */}
          <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <div className="rounded-xl bg-orange-50 p-2.5 text-orange-600">
                    <BarChart3 size={20} />
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-[#071638]">
                      Sales Overview
                    </h3>

                    <p className="text-xs text-slate-400">
                      Sales performance by {selectedPeriod.toLowerCase()} period
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 self-start rounded-lg bg-orange-50 px-3 py-2">
                <span className="h-2 w-2 rounded-full bg-orange-500" />

                <span className="text-xs font-semibold text-orange-700">
                  Sales
                </span>
              </div>
            </div>

            {chartData.length > 0 ? (
              <div className="mt-8">
                <div className="flex h-64 items-end gap-2 border-b border-l border-slate-100 px-2 pb-0 sm:gap-4 sm:px-4">
                  {chartData.map((item, index) => {
                    const sales = Number(item.sales || 0);

                    const height = Math.max(
                      (sales / maxSales) * 100,
                      sales > 0 ? 3 : 0
                    );

                    return (
                      <div
                        key={`${item.label || "period"}-${index}`}
                        className="group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                      >
                        {/* TOOLTIP */}
                        <div className="pointer-events-none absolute bottom-full z-10 mb-3 hidden min-w-28 rounded-xl bg-[#071638] p-3 text-center text-white shadow-xl group-hover:block">
                          <p className="text-[10px] font-medium text-blue-200">
                            {item.label}
                          </p>

                          <p className="mt-1 text-sm font-bold">
                            {formatCurrency(sales)}
                          </p>

                          <p className="mt-1 text-[10px] text-blue-200">
                            {formatNumber(item.orders)} orders
                          </p>
                        </div>

                        {/* BAR */}
                        <div
                          className="relative w-full max-w-14 rounded-t-lg bg-gradient-to-t from-orange-600 to-orange-400 transition-all duration-500 group-hover:from-[#071638] group-hover:to-blue-500"
                          style={{
                            height: `${height}%`,
                            minHeight: sales > 0 ? "5px" : "0px",
                          }}
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="mt-3 flex gap-2 px-2 sm:gap-4 sm:px-4">
                  {chartData.map((item, index) => (
                    <div
                      key={`${item.label || "label"}-${index}`}
                      className="min-w-0 flex-1 text-center"
                    >
                      <span className="block truncate text-[10px] font-medium text-slate-400 sm:text-xs">
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                  <div>
                    <p className="text-xs text-slate-400">
                      Orders represented in chart
                    </p>

                    <p className="mt-1 text-lg font-bold text-[#071638]">
                      {formatNumber(totalChartOrders)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">
                      Average order value
                    </p>

                    <p className="mt-1 text-lg font-bold text-[#071638]">
                      {formatCurrency(averageOrderValue)}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex min-h-56 flex-col items-center justify-center text-center">
                <div className="rounded-2xl bg-slate-50 p-4 text-slate-400">
                  <BarChart3 size={30} />
                </div>

                <p className="mt-4 font-semibold text-slate-600">
                  No sales data available
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Sales information will appear here when available.
                </p>
              </div>
            )}
          </section>

          {/* INSIGHTS */}
          <section className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-3xl border border-orange-100 bg-gradient-to-br from-orange-50 to-white p-6">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-orange-100 p-2.5 text-orange-600">
                  <Sparkles size={20} />
                </div>

                <div>
                  <h3 className="font-bold text-[#071638]">
                    Sales Insights
                  </h3>

                  <p className="text-xs text-slate-500">
                    Your business at a glance
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <div className="flex items-center justify-between rounded-xl bg-white p-3">
                  <span className="text-sm text-slate-500">
                    Average Order Value
                  </span>

                  <span className="font-bold text-[#071638]">
                    {formatCurrency(averageOrderValue)}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-white p-3">
                  <span className="text-sm text-slate-500">
                    Order Completion
                  </span>

                  <span className="font-bold text-[#071638]">
                    {report.totalOrders
                      ? `${(
                          (Number(report.completedOrders || 0) /
                            Number(report.totalOrders)) *
                          100
                        ).toFixed(1)}%`
                      : "0%"}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
                  <CalendarDays size={20} />
                </div>

                <div>
                  <h3 className="font-bold text-[#071638]">
                    Report Summary
                  </h3>

                  <p className="text-xs text-slate-400">
                    Selected reporting period
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-500">
                    Selected Period
                  </span>

                  <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                    {selectedPeriod}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-500">
                    Total Sales
                  </span>

                  <span className="font-bold text-[#071638]">
                    {formatCurrency(report.totalSales)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-500">
                    Paid Sales
                  </span>

                  <span className="font-bold text-emerald-600">
                    {formatCurrency(report.paidSales)}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* EXPORT */}
          <section className="flex flex-col justify-between gap-5 rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
            <div className="flex items-center gap-4">
              <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-600">
                <FileSpreadsheet size={25} />
              </div>

              <div>
                <h3 className="font-bold text-[#071638]">
                  Export Sales Report
                </h3>

                <p className="mt-1 text-xs leading-5 text-slate-400">
                  Download your {selectedPeriod.toLowerCase()} sales
                  data as a CSV spreadsheet.
                </p>
              </div>
            </div>

            <button
              onClick={downloadCSV}
              disabled={downloading || !chartData.length}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#071638] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-950/10 transition hover:bg-orange-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {downloading ? (
                <RefreshCw size={17} className="animate-spin" />
              ) : (
                <Download size={17} />
              )}

              {downloading ? "Preparing..." : "Download CSV"}
            </button>
          </section>

          {/* FOOTER */}
          <footer className="flex flex-col items-center justify-between gap-2 border-t border-slate-200 py-5 text-center sm:flex-row sm:text-left">
            <p className="text-xs text-slate-400">
              © {new Date().getFullYear()} SeatSip Partner. All rights reserved.
            </p>

            <p className="text-xs font-medium text-slate-400">
              Sales Reports · {selectedPeriod}
            </p>
          </footer>
        </div>
      </main>
    </div>
  );
}
