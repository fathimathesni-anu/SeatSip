import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Armchair,
  Bell,
  CheckCircle2,
  ChevronDown,
  CircleCheck,
  CircleX,
  Coffee,
  Download,
  ExternalLink,
  Hash,
  LayoutGrid,
  LoaderCircle,
  MapPin,
  Menu,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  ScanLine,
  Search,
  Sparkles,
  Store,
  X,
} from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";

import AdminSidebar from "../../Components/Admin/AdminSidebar";
import api from "../../services/api";

// ========================================
// HELPERS
// ========================================

const getTableLabel = (tableNumber) => {
  const value = String(tableNumber || "").trim();
  if (/^table\s+/i.test(value)) return value;
  if (/^\d+$/.test(value)) return `Table ${value}`;
  return value || "Table";
};

const extractNumericPart = (tableNumber) => {
  const match = String(tableNumber || "").match(/\d+/);
  return match ? parseInt(match[0], 10) : Number.MAX_SAFE_INTEGER;
};

const toSlug = (value, fallback) =>
  String(value || fallback)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || fallback;

const PRINT_STYLES = `
  @media print {
    @page {
      size: A4;
      margin: 12mm;
    }

    body {
      background: white !important;
    }

    body * {
      visibility: hidden;
    }

    #printable-qr-grid,
    #printable-qr-grid * {
      visibility: visible;
    }

    #printable-qr-grid {
      position: absolute;
      left: 0;
      top: 0;
      width: 100%;
      display: grid !important;
      grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
      gap: 16px !important;
      padding: 0 !important;
    }

    .print-qr-card {
      break-inside: avoid;
      page-break-inside: avoid;
      box-shadow: none !important;
      border: 1px solid #e2e8f0 !important;
    }

    .no-print {
      display: none !important;
    }
  }
`;

// ========================================
// SUBCOMPONENTS
// ========================================

