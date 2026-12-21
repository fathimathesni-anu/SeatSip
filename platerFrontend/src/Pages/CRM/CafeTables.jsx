
import React, { useEffect, useMemo, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";

import {
  Menu,
  Bell,
  Plus,
  Store,
  X,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Users,
  Pencil,
  Trash2,
  QrCode,
  Download,
  Printer,
  Eye,
  Armchair,
  LayoutGrid,
  Check,
  Clock3,
  Sparkles,
  ChevronDown,
  MapPin,
  Coffee,
} from "lucide-react";

import CRMSidebar from "../../Components/CRM/CRMSidebar";
import api from "../../services/api";

// ========================================
// CONSTANTS
// ========================================

const STATUS_CYCLE = ["Available", "Occupied", "Reserved"];

const STATUS_STYLES = {
  Available: {
    dot: "bg-emerald-500",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    icon: CheckCircle2,
    accent: "border-t-emerald-500",
  },
  Occupied: {
    dot: "bg-amber-500",
    badge: "bg-amber-50 text-amber-700 ring-amber-200",
    icon: Users,
    accent: "border-t-amber-500",
  },
  Reserved: {
    dot: "bg-rose-500",
    badge: "bg-rose-50 text-rose-700 ring-rose-200",
    icon: Clock3,
    accent: "border-t-rose-500",
  },
};

const getToken = () => sessionStorage.getItem("platerCRMToken");

const getHeaders = () => ({
  Authorization: `Bearer ${getToken()}`,
});

const getQRValue = (table) => {
  if (table?.qrUrl) return table.qrUrl;

  if (table?.qrToken) {
    return `${window.location.origin}/customer/qr-landing?qr=${encodeURIComponent(
      table.qrToken
    )}`;
  }

  return "";
};

// ========================================
// REUSABLE STAT CARD
// ========================================

function StatCard({ title, value, icon: Icon, color, description }) {
  return (
    <div className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="mt-2 text-3xl font-extrabold tracking-tight text-[#03114C]">
            {value}
          </h3>
          <p className="mt-1 text-xs text-slate-400">{description}</p>
        </div>

        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${color}`}>
          <Icon size={23} />
        </div>
      </div>
    </div>
  );
}

// ========================================
// MAIN COMPONENT
// ========================================

export default function CafeTables() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [cafes] = useState(() => {
    try {
      const data = JSON.parse(
        sessionStorage.getItem("platerCRMAssignedCafes") || "[]"
      );

      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  });

  const [selectedCafeId, setSelectedCafeId] = useState(() => {
    try {
      const assigned = JSON.parse(
        sessionStorage.getItem("platerCRMAssignedCafes") || "[]"
      );

      return assigned[0]?.cafeId
        ? String(assigned[0].cafeId)
        : "";
    } catch {
      return "";
    }
  });

  const selectedCafe = useMemo(
    () =>
      cafes.find(
        (cafe) => String(cafe.cafeId) === String(selectedCafeId)
      ),
    [cafes, selectedCafeId]
  );

  const [tables, setTables] = useState([]);
  const [activeFilter, setActiveFilter] = useState("All");

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [updatingTableId, setUpdatingTableId] = useState("");
  const [deletingTableId, setDeletingTableId] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Add modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newTableNumber, setNewTableNumber] = useState("");
  const [newTableStatus, setNewTableStatus] = useState("Available");
  const [newTableSeats, setNewTableSeats] = useState("4");

  // Edit modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState(null);
  const [editTableNumber, setEditTableNumber] = useState("");
  const [editTableSeats, setEditTableSeats] = useState("4");
  const [editTableStatus, setEditTableStatus] = useState("Available");

  // QR preview modal
  const [qrModalTable, setQrModalTable] = useState(null);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, []);

  // ========================================
  // LOAD TABLES
  // ========================================

  const loadTables = async () => {
    if (!selectedCafeId) {
      setTables([]);
      return;
    }

    if (!getToken()) {
      setError("Your CRM session has expired. Please log in again.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const response = await api.get("/crm/tables", {
        params: { cafeId: selectedCafeId },
        headers: getHeaders(),
      });

      setTables(response.data?.data || []);
    } catch (err) {
      console.error("Load Cafe Tables Error:", err);
      setError(
        err.response?.data?.message || "Unable to load cafe tables."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setTables([]);
    setActiveFilter("All");
    loadTables();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCafeId]);

  // ========================================
  // SORT TABLES
  // ========================================

  const sortTables = (items) =>
    [...items].sort((a, b) =>
      String(a.tableNumber).localeCompare(
        String(b.tableNumber),
        undefined,
        { numeric: true }
      )
    );

  // ========================================
  // NEXT TABLE NUMBER
  // ========================================

  const getNextTableNumber = () => {
    const highestNumber = tables.reduce((highest, table) => {
      const current = Number(table.tableNumber);

      return Number.isFinite(current)
        ? Math.max(highest, current)
        : highest;
    }, 0);

    return String(highestNumber + 1).padStart(2, "0");
  };

  // ========================================
  // ADD TABLE
  // ========================================

  const handleOpenAddModal = () => {
    setNewTableNumber(getNextTableNumber());
    setNewTableStatus("Available");
    setNewTableSeats("4");
    setError("");
    setSuccess("");
    setAddModalOpen(true);
  };

  const handleAddTable = async (e) => {
    e.preventDefault();

    if (!selectedCafeId) {
      setError("Please select a cafe.");
      return;
    }

    const trimmedNumber = newTableNumber.trim();

    if (!trimmedNumber) {
      setError("Please enter a table number.");
      return;
    }

    const formattedNumber = trimmedNumber.padStart(2, "0");
    const seatCount = Number(newTableSeats);

    if (
      !Number.isInteger(seatCount) ||
      seatCount < 1 ||
      seatCount > 20
    ) {
      setError("Seating capacity must be between 1 and 20.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await api.post(
        "/crm/tables",
        {
          cafeId: selectedCafeId,
          tableNumber: formattedNumber,
          seats: seatCount,
          status: newTableStatus,
        },
        { headers: getHeaders() }
      );

      const createdTable = response.data?.data;

      if (createdTable) {
        setTables((previous) =>
          sortTables([...previous, createdTable])
        );
      } else {
        await loadTables();
      }

      setAddModalOpen(false);
      setSuccess(`Table ${formattedNumber} added successfully.`);
    } catch (err) {
      console.error("Add Cafe Table Error:", err);
      setError(
        err.response?.data?.message || "Unable to add table."
      );
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // UPDATE TABLE
  // ========================================

  const openEditModal = (table) => {
    setEditingTable(table);
    setEditTableNumber(String(table.tableNumber || ""));
    setEditTableSeats(String(table.seats || 4));
    setEditTableStatus(table.status || "Available");
    setError("");
    setSuccess("");
    setEditModalOpen(true);
  };

  const handleUpdateTable = async (e) => {
    e.preventDefault();

    if (!editingTable) return;

    const formattedNumber = editTableNumber.trim();
    const seatCount = Number(editTableSeats);

    if (!formattedNumber || formattedNumber.length > 10) {
      setError("Enter a valid table number (maximum 10 characters).");
      return;
    }

    if (
      !Number.isInteger(seatCount) ||
      seatCount < 1 ||
      seatCount > 20
    ) {
      setError("Seating capacity must be between 1 and 20.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await api.patch(
        `/crm/tables/${editingTable._id}`,
        {
          tableNumber: formattedNumber,
          seats: seatCount,
          status: editTableStatus,
        },
        { headers: getHeaders() }
      );

      const updatedTable = response.data?.data;

      setTables((previous) =>
        sortTables(
          previous.map((table) =>
            table._id === editingTable._id
              ? updatedTable || {
                  ...table,
                  tableNumber: formattedNumber,
                  seats: seatCount,
                  status: editTableStatus,
                }
              : table
          )
        )
      );

      setEditModalOpen(false);
      setEditingTable(null);
      setSuccess(`Table ${formattedNumber} updated successfully.`);
    } catch (err) {
      console.error("Update Cafe Table Error:", err);
      setError(
        err.response?.data?.message || "Unable to update table."
      );
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // QUICK STATUS UPDATE
  // ========================================

  const cycleTableStatus = async (table) => {
    const currentIndex = STATUS_CYCLE.indexOf(table.status);
    const nextStatus =
      STATUS_CYCLE[(currentIndex + 1) % STATUS_CYCLE.length];

    try {
      setUpdatingTableId(table._id);
      setError("");
      setSuccess("");

      const response = await api.patch(
        `/crm/tables/${table._id}`,
        { status: nextStatus },
        { headers: getHeaders() }
      );

      const updatedTable = response.data?.data;

      setTables((previous) =>
        previous.map((item) =>
          item._id === table._id
            ? updatedTable || { ...item, status: nextStatus }
            : item
        )
      );

      setSuccess(
        `Table ${table.tableNumber} updated to ${nextStatus}.`
      );
    } catch (err) {
      console.error("Update Table Status Error:", err);
      setError(
        err.response?.data?.message || "Unable to update table status."
      );
    } finally {
      setUpdatingTableId("");
    }
  };

  // ========================================
  // DELETE TABLE
  // ========================================

  const handleDeleteTable = async (table) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete Table ${table.tableNumber}?`
    );

    if (!confirmed) return;

    try {
      setDeletingTableId(table._id);
      setError("");
      setSuccess("");

      await api.delete(`/crm/tables/${table._id}`, {
        headers: getHeaders(),
      });

      setTables((previous) =>
        previous.filter((item) => item._id !== table._id)
      );

      setSuccess(`Table ${table.tableNumber} deleted successfully.`);
    } catch (err) {
      console.error("Delete Cafe Table Error:", err);
      setError(
        err.response?.data?.message || "Unable to delete table."
      );
    } finally {
      setDeletingTableId("");
    }
  };

  // ========================================
  // DOWNLOAD QR CODE
  // ========================================

  const downloadQRCode = (table) => {
    const canvas = document.getElementById(`qr-canvas-${table._id}`);

    if (!canvas) {
      setError("QR code is not available to download.");
      return;
    }

    const downloadCanvas = document.createElement("canvas");
    const padding = 24;
    const labelHeight = 45;

    downloadCanvas.width = canvas.width + padding * 2;
    downloadCanvas.height = canvas.height + padding * 2 + labelHeight;

    const context = downloadCanvas.getContext("2d");

    context.fillStyle = "#ffffff";
    context.fillRect(
      0,
      0,
      downloadCanvas.width,
      downloadCanvas.height
    );

    context.drawImage(canvas, padding, padding);

    context.fillStyle = "#071A42";
    context.font = "bold 18px Arial";
    context.textAlign = "center";

    context.fillText(
      `Table ${table.tableNumber}`,
      downloadCanvas.width / 2,
      canvas.height + padding + 30
    );

    const link = document.createElement("a");
    link.download = `SeatSip-Table-${table.tableNumber}-QR.png`;
    link.href = downloadCanvas.toDataURL("image/png");
    link.click();
  };

  // ========================================
  // COUNTS AND FILTERS
  // ========================================

  const totalCount = tables.length;

  const availableCount = useMemo(
    () => tables.filter((table) => table.status === "Available").length,
    [tables]
  );

  const occupiedCount = useMemo(
    () => tables.filter((table) => table.status === "Occupied").length,
    [tables]
  );

  const reservedCount = useMemo(
    () => tables.filter((table) => table.status === "Reserved").length,
    [tables]
  );

  const visibleTables = useMemo(() => {
    const filtered =
      activeFilter === "All"
        ? tables
        : tables.filter((table) => table.status === activeFilter);

    return [...filtered].sort((a, b) =>
      String(a.tableNumber).localeCompare(
        String(b.tableNumber),
        undefined,
        { numeric: true }
      )
    );
  }, [tables, activeFilter]);

  // ========================================
  // UI
  // ========================================

  return (
    <div className="min-h-screen w-full bg-[#F4F6FB] font-sans text-slate-900">
      <CRMSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="min-h-screen w-full lg:ml-64 lg:w-[calc(100%-16rem)]">
        {/* HEADER */}

        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-5 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="rounded-xl p-2 text-[#03114C] transition hover:bg-slate-100 lg:hidden"
            >
              <Menu size={22} />
            </button>

            <div>
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#03114C] text-white shadow-md">
                  <Coffee size={19} />
                </div>
                <div>
                  <p className="text-lg font-extrabold leading-tight tracking-tight text-[#03114C]">
                    SeatSip <span className="text-[#FB7500]">Partner</span>
                  </p>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                    Cafe management
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <button
              type="button"
              onClick={() => window.print()}
              title="Print all QR codes"
              aria-label="Print all QR codes"
              disabled={tables.length === 0}
              className="rounded-xl border border-slate-200 p-2.5 text-[#03114C] transition hover:bg-slate-50 disabled:opacity-40"
            >
              <Printer size={19} />
            </button>

            <button
              type="button"
              onClick={loadTables}
              disabled={loading || !selectedCafeId}
              aria-label="Refresh tables"
              className="rounded-xl border border-slate-200 p-2.5 text-[#03114C] transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={18}
                className={loading ? "animate-spin" : ""}
              />
            </button>

            <button
              type="button"
              aria-label="Notifications"
              className="relative rounded-xl p-2.5 text-[#03114C] transition hover:bg-slate-50"
            >
              <Bell size={20} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#FB7500] ring-2 ring-white" />
            </button>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-7xl flex-col px-5 py-7 sm:px-8 sm:py-9">
          {/* HERO */}

          <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#03114C] via-[#10265E] to-[#203C78] p-6 text-white shadow-xl shadow-blue-950/10 sm:p-9">
            <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/5" />
            <div className="pointer-events-none absolute -bottom-32 right-1/4 h-64 w-64 rounded-full bg-[#FB7500]/10 blur-3xl" />

            <div className="relative z-10 flex flex-col justify-between gap-7 sm:flex-row sm:items-center">
              <div className="max-w-xl">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-blue-100">
                  <Sparkles size={14} className="text-[#FFB36B]" />
                  Smart cafe operations
                </div>

                <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                  Table Management
                </h1>

                <p className="mt-3 max-w-lg text-sm leading-6 text-blue-100/80 sm:text-base">
                  Manage your seating, monitor table availability and create
                  QR-powered ordering experiences for your customers.
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-2 text-xs font-medium text-blue-100/80">
                  <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-2">
                    <Store size={14} />
                    {selectedCafe?.cafeName || "Your Cafe"}
                  </span>
                  {selectedCafe?.address && (
                    <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-2">
                      <MapPin size={13} />
                      Cafe location
                    </span>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => window.print()}
                  disabled={tables.length === 0}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/20 disabled:opacity-40"
                >
                  <Printer size={17} />
                  Print QR Codes
                </button>

                <button
                  type="button"
                  onClick={handleOpenAddModal}
                  disabled={!selectedCafeId}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FB7500] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-orange-950/20 transition hover:bg-[#e66b00] disabled:opacity-50"
                >
                  <Plus size={18} />
                  Add Table
                </button>
              </div>
            </div>
          </section>

          {/* PAGE INTRO */}

          <div className="mt-8 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FB7500]">
                Overview
              </p>
              <h2 className="mt-1 text-xl font-extrabold text-[#03114C] sm:text-2xl">
                Your seating dashboard
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Keep track of every table in your cafe.
              </p>
            </div>

            <span className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-500">
              {tables.length} registered tables
            </span>
          </div>

          {/* STATISTICS */}

          <section className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Tables"
              value={totalCount}
              icon={LayoutGrid}
              color="bg-blue-50 text-[#244A9B]"
              description="Tables in this cafe"
            />

            <StatCard
              title="Available"
              value={availableCount}
              icon={CheckCircle2}
              color="bg-emerald-50 text-emerald-600"
              description="Ready for customers"
            />

            <StatCard
              title="Occupied"
              value={occupiedCount}
              icon={Users}
              color="bg-amber-50 text-amber-600"
              description="Currently in use"
            />

            <StatCard
              title="Reserved"
              value={reservedCount}
              icon={Clock3}
              color="bg-rose-50 text-rose-600"
              description="Reserved for guests"
            />
          </section>

          {/* CAFE SELECTOR */}

          <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EDF2FA] text-[#03114C]">
                  <Store size={22} />
                </div>

                <div>
                  <h3 className="font-bold text-[#03114C]">
                    Cafe selection
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Select an assigned cafe to manage its tables.
                  </p>
                </div>
              </div>

              {cafes.length > 0 ? (
                <div className="relative w-full sm:max-w-sm">
                  <select
                    value={selectedCafeId}
                    onChange={(e) => {
                      setSelectedCafeId(e.target.value);
                      setActiveFilter("All");
                    }}
                    className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 pr-10 text-sm font-semibold text-[#03114C] outline-none transition focus:border-[#03114C] focus:ring-4 focus:ring-blue-950/5"
                  >
                    {cafes.map((cafe) => (
                      <option key={cafe.cafeId} value={cafe.cafeId}>
                        {cafe.cafeName}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={17}
                    className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                </div>
              ) : (
                <p className="text-sm font-medium text-rose-600">
                  No assigned cafes found.
                </p>
              )}
            </div>

            {selectedCafe?.address && (
              <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                <MapPin size={14} />
                {selectedCafe.address}
              </div>
            )}
          </section>

          {/* ERROR */}

          {error && (
            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5">
              <AlertCircle
                size={19}
                className="mt-0.5 shrink-0 text-rose-600"
              />
              <p className="text-sm font-medium text-rose-700">{error}</p>
              <button
                type="button"
                onClick={() => setError("")}
                className="ml-auto text-rose-500 hover:text-rose-700"
                aria-label="Dismiss error"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {/* SUCCESS */}

          {success && (
            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5">
              <CheckCircle2
                size={19}
                className="mt-0.5 shrink-0 text-emerald-600"
              />
              <p className="text-sm font-medium text-emerald-700">
                {success}
              </p>
              <button
                type="button"
                onClick={() => setSuccess("")}
                className="ml-auto text-emerald-500 hover:text-emerald-700"
                aria-label="Dismiss success"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {/* TABLE SECTION HEADER */}

          <div className="mt-9 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FB7500]">
                Seating layout
              </p>
              <h2 className="mt-1 text-xl font-extrabold text-[#03114C]">
                All cafe tables
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                View table details and manage QR codes.
              </p>
            </div>

            <button
              type="button"
              onClick={loadTables}
              disabled={loading || !selectedCafeId}
              className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#03114C] transition hover:bg-slate-50 disabled:opacity-50 sm:self-auto"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>

          {/* FILTERS */}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {["All", ...STATUS_CYCLE].map((status) => {
              const isSelected = activeFilter === status;
              const style = STATUS_STYLES[status];

              const count =
                status === "All"
                  ? totalCount
                  : tables.filter((table) => table.status === status).length;

              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setActiveFilter(status)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                    isSelected
                      ? "bg-[#03114C] text-white shadow-md shadow-blue-950/10"
                      : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  {status !== "All" && (
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isSelected ? "bg-white" : style.dot
                      }`}
                    />
                  )}
                  {status === "All" && <LayoutGrid size={15} />}
                  {status}
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                      isSelected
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

          {/* TABLE GRID */}

          {loading ? (
            <div className="mt-7 flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white py-16">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#03114C]">
                <RefreshCw size={25} className="animate-spin" />
              </div>
              <p className="mt-4 font-semibold text-[#03114C]">
                Loading cafe tables...
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Please wait a moment.
              </p>
            </div>
          ) : cafes.length === 0 ? (
            <div className="mt-7 rounded-3xl border border-slate-200 bg-white px-5 py-16 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <Store size={30} />
              </div>
              <h3 className="mt-4 font-bold text-[#03114C]">
                No Assigned Cafes
              </h3>
              <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">
                Contact your administrator to get a cafe assigned to your CRM account.
              </p>
            </div>
          ) : visibleTables.length === 0 ? (
            <div className="mt-7 rounded-3xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-[#03114C]">
                <Armchair size={30} />
              </div>
              <h3 className="mt-4 text-lg font-bold text-[#03114C]">
                {tables.length === 0 ? "No Tables Yet" : "No Tables Found"}
              </h3>
              <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">
                {tables.length === 0
                  ? "Start by adding your first cafe table and generating its QR code."
                  : "There are no tables matching this status filter."}
              </p>
              {tables.length === 0 && (
                <button
                  type="button"
                  onClick={handleOpenAddModal}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#03114C] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#152B64]"
                >
                  <Plus size={17} />
                  Add Your First Table
                </button>
              )}
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {visibleTables.map((table) => {
                const style =
                  STATUS_STYLES[table.status] || STATUS_STYLES.Available;

                const isUpdating = updatingTableId === table._id;
                const isDeleting = deletingTableId === table._id;
                const qrValue = getQRValue(table);

                return (
                  <article
                    key={table._id}
                    className={`group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl ${style.accent} border-t-[4px]`}
                  >
                    {/* CARD HEADER */}

                    <div className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EDF2FA] text-[#03114C] transition group-hover:bg-[#03114C] group-hover:text-white">
                            <Armchair size={23} />
                          </div>

                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
                              Table number
                            </p>
                            <h3 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#03114C]">
                              {table.tableNumber}
                            </h3>
                          </div>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold ring-1 ${style.badge}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                          {isUpdating ? "Updating..." : table.status}
                        </span>
                      </div>

                      {/* SEATS */}

                      <div className="mt-5 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                        <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
                          <Users size={17} className="text-slate-400" />
                          Seating capacity
                        </div>
                        <span className="text-sm font-extrabold text-[#03114C]">
                          {table.seats || 4} seats
                        </span>
                      </div>

                      {/* QR CODE */}

                      <div className="mt-4 flex min-h-[215px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-[#F8FAFD] p-4">
                        {qrValue ? (
                          <>
                            <div className="rounded-2xl border border-slate-100 bg-white p-3 shadow-sm">
                              <QRCodeCanvas
                                id={`qr-canvas-${table._id}`}
                                value={qrValue}
                                size={145}
                                bgColor="#ffffff"
                                fgColor="#071A42"
                                level="M"
                                includeMargin
                              />
                            </div>
                            <p className="mt-3 text-xs font-bold text-[#03114C]">
                              Scan to order
                            </p>
                            <p className="mt-1 text-[10px] text-slate-400">
                              Unique QR code for Table {table.tableNumber}
                            </p>
                          </>
                        ) : (
                          <div className="text-center">
                            <QrCode size={38} className="mx-auto text-slate-300" />
                            <p className="mt-3 text-xs font-semibold text-rose-600">
                              QR token unavailable from API.
                            </p>
                          </div>
                        )}
                      </div>

                      {/* QR ACTIONS */}

                      <div className="mt-4 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setQrModalTable(table)}
                          disabled={!qrValue}
                          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-3 text-xs font-bold text-[#03114C] transition hover:border-[#03114C] hover:bg-blue-50 disabled:opacity-40"
                        >
                          <Eye size={15} />
                          View QR
                        </button>

                        <button
                          type="button"
                          onClick={() => downloadQRCode(table)}
                          disabled={!qrValue}
                          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-3 text-xs font-bold text-[#03114C] transition hover:border-[#03114C] hover:bg-blue-50 disabled:opacity-40"
                        >
                          <Download size={15} />
                          Download
                        </button>
                      </div>

                      {/* CHANGE STATUS */}

                      <button
                        type="button"
                        onClick={() => cycleTableStatus(table)}
                        disabled={isUpdating || isDeleting}
                        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#EDF2FA] px-3 py-3 text-xs font-bold text-[#03114C] transition hover:bg-[#DCE6F5] disabled:opacity-50"
                      >
                        <RefreshCw
                          size={14}
                          className={isUpdating ? "animate-spin" : ""}
                        />
                        Change Table Status
                      </button>

                      {/* EDIT / DELETE */}

                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(table)}
                          disabled={isDeleting}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#03114C] px-3 py-3 text-xs font-bold text-white transition hover:bg-[#152B64] disabled:opacity-50"
                        >
                          <Pencil size={14} />
                          Edit Table
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteTable(table)}
                          disabled={isDeleting || isUpdating}
                          className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-3 text-xs font-bold text-rose-600 transition hover:bg-rose-100 disabled:opacity-50"
                        >
                          <Trash2 size={14} />
                          {isDeleting ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* FOOTER SUMMARY */}

          <section className="mt-9 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="font-bold text-[#03114C]">
                  Seating summary
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Current table availability for{" "}
                  {selectedCafe?.cafeName || "your cafe"}.
                </p>
              </div>

              <div className="flex flex-wrap gap-3 text-xs font-semibold">
                <span className="rounded-lg bg-slate-100 px-3 py-2 text-slate-700">
                  Total: {totalCount}
                </span>
                <span className="rounded-lg bg-emerald-50 px-3 py-2 text-emerald-700">
                  Available: {availableCount}
                </span>
                <span className="rounded-lg bg-amber-50 px-3 py-2 text-amber-700">
                  Occupied: {occupiedCount}
                </span>
                <span className="rounded-lg bg-rose-50 px-3 py-2 text-rose-700">
                  Reserved: {reservedCount}
                </span>
              </div>
            </div>
          </section>

          <p className="mt-5 text-center text-xs text-slate-400">
            SeatSip Partner · Smart seating and QR-powered ordering.
          </p>
        </main>
      </div>

      {/* ========================================
          ADD TABLE MODAL
      ======================================== */}

      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#020B29]/65 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="relative overflow-hidden bg-gradient-to-br from-[#03114C] to-[#203C78] p-6 text-white">
              <div className="pointer-events-none absolute -right-8 -top-12 h-40 w-40 rounded-full border-[20px] border-white/5" />
              <div className="relative flex items-center justify-between">
                <div>
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
                    <Plus size={23} />
                  </div>
                  <h3 className="text-xl font-extrabold">Add New Table</h3>
                  <p className="mt-1 text-xs text-blue-100/75">
                    Create a table and generate its QR code.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  disabled={saving}
                  className="rounded-xl bg-white/10 p-2 text-white transition hover:bg-white/20"
                  aria-label="Close modal"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <form onSubmit={handleAddTable} className="space-y-5 p-6">
              <div>
                <label className="mb-2 block text-xs font-bold text-slate-700">
                  Table Number
                </label>
                <input
                  type="text"
                  required
                  maxLength={10}
                  value={newTableNumber}
                  onChange={(e) => setNewTableNumber(e.target.value)}
                  placeholder="Example: 05"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm font-semibold text-[#03114C] outline-none transition focus:border-[#03114C] focus:bg-white focus:ring-4 focus:ring-blue-950/5"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs font-bold text-slate-700">
                    Initial Status
                  </label>
                  <select
                    value={newTableStatus}
                    onChange={(e) => setNewTableStatus(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3.5 text-sm font-medium text-slate-700 outline-none focus:border-[#03114C]"
                  >
                    {STATUS_CYCLE.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold text-slate-700">
                    Seating Capacity
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    required
                    value={newTableSeats}
                    onChange={(e) => setNewTableSeats(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm font-medium text-slate-700 outline-none focus:border-[#03114C]"
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#03114C] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#152B64] disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      Adding...
                    </>
                  ) : (
                    <>
                      <Plus size={17} />
                      Add Table
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================
          EDIT TABLE MODAL
      ======================================== */}

      {editModalOpen && editingTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#020B29]/65 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="relative overflow-hidden bg-gradient-to-br from-[#03114C] to-[#203C78] p-6 text-white">
              <div className="relative flex items-center justify-between">
                <div>
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
                    <Pencil size={21} />
                  </div>
                  <h3 className="text-xl font-extrabold">
                    Edit Table {editingTable.tableNumber}
                  </h3>
                  <p className="mt-1 text-xs text-blue-100/75">
                    Update seating details and availability.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  disabled={saving}
                  className="rounded-xl bg-white/10 p-2 text-white transition hover:bg-white/20"
                  aria-label="Close modal"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <form onSubmit={handleUpdateTable} className="space-y-5 p-6">
              <div>
                <label className="mb-2 block text-xs font-bold text-slate-700">
                  Table Number
                </label>
                <input
                  type="text"
                  required
                  maxLength={10}
                  value={editTableNumber}
                  onChange={(e) => setEditTableNumber(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm font-semibold text-[#03114C] outline-none focus:border-[#03114C] focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-slate-700">
                  Seating Capacity
                </label>
                <input
                  type="number"
                  min="1"
                  max="20"
                  required
                  value={editTableSeats}
                  onChange={(e) => setEditTableSeats(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm font-medium text-slate-700 outline-none focus:border-[#03114C] focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-slate-700">
                  Table Status
                </label>
                <select
                  value={editTableStatus}
                  onChange={(e) => setEditTableStatus(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm font-medium text-slate-700 outline-none focus:border-[#03114C] focus:bg-white"
                >
                  {STATUS_CYCLE.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#03114C] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#152B64] disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Check size={17} />
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================
          QR PREVIEW MODAL
      ======================================== */}

      {qrModalTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#020B29]/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-gradient-to-r from-[#03114C] to-[#203C78] px-5 py-5 text-white">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-100/70">
                  Customer ordering
                </p>
                <h3 className="mt-1 text-lg font-extrabold">
                  Table {qrModalTable.tableNumber}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setQrModalTable(null)}
                className="rounded-xl bg-white/10 p-2 text-white transition hover:bg-white/20"
                aria-label="Close QR preview"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 text-center">
              {getQRValue(qrModalTable) ? (
                <div className="mx-auto inline-flex rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
                  <QRCodeCanvas
                    value={getQRValue(qrModalTable)}
                    size={230}
                    bgColor="#ffffff"
                    fgColor="#071A42"
                    level="M"
                    includeMargin
                  />
                </div>
              ) : (
                <p className="py-8 text-sm text-rose-600">
                  QR token is unavailable.
                </p>
              )}

              <h4 className="mt-5 font-bold text-[#03114C]">
                Scan to start ordering
              </h4>

              <p className="mt-2 text-xs leading-5 text-slate-500">
                Customers can scan this unique table QR code to open the
                customer ordering page.
              </p>

              <div className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-600">
                <Users size={15} />
                {qrModalTable.seats || 4} seating capacity
                <span className="mx-1 text-slate-300">|</span>
                <span className="text-emerald-600">
                  {qrModalTable.status}
                </span>
              </div>

              <button
                type="button"
                onClick={() => downloadQRCode(qrModalTable)}
                disabled={!getQRValue(qrModalTable)}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#03114C] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#152B64] disabled:opacity-40"
              >
                <Download size={17} />
                Download QR Code
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================
          PRINTABLE QR CODES
      ======================================== */}

      <div id="crm-table-qr-print" className="hidden">
        <h1 className="mb-2 text-center text-2xl font-bold">
          {selectedCafe?.cafeName || "Cafe"} - Table QR Codes
        </h1>

        <p className="mb-6 text-center text-sm text-slate-500">
          SeatSip Partner · Scan to order
        </p>

        <div className="grid grid-cols-3 gap-8">
          {tables.map((table) => {
            const qrValue = getQRValue(table);

            return (
              <div
                key={table._id}
                className="flex flex-col items-center border border-slate-300 p-5"
              >
                {qrValue ? (
                  <QRCodeCanvas
                    value={qrValue}
                    size={170}
                    bgColor="#ffffff"
                    fgColor="#071A42"
                    level="M"
                    includeMargin
                  />
                ) : (
                  <p>QR unavailable</p>
                )}

                <p className="mt-3 text-lg font-bold">
                  Table {table.tableNumber}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {table.seats || 4} seats
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================
          PRINT STYLES
      ======================================== */}

      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }

          #crm-table-qr-print,
          #crm-table-qr-print * {
            visibility: visible !important;
          }

          #crm-table-qr-print {
            display: block !important;
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            padding: 20px !important;
            background: white !important;
          }

          @page {
            margin: 10mm;
          }
        }
      `}</style>
    </div>
  );
}