function SummaryCard({ title, value, subtitle, icon: Icon, tone }) {
  const tones = {
    navy: {
      blob: "bg-blue-50",
      badge: "bg-blue-50 text-[#101C45]",
      value: "text-[#101C45]",
    },
    emerald: {
      blob: "bg-emerald-50",
      badge: "bg-emerald-50 text-emerald-600",
      value: "text-emerald-600",
    },
    red: {
      blob: "bg-red-50",
      badge: "bg-red-50 text-red-500",
      value: "text-red-500",
    },
  };

  const palette = tones[tone] || tones.navy;

  return (
    <div className="relative overflow-hidden rounded-[22px] border border-slate-200/80 bg-white p-5 shadow-sm">
      <div
        className={`absolute -right-5 -top-5 h-24 w-24 rounded-full ${palette.blob}`}
      />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-xs font-bold text-slate-400">{title}</p>
          <p className={`mt-3 text-3xl font-black ${palette.value}`}>
            {value}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">{subtitle}</p>
        </div>
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${palette.badge}`}
        >
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function AddTableModal({
  isOpen,
  cafeName,
  tableNumber,
  error,
  submitting,
  onChangeTableNumber,
  onClose,
  onSubmit,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#101C45]/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-[28px] border border-white/50 bg-white shadow-2xl shadow-[#101C45]/20">
        <div className="relative overflow-hidden bg-[#101C45] px-6 py-6 text-white">
          <div className="absolute -right-5 -top-10 h-36 w-36 rounded-full bg-white/[0.05]" />
          <div className="relative flex items-start justify-between gap-3">
            <div>
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
                <QrCode size={23} className="text-[#FF9A54]" />
              </div>
              <h3 className="text-lg font-black">Create a new table</h3>
              <p className="mt-1 text-xs text-blue-100/70">
                Generate a unique QR code for your cafe.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 transition hover:bg-white/20 disabled:opacity-40"
              aria-label="Close modal"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <form onSubmit={onSubmit} className="space-y-5 p-6">
          <div className="flex items-center gap-3 rounded-xl border border-orange-100 bg-orange-50 p-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white">
              <Store size={19} className="text-[#F46B0A]" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-orange-500">
                Selected cafe
              </p>
              <p className="truncate text-sm font-extrabold text-[#101C45]">
                {cafeName}
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="tableNumberInput"
              className="mb-2 block text-xs font-extrabold text-[#101C45]"
            >
              Table number
            </label>
            <div className="relative">
              <Hash
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                id="tableNumberInput"
                type="text"
                required
                autoFocus
                value={tableNumber}
                onChange={(event) => onChangeTableNumber(event.target.value)}
                placeholder="e.g. 07"
                disabled={submitting}
                className="h-12 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-10 pr-4 text-sm font-bold text-[#101C45] outline-none transition focus:border-[#F46B0A]/50 focus:bg-white focus:ring-4 focus:ring-orange-500/10"
              />
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
              A unique QR token will be generated automatically when you create
              this table.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-100 bg-red-50 p-3.5 text-xs font-semibold text-red-600">
              <AlertCircle size={17} className="shrink-0" />
              <p>{error}</p>
            </div>
          )}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-11 flex-1 rounded-xl border border-slate-200 bg-white text-xs font-extrabold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-11 flex-[1.4] items-center justify-center gap-2 rounded-xl bg-[#F46B0A] text-xs font-extrabold text-white shadow-lg shadow-orange-500/20 transition hover:bg-[#DF5D00] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <LoaderCircle size={15} className="animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <CheckCircle2 size={15} />
                  Generate QR
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ========================================
// MAIN COMPONENT
// ========================================

export default function TablesAndQRCodes() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [cafes, setCafes] = useState([]);
  const [selectedCafeId, setSelectedCafeId] = useState("");
  const [tables, setTables] = useState([]);

  const [searchQuery, setSearchQuery] = useState("");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newTableNumber, setNewTableNumber] = useState("");

  const [cafesLoading, setCafesLoading] = useState(true);
  const [tablesLoading, setTablesLoading] = useState(false);
  const [creatingTable, setCreatingTable] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");
  const [toastMsg, setToastMsg] = useState("");

  const qrRefs = useRef({});
  const toastTimer = useRef(null);

  const activeCafe = useMemo(
    () => cafes.find((cafe) => cafe._id === selectedCafeId) || null,
    [cafes, selectedCafeId]
  );

  const showToast = useCallback((message) => {
    setToastMsg(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(""), 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const fetchCafes = useCallback(async () => {
    setCafesLoading(true);
    setError("");

    try {
      const response = await api.get("/admin/cafes");
      const cafeList = response.data?.cafes || [];
      setCafes(cafeList);

      if (cafeList.length > 0) {
        setSelectedCafeId((previousId) => {
          const exists = cafeList.some((cafe) => cafe._id === previousId);
          return exists ? previousId : cafeList[0]._id;
        });
      } else {
        setSelectedCafeId("");
        setTables([]);
      }

      return cafeList;
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load cafes. Please try again."
      );
      return [];
    } finally {
      setCafesLoading(false);
    }
  }, []);

  const fetchTablesForCafe = useCallback(async (cafeId) => {
    if (!cafeId) {
      setTables([]);
      return;
    }

    setTablesLoading(true);
    setError("");

    try {
      const response = await api.get(`/admin/tables/${cafeId}`);
      setTables(response.data?.tables || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load tables for this cafe."
      );
      setTables([]);
    } finally {
      setTablesLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCafes();
  }, [fetchCafes]);

  useEffect(() => {
    if (!selectedCafeId) {
      setTables([]);
      return;
    }
    fetchTablesForCafe(selectedCafeId);
  }, [selectedCafeId, fetchTablesForCafe]);

  const visibleTables = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return [...tables]
      .sort(
        (a, b) =>
          extractNumericPart(a.tableNumber) - extractNumericPart(b.tableNumber)
      )
      .filter((table) => {
        if (!query) return true;
        const label = getTableLabel(table.tableNumber).toLowerCase();
        const qrUrl = String(table.qrUrl || "").toLowerCase();
        const status = String(table.status || "").toLowerCase();
        return (
          label.includes(query) ||
          qrUrl.includes(query) ||
          status.includes(query)
        );
      });
  }, [tables, searchQuery]);

  const totalTables = tables.length;
  const availableTables = tables.filter((t) => t.status === "Available").length;
  const unavailableTables = tables.filter(
    (t) => t.status === "Unavailable"
  ).length;
  const previewUrl = visibleTables[0]?.qrUrl || tables[0]?.qrUrl || "";

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const cafeList = await fetchCafes();
      const cafeStillExists = cafeList.some((c) => c._id === selectedCafeId);
      const cafeIdToRefresh = cafeStillExists
        ? selectedCafeId
        : cafeList[0]?._id;

      if (cafeIdToRefresh) {
        await fetchTablesForCafe(cafeIdToRefresh);
      } else {
        setTables([]);
      }
      showToast("Your table data is up to date.");
    } finally {
      setRefreshing(false);
    }
  };

  const handleDownloadQR = (table) => {
    const canvas = qrRefs.current[table._id]?.querySelector("canvas");
    if (!canvas) {
      showToast("QR code is not available.");
      return;
    }

    const padding = 32;
    const footerHeight = 65;
    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = canvas.width + padding * 2;
    exportCanvas.height = canvas.height + padding * 2 + footerHeight;

    const context = exportCanvas.getContext("2d");
    if (!context) {
      showToast("Unable to prepare the QR image.");
      return;
    }

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    context.drawImage(canvas, padding, padding);

    context.fillStyle = "#101C45";
    context.font = "bold 18px sans-serif";
    context.textAlign = "center";
    context.fillText(
      `${activeCafe?.cafeName || "SeatSip"} - ${getTableLabel(table.tableNumber)}`,
      exportCanvas.width / 2,
      canvas.height + padding + 28
    );

    context.fillStyle = "#64748b";
    context.font = "12px sans-serif";
    context.fillText(
      `Table ID: ${table.tableNumber}`,
      exportCanvas.width / 2,
      canvas.height + padding + 48
    );

    const safeCafeName = toSlug(activeCafe?.cafeName, "cafe");
    const safeTableName = toSlug(getTableLabel(table.tableNumber), "table");

    const link = document.createElement("a");
    link.download = `${safeCafeName}-${safeTableName}-qr.png`;
    link.href = exportCanvas.toDataURL("image/png");
    link.click();

    showToast(`Downloaded ${getTableLabel(table.tableNumber)} QR code.`);
  };

  const handlePrintAll = () => {
    if (visibleTables.length === 0) {
      showToast("No QR codes available to print.");
      return;
    }
    window.print();
  };

  const handleOpenAddModal = () => {
    if (!activeCafe) {
      showToast("Please select a cafe first.");
      return;
    }
    if (activeCafe.status !== "Active") {
      showToast("Cannot add tables to an inactive cafe.");
      return;
    }

    const highestNumber = tables.reduce((maximum, table) => {
      const parsed = extractNumericPart(table.tableNumber);
      return parsed === Number.MAX_SAFE_INTEGER
        ? maximum
        : Math.max(maximum, parsed);
    }, 0);

    setNewTableNumber(String(highestNumber + 1).padStart(2, "0"));
    setModalError("");
    setAddModalOpen(true);
  };

  const handleCloseModal = () => {
    setAddModalOpen(false);
    setModalError("");
  };

  const handleAddTable = async (event) => {
    event.preventDefault();
    setModalError("");

    if (!selectedCafeId || !activeCafe) {
      setModalError("Please select a cafe.");
      return;
    }

    const cleanTableNumber = newTableNumber.trim();
    if (!cleanTableNumber) {
      setModalError("Please enter a table number.");
      return;
    }

    const isDuplicate = tables.some(
      (table) =>
        String(table.tableNumber).trim().toLowerCase() ===
        cleanTableNumber.toLowerCase()
    );
    if (isDuplicate) {
      setModalError(
        `${getTableLabel(cleanTableNumber)} already exists in ${activeCafe.cafeName}.`
      );
      return;
    }

    setCreatingTable(true);
    try {
      const response = await api.post("/admin/tables", {
        cafeId: selectedCafeId,
        tableNumber: cleanTableNumber,
      });

      if (!response.data?.success || !response.data?.table) {
        throw new Error(response.data?.message || "Unable to create table.");
      }

      const createdTable = response.data.table;
      setTables((previous) => [...previous, createdTable]);
      setNewTableNumber("");
      handleCloseModal();
      showToast(`${getTableLabel(createdTable.tableNumber)} created successfully!`);
    } catch (err) {
      setModalError(
        err.response?.data?.message || err.message || "Failed to create table."
      );
    } finally {
      setCreatingTable(false);
    }
  };

  if (cafesLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F6FB]">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-lg">
          <LoaderCircle size={30} className="animate-spin text-[#F46B0A]" />
        </div>
        <h2 className="mt-5 text-lg font-extrabold text-[#101C45]">
          Preparing your workspace
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Loading your cafes and table information...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#F4F6FB]">
      <style>{PRINT_STYLES}</style>

      <div className="no-print">
        <AdminSidebar
          sidebarOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />
      </div>

      <div className="flex min-h-screen flex-col lg:pl-64">
        <header className="no-print sticky top-0 z-30 flex h-[72px] items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-7">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu size={21} />
            </button>

            <div className="relative w-full max-w-md">
              <Search
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search tables, status or QR links..."
                className="h-10 w-full rounded-xl border border-transparent bg-[#F4F6FB] pl-10 pr-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#F46B0A]/40 focus:bg-white focus:ring-4 focus:ring-[#F46B0A]/10"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            {previewUrl && (
              <a
                href={previewUrl}
                target="_blank"
                rel="noreferrer"
                className="hidden h-10 items-center gap-2 rounded-xl bg-orange-50 px-4 text-xs font-bold text-[#D95A00] transition hover:bg-orange-100 sm:inline-flex"
              >
                <ExternalLink size={15} />
                Customer preview
              </a>
            )}

            <button
              type="button"
              aria-label="Notifications"
              className="relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100"
            >
              <Bell size={19} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-[#F46B0A]" />
            </button>

            <div className="hidden items-center gap-2.5 border-l border-slate-200 pl-3 sm:flex">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#101C45] text-xs font-extrabold text-white shadow-sm">
                AM
              </div>
              <div>
                <p className="text-xs font-extrabold text-[#101C45]">
                  Admin Manager
                </p>
                <p className="text-[10px] text-slate-400">Super Admin</p>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1500px] flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
          <section className="no-print flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="mb-2 flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-100">
                  <QrCode size={17} className="text-[#F46B0A]" />
                </span>
                <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#F46B0A]">
                  Cafe Operations
                </span>
              </div>
              <h1 className="text-2xl font-black tracking-tight text-[#101C45] sm:text-3xl">
                Tables & QR Codes
              </h1>
              <p className="mt-1.5 max-w-xl text-sm text-slate-500">
                Create, organize and manage your cafe tables. Every table gets
                its own unique QR code for effortless customer ordering.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {toastMsg && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                  <CheckCircle2 size={15} />
                  {toastMsg}
                </div>
              )}

              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw
                  size={15}
                  className={refreshing ? "animate-spin" : ""}
                />
                Refresh
              </button>

              <button
                type="button"
                onClick={handlePrintAll}
                disabled={tablesLoading || visibleTables.length === 0}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <Printer size={15} />
                Print all
              </button>

              <button
                type="button"
                onClick={handleOpenAddModal}
                disabled={!activeCafe || activeCafe.status !== "Active"}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#F46B0A] px-5 text-xs font-extrabold text-white shadow-lg shadow-orange-500/20 transition hover:bg-[#DF5D00] disabled:opacity-50"
              >
                <Plus size={16} />
                Add table
              </button>
            </div>
          </section>

          {error && (
            <div className="no-print flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 p-4 text-red-700">
              <AlertCircle size={19} className="mt-0.5 shrink-0" />
              <p className="flex-1 text-sm font-medium">{error}</p>
              <button
                type="button"
                onClick={() => setError("")}
                className="rounded-lg p-1 hover:bg-red-100"
                aria-label="Dismiss error"
              >
                <X size={17} />
              </button>
            </div>
          )}

          <section className="no-print relative overflow-hidden rounded-[26px] bg-[#101C45] p-6 text-white shadow-xl shadow-[#101C45]/10 sm:p-8">
            <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full bg-white/[0.04]" />
            <div className="absolute -bottom-28 right-24 h-64 w-64 rounded-full bg-[#F46B0A]/15" />
            <div className="absolute right-8 top-7 opacity-[0.08]">
              <QrCode size={150} />
            </div>

            <div className="relative z-10 max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-orange-200">
                <Sparkles size={13} />
                Smart table management
              </div>

              <h2 className="mt-4 text-xl font-black leading-tight sm:text-2xl">
                Every table has a story.
                <span className="block text-[#FF9A54]">
                  Let every scan begin an order.
                </span>
              </h2>

              <p className="mt-3 max-w-lg text-sm leading-relaxed text-blue-100/75">
                Generate unique QR codes for your cafe tables. Customers can
                scan, explore your menu and place orders directly from their
                seats.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                {["Unique table QR", "Easy downloads", "Ready to print"].map(
                  (label) => (
                    <div
                      key={label}
                      className="flex items-center gap-2 text-xs font-semibold text-blue-100"
                    >
                      <CheckCircle2 size={15} className="text-emerald-400" />
                      {label}
                    </div>
                  )
                )}
              </div>
            </div>
          </section>

          <section className="no-print rounded-[24px] border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50">
                  <Store size={22} className="text-[#F46B0A]" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-[#101C45]">
                    Your cafe
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Select a cafe to manage its tables.
                  </p>
                </div>
              </div>

              <div className="relative w-full sm:w-[330px]">
                <select
                  value={selectedCafeId}
                  onChange={(event) => setSelectedCafeId(event.target.value)}
                  disabled={cafes.length === 0}
                  className="h-12 w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-[#F8FAFC] pl-4 pr-10 text-sm font-bold text-[#101C45] outline-none transition focus:border-[#F46B0A]/50 focus:ring-4 focus:ring-orange-500/10 disabled:opacity-50"
                >
                  {cafes.length === 0 ? (
                    <option value="">No cafes available</option>
                  ) : (
                    cafes.map((cafe) => (
                      <option key={cafe._id} value={cafe._id}>
                        {cafe.cafeName}
                      </option>
                    ))
                  )}
                </select>
                <ChevronDown
                  size={17}
                  className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
              </div>
            </div>

            {activeCafe && (
              <div className="mt-5 flex flex-col justify-between gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate text-base font-black text-[#101C45]">
                      {activeCafe.cafeName}
                    </h3>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                        activeCafe.status === "Active"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-red-50 text-red-600"
                      }`}
                    >
                      {activeCafe.status}
                    </span>
                  </div>
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-400">
                    <MapPin size={13} />
                    {activeCafe.address || "Cafe address not available"}
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                  <Coffee size={16} className="text-[#F46B0A]" />
                  Cafe workspace
                </div>
              </div>
            )}
          </section>

          {cafes.length === 0 && (
            <section className="no-print rounded-[24px] border border-slate-200 bg-white p-10 text-center shadow-sm">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-50">
                <Store size={30} className="text-[#F46B0A]" />
              </div>
              <h2 className="mt-4 text-lg font-black text-[#101C45]">
                No cafes available yet
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">
                Add a cafe through Shop Management before creating table QR
                codes.
              </p>
            </section>
          )}

          {activeCafe && (
            <>
              <section className="no-print grid grid-cols-1 gap-4 sm:grid-cols-3">
                <SummaryCard
                  title="Total tables"
                  value={totalTables}
                  subtitle="Registered in this cafe"
                  icon={Armchair}
                  tone="navy"
                />
                <SummaryCard
                  title="Available"
                  value={availableTables}
                  subtitle="Ready for customers"
                  icon={CircleCheck}
                  tone="emerald"
                />
                <SummaryCard
                  title="Unavailable"
                  value={unavailableTables}
                  subtitle="Currently unavailable"
                  icon={CircleX}
                  tone="red"
                />
              </section>

              <section className="no-print flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <div className="flex items-center gap-2">
                    <LayoutGrid size={18} className="text-[#F46B0A]" />
                    <h2 className="text-lg font-black text-[#101C45]">
                      Table QR collection
                    </h2>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    Your cafe&apos;s unique QR codes, ready to download.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-500">
                    {visibleTables.length}{" "}
                    {visibleTables.length === 1 ? "table" : "tables"} shown
                  </span>

                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="rounded-lg bg-orange-50 px-3 py-1.5 text-xs font-bold text-[#D95A00] hover:bg-orange-100"
                    >
                      Clear search
                    </button>
                  )}
                </div>
              </section>

              <section
                id="printable-qr-grid"
                className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4"
              >
                {tablesLoading ? (
                  <div className="col-span-full rounded-[24px] border border-slate-200 bg-white p-14 text-center">
                    <LoaderCircle
                      size={34}
                      className="mx-auto animate-spin text-[#F46B0A]"
                    />
                    <p className="mt-4 text-sm font-bold text-[#101C45]">
                      Loading your tables...
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Fetching table information from the database.
                    </p>
                  </div>
                ) : visibleTables.length > 0 ? (
                  visibleTables.map((table) => (
                    <article
                      key={table._id}
                      className="print-qr-card group relative flex flex-col items-center rounded-[24px] border border-slate-200/80 bg-white p-5 text-center shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-[#101C45]/[0.06]"
                    >
                      <div className="absolute left-8 right-8 top-0 h-[3px] rounded-b-full bg-gradient-to-r from-[#F46B0A] to-orange-200 opacity-0 transition group-hover:opacity-100" />

                      <div className="mb-4 flex w-full items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F4F6FB] px-2.5 py-1 text-[10px] font-extrabold text-[#101C45]">
                          <Hash size={11} />
                          {table.tableNumber}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                            table.status === "Available"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-red-50 text-red-600"
                          }`}
                        >
                          {table.status}
                        </span>
                      </div>

                      <div className="relative flex w-full items-center justify-center py-3">
                        <div className="absolute h-40 w-40 rounded-full bg-orange-50/70" />
                        <div
                          ref={(element) => {
                            qrRefs.current[table._id] = element;
                          }}
                          className="relative z-10 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm"
                        >
                          {table.qrUrl ? (
                            <QRCodeCanvas
                              value={table.qrUrl}
                              size={132}
                              bgColor="#ffffff"
                              fgColor="#101C45"
                              level="M"
                            />
                          ) : (
                            <div className="flex h-[132px] w-[132px] flex-col items-center justify-center gap-2 text-red-500">
                              <AlertCircle size={24} />
                              <span className="text-[10px] font-bold">
                                QR unavailable
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      <h3 className="mt-4 text-base font-black text-[#101C45]">
                        {getTableLabel(table.tableNumber)}
                      </h3>
                      <p className="mt-1 text-[11px] text-slate-400">
                        Scan to explore the menu
                      </p>

                      <div className="mt-4 flex w-full items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-[10px] font-semibold text-slate-400">
                        <Coffee size={12} />
                        <span className="truncate">{activeCafe.cafeName}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDownloadQR(table)}
                        disabled={!table.qrUrl}
                        className="no-print mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#101C45] text-xs font-extrabold text-white transition hover:bg-[#1B2D63] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Download size={14} />
                        Download QR code
                      </button>
                    </article>
                  ))
                ) : (
                  <div className="no-print col-span-full rounded-[24px] border border-dashed border-slate-300 bg-white p-10 text-center sm:p-14">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-50">
                      {searchQuery ? (
                        <Search size={28} className="text-[#F46B0A]" />
                      ) : (
                        <QrCode size={30} className="text-[#F46B0A]" />
                      )}
                    </div>
                    <h3 className="mt-4 text-lg font-black text-[#101C45]">
                      {searchQuery
                        ? "No matching tables found"
                        : "Your QR collection is waiting"}
                    </h3>
                    <p className="mx-auto mt-2 max-w-sm text-sm text-slate-400">
                      {searchQuery
                        ? "Try another table number, status or QR link."
                        : "Create your first table to generate a unique QR code for your customers."}
                    </p>
                    {!searchQuery && (
                      <button
                        type="button"
                        onClick={handleOpenAddModal}
                        disabled={activeCafe.status !== "Active"}
                        className="no-print mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[#F46B0A] px-5 text-xs font-extrabold text-white transition hover:bg-[#DF5D00] disabled:opacity-50"
                      >
                        <Plus size={15} />
                        Create first table
                      </button>
                    )}
                  </div>
                )}
              </section>

              <section className="no-print flex flex-col gap-4 rounded-[22px] border border-orange-100 bg-gradient-to-r from-orange-50 to-white p-5 sm:flex-row sm:items-center">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white shadow-sm">
                  <ScanLine size={23} className="text-[#F46B0A]" />
                </div>
                <div className="flex-1">
                  <h3 className="text-sm font-extrabold text-[#101C45]">
                    Ready to welcome your customers?
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    Download the QR codes and place them on your cafe tables.
                    Customers can scan their table&apos;s QR code to start
                    ordering.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handlePrintAll}
                  disabled={tablesLoading || visibleTables.length === 0}
                  className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-orange-200 bg-white px-4 text-xs font-extrabold text-[#D95A00] transition hover:bg-orange-100 disabled:opacity-50"
                >
                  <Printer size={15} />
                  Print QR collection
                </button>
              </section>
            </>
          )}
        </main>

        <footer className="no-print border-t border-slate-200/70 px-6 py-5 text-center">
          <p className="text-[11px] text-slate-400">
            SeatSip Admin Workspace · Tables & QR Management
          </p>
        </footer>
      </div>

      <AddTableModal
        isOpen={addModalOpen}
        cafeName={activeCafe?.cafeName}
        tableNumber={newTableNumber}
        error={modalError}
        submitting={creatingTable}
        onChangeTableNumber={(value) => {
          setModalError("");
          setNewTableNumber(value);
        }}
        onClose={handleCloseModal}
        onSubmit={handleAddTable}
      />
    </div>
  );
}