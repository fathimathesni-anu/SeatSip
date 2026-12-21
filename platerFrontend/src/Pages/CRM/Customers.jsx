
import React, { useEffect, useMemo, useState } from "react";

import {
  Menu,
  Bell,
  Search,
  ArrowRight,
  User,
  X,
  Phone,
  ShoppingBag,
  MapPin,
  RefreshCw,
  Users,
  UserRoundCheck,
  UserRound,
  Sparkles,
  CalendarDays,
  Clock3,
  ChevronRight,
  Filter,
  Store,
} from "lucide-react";

import CRMSidebar from "../../Components/CRM/CRMSidebar";
import api from "../../services/api";

// ========================================
// CUSTOMER AVATAR
// ========================================

function CustomerAvatar({ customer, size = "large" }) {
  const dimensions =
    size === "small"
      ? "h-11 w-11"
      : "h-14 w-14";

  if (customer.avatar) {
    return (
      <img
        src={customer.avatar}
        alt={customer.name || "Customer"}
        className={`${dimensions} shrink-0 rounded-2xl object-cover ring-2 ring-white shadow-sm`}
      />
    );
  }

  return (
    <div
      className={`${dimensions} flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#E0E7FF] to-[#CBD5E1] text-[#03114C]`}
    >
      <User size={size === "small" ? 21 : 27} strokeWidth={2} />
    </div>
  );
}

// ========================================
// FORMAT RECENT ORDER
// ========================================

function formatLastOrder(order) {
  if (!order) return "No recent order";

  const items = order.items || "Order details unavailable";

  const amount = Number(order.totalAmount || 0).toLocaleString("en-IN");

  return `${items} — ${amount}`;
}

// ========================================
// STAT CARD
// ========================================

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  iconStyle,
}) {
  return (
    <div className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">
            {title}
          </p>

          <p className="mt-3 text-3xl font-extrabold tracking-tight text-[#03114C]">
            {value}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            {subtitle}
          </p>
        </div>

        <div className={`rounded-2xl p-3 ${iconStyle}`}>
          <Icon size={23} />
        </div>
      </div>
    </div>
  );
}

// ========================================
// CUSTOMER TYPE BADGE
// ========================================

function CustomerBadge({ type }) {
  const registered = type === "Registered";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold ${
        registered
          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100"
          : "bg-orange-50 text-orange-700 ring-1 ring-orange-100"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          registered ? "bg-emerald-500" : "bg-orange-500"
        }`}
      />
      {type || "Unknown"}
    </span>
  );
}

// ========================================
// MAIN CUSTOMERS COMPONENT
// ========================================

export default function Customers() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [customers, setCustomers] = useState([]);

  const [searchQuery, setSearchQuery] = useState("");

  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const [activeFilter, setActiveFilter] = useState("All");

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  // ========================================
  // FETCH CUSTOMERS
  // ========================================

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      setError("");

      const token = sessionStorage.getItem("platerCRMToken");

      if (!token) {
        setCustomers([]);
        setError("Your CRM session has expired. Please log in again.");
        return;
      }

      const response = await api.get("/crm/customers", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.data.success) {
        setCustomers(response.data.data || []);
      } else {
        setCustomers([]);
        setError(
          response.data.message || "Unable to load customers."
        );
      }
    } catch (err) {
      console.error("Fetch CRM Customers Error:", err);

      setCustomers([]);

      setError(
        err.response?.data?.message ||
          "Failed to load customers. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  // ========================================
  // CUSTOMER COUNTS
  // ========================================

  const registeredCount = customers.filter(
    (customer) => customer.type === "Registered"
  ).length;

  const guestCount = customers.filter(
    (customer) => customer.type === "Guest"
  ).length;

  // ========================================
  // FILTER AND SEARCH
  // ========================================

  const filteredCustomers = useMemo(() => {
    const query = String(searchQuery).trim().toLowerCase();

    return customers.filter((customer) => {
      const matchesType =
        activeFilter === "All" ||
        customer.type === activeFilter;

      const name = String(customer.name || "").toLowerCase();
      const phone = String(customer.phone || "").toLowerCase();
      const table = String(customer.table || "").toLowerCase();

      const matchesSearch =
        !query ||
        name.includes(query) ||
        phone.includes(query) ||
        table.includes(query);

      return matchesType && matchesSearch;
    });
  }, [customers, searchQuery, activeFilter]);

  // ========================================
  // CUSTOMER DETAILS
  // ========================================

  const closeDetails = () => {
    setSelectedCustomer(null);
  };

  // ========================================
  // UI
  // ========================================

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F4F6FB] font-sans text-slate-900">

      <CRMSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="min-h-screen w-full lg:ml-64 lg:w-[calc(100%-16rem)]">

        {/* HEADER */}

        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-xl sm:px-6 lg:px-8">

          <div className="flex min-w-0 items-center gap-3">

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
              onClick={fetchCustomers}
              disabled={loading}
              aria-label="Refresh customers"
              className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
            >
              <RefreshCw
                size={19}
                className={loading ? "animate-spin" : ""}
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
              <User size={20} />
            </div>

          </div>

        </header>

        {/* MAIN CONTENT */}

        <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 xl:px-10">

          {/* HERO SECTION */}

          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#03114C] via-[#10245F] to-[#243B78] p-6 text-white shadow-xl sm:p-8">

            <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/5" />

            <div className="pointer-events-none absolute -bottom-32 right-36 h-64 w-64 rounded-full bg-orange-400/10 blur-3xl" />

            <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">

              <div className="max-w-2xl">

                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-blue-100">
                  <Sparkles size={14} className="text-orange-300" />
                  CUSTOMER RELATIONSHIPS
                </div>

                <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                  Customer Management
                </h1>

                <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100/80 sm:text-base">
                  Understand your customers, explore their order activity,
                  and manage registered and guest customer information.
                </p>

              </div>

              <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">

                <div className="rounded-xl bg-orange-400/20 p-3 text-orange-200">
                  <Users size={25} />
                </div>

                <div>
                  <p className="text-xs font-medium text-blue-100/70">
                    Total Customers
                  </p>

                  <p className="mt-1 text-3xl font-extrabold">
                    {customers.length}
                  </p>
                </div>

              </div>

            </div>

          </section>

          {/* STATISTICS */}

          <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

            <StatCard
              title="Total Customers"
              value={customers.length}
              subtitle="All customer records"
              icon={Users}
              iconStyle="bg-blue-50 text-blue-600"
            />

            <StatCard
              title="Registered Customers"
              value={registeredCount}
              subtitle="Customers with accounts"
              icon={UserRoundCheck}
              iconStyle="bg-emerald-50 text-emerald-600"
            />

            <StatCard
              title="Guest Customers"
              value={guestCount}
              subtitle="Customers ordering as guests"
              icon={UserRound}
              iconStyle="bg-orange-50 text-orange-600"
            />

          </section>

          {/* CUSTOMER DIRECTORY */}

          <section className="mt-8">

            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">

              <div>
                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-orange-50 p-2 text-orange-600">
                    <Users size={19} />
                  </div>

                  <h2 className="text-xl font-extrabold tracking-tight text-[#03114C]">
                    Customer Directory
                  </h2>
                </div>

                <p className="mt-2 text-sm text-slate-500">
                  Browse and view customer profiles from your assigned cafes.
                </p>
              </div>

              <button
                type="button"
                onClick={fetchCustomers}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#03114C] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#14265F] disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={loading ? "animate-spin" : ""}
                />
                Refresh Customers
              </button>

            </div>

            {/* SEARCH AND FILTER */}

            <div className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">

              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

                <div className="relative w-full lg:max-w-md">

                  <Search
                    size={19}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by customer name, phone or table..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-[#243B78] focus:bg-white focus:ring-4 focus:ring-blue-50"
                  />

                </div>

                <div className="flex flex-wrap items-center gap-2">

                  <div className="mr-1 flex items-center gap-1.5 text-xs font-bold text-slate-400">
                    <Filter size={15} />
                    FILTER
                  </div>

                  {["All", "Registered", "Guest"].map((filter) => {
                    const active = activeFilter === filter;

                    return (
                      <button
                        key={filter}
                        type="button"
                        onClick={() => setActiveFilter(filter)}
                        className={`rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                          active
                            ? "bg-[#03114C] text-white shadow-md shadow-blue-950/15"
                            : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {filter}
                      </button>
                    );
                  })}

                </div>

              </div>

            </div>

            {/* RESULTS HEADER */}

            {!loading && !error && (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-2">

                <div>
                  <h3 className="text-base font-extrabold text-[#03114C]">
                    Customer Profiles
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    Showing {filteredCustomers.length} of {customers.length} customers
                  </p>
                </div>

                <div className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                  {activeFilter === "All" ? "All Customers" : activeFilter}
                </div>

              </div>
            )}

            {/* ERROR */}

            {!loading && error && (
              <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5">

                <p className="text-sm font-semibold text-red-700">
                  {error}
                </p>

                <button
                  type="button"
                  onClick={fetchCustomers}
                  className="mt-3 text-sm font-bold text-red-700 underline"
                >
                  Try Again
                </button>

              </div>
            )}

            {/* LOADING */}

            {loading && (
              <div className="mt-6 flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white py-20 shadow-sm">

                <div className="rounded-2xl bg-orange-50 p-4 text-orange-500">
                  <RefreshCw size={28} className="animate-spin" />
                </div>

                <p className="mt-4 text-sm font-bold text-[#03114C]">
                  Loading customer profiles
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Fetching customer records from the server...
                </p>

              </div>
            )}

            {/* CUSTOMER CARDS */}

            {!loading && !error && (
              <>
                {filteredCustomers.length === 0 ? (
                  <div className="mt-5 rounded-3xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">

                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                      <Users size={30} />
                    </div>

                    <h3 className="mt-4 text-base font-extrabold text-[#03114C]">
                      {customers.length === 0
                        ? "No customers found"
                        : "No matching customers"}
                    </h3>

                    <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                      {customers.length === 0
                        ? "Customer records will appear here when orders exist for your assigned cafes."
                        : "Try changing your search or customer type filter."}
                    </p>

                    {(searchQuery || activeFilter !== "All") && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery("");
                          setActiveFilter("All");
                        }}
                        className="mt-5 rounded-xl bg-[#03114C] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#14265F]"
                      >
                        Clear Filters
                      </button>
                    )}

                  </div>
                ) : (
                  <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-2">

                    {filteredCustomers.map((customer) => {
                      const registered =
                        customer.type === "Registered";

                      return (
                        <article
                          key={customer.id}
                          className="group min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl"
                        >

                          <div
                            className={`h-1.5 ${
                              registered
                                ? "bg-gradient-to-r from-emerald-400 to-teal-500"
                                : "bg-gradient-to-r from-orange-400 to-amber-500"
                            }`}
                          />

                          <div className="p-5 sm:p-6">

                            <div className="flex items-start justify-between gap-3">

                              <div className="flex min-w-0 items-center gap-4">

                                <CustomerAvatar customer={customer} />

                                <div className="min-w-0">

                                  <h3 className="break-words text-lg font-extrabold text-[#03114C]">
                                    {customer.name || "Unnamed Customer"}
                                  </h3>

                                  {customer.phone ? (
                                    <p className="mt-1 flex items-center gap-1.5 break-all text-sm font-medium text-slate-500">
                                      <Phone size={14} className="shrink-0" />
                                      {customer.phone}
                                    </p>
                                  ) : (
                                    <p className="mt-1 text-sm text-slate-400">
                                      Phone not available
                                    </p>
                                  )}

                                </div>

                              </div>

                              <CustomerBadge type={customer.type} />

                            </div>

                            <div className="mt-6 grid grid-cols-2 gap-3">

                              <div className="rounded-xl bg-slate-50 p-3.5">
                                <div className="flex items-center gap-2 text-slate-400">
                                  <ShoppingBag size={15} />
                                  <span className="text-[11px] font-semibold">
                                    Total Orders
                                  </span>
                                </div>

                                <p className="mt-2 text-xl font-extrabold text-[#03114C]">
                                  {customer.totalOrders ?? 0}
                                </p>
                              </div>

                              <div className="rounded-xl bg-slate-50 p-3.5">
                                <div className="flex items-center gap-2 text-slate-400">
                                  <MapPin size={15} />
                                  <span className="text-[11px] font-semibold">
                                    Last Table
                                  </span>
                                </div>

                                <p className="mt-2 truncate text-sm font-extrabold text-[#03114C]">
                                  {customer.table || "Not available"}
                                </p>
                              </div>

                            </div>

                            <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">

                              <div className="min-w-0">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  Customer Category
                                </p>

                                <p className="mt-1 text-xs font-bold text-slate-600">
                                  {registered
                                    ? "Registered Account"
                                    : "Guest Order"}
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={() => setSelectedCustomer(customer)}
                                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#03114C] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#14265F]"
                              >
                                View Details
                                <ArrowRight size={15} />
                              </button>

                            </div>

                          </div>

                        </article>
                      );
                    })}

                  </div>
                )}
              </>
            )}

          </section>

          {/* FOOTER */}

          <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-slate-200 py-5 text-center sm:flex-row sm:text-left">
            <p className="text-xs text-slate-400">
              SeatSip Partner · Customer Management
            </p>

            <p className="text-xs font-medium text-slate-400">
              Customer information from your assigned cafes
            </p>
          </div>

        </main>

      </div>

      {/* CUSTOMER DETAILS MODAL */}

      {selectedCustomer && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#020817]/60 p-4 backdrop-blur-sm"
          onClick={closeDetails}
        >

          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/20 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >

            {/* MODAL HEADER */}

            <div className="relative overflow-hidden bg-gradient-to-br from-[#03114C] to-[#243B78] p-6 text-white">

              <div className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full border-[25px] border-white/5" />

              <div className="relative z-10 flex items-start justify-between gap-3">

                <div className="flex min-w-0 items-center gap-4">

                  <div className="rounded-2xl bg-white/15 p-1">
                    <CustomerAvatar customer={selectedCustomer} />
                  </div>

                  <div className="min-w-0">

                    <p className="text-[10px] font-bold uppercase tracking-widest text-blue-200">
                      Customer Profile
                    </p>

                    <h3 className="mt-1 break-words text-xl font-extrabold">
                      {selectedCustomer.name || "Unnamed Customer"}
                    </h3>

                    <div className="mt-2">
                      <CustomerBadge type={selectedCustomer.type} />
                    </div>

                  </div>

                </div>

                <button
                  type="button"
                  onClick={closeDetails}
                  aria-label="Close customer details"
                  className="shrink-0 rounded-xl bg-white/10 p-2 text-white transition hover:bg-white/20"
                >
                  <X size={20} />
                </button>

              </div>

            </div>

            {/* MODAL BODY */}

            <div className="space-y-5 p-5 sm:p-6">

              <div>
                <h4 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Contact Information
                </h4>

                <div className="space-y-3">

                  <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3.5">
                    <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
                      <Phone size={17} />
                    </div>

                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold text-slate-400">
                        Phone Number
                      </p>

                      <p className="mt-0.5 break-all text-sm font-bold text-[#03114C]">
                        {selectedCustomer.phone || "Not available"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3.5">
                    <div className="rounded-lg bg-orange-50 p-2 text-orange-600">
                      <MapPin size={17} />
                    </div>

                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold text-slate-400">
                        Last Table
                      </p>

                      <p className="mt-0.5 text-sm font-bold text-[#03114C]">
                        {selectedCustomer.table || "Not available"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3.5">
                    <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
                      <ShoppingBag size={17} />
                    </div>

                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold text-slate-400">
                        Total Orders
                      </p>

                      <p className="mt-0.5 text-sm font-bold text-[#03114C]">
                        {selectedCustomer.totalOrders ?? 0}
                      </p>
                    </div>
                  </div>

                </div>
              </div>

              {/* ACCOUNT INFORMATION */}

              {(selectedCustomer.approvalStatus ||
                selectedCustomer.accountStatus) && (
                <div>
                  <h4 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    Account Information
                  </h4>

                  <div className="rounded-xl border border-slate-100 bg-white p-4">

                    {selectedCustomer.approvalStatus && (
                      <div className="flex justify-between gap-3 py-1.5 text-sm">
                        <span className="text-slate-500">
                          Approval Status
                        </span>

                        <span className="font-bold text-[#03114C]">
                          {selectedCustomer.approvalStatus}
                        </span>
                      </div>
                    )}

                    {selectedCustomer.accountStatus && (
                      <div className="flex justify-between gap-3 py-1.5 text-sm">
                        <span className="text-slate-500">
                          Account Status
                        </span>

                        <span className="font-bold text-[#03114C]">
                          {selectedCustomer.accountStatus}
                        </span>
                      </div>
                    )}

                  </div>
                </div>
              )}

              {/* RECENT ORDER */}

              <div>

                <h4 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Recent Order
                </h4>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">

                  <div className="flex items-center gap-2">
                    <div className="rounded-lg bg-white p-2 text-orange-500 shadow-sm">
                      <ShoppingBag size={17} />
                    </div>

                    <p className="text-sm font-extrabold text-[#03114C]">
                      Latest Activity
                    </p>
                  </div>

                  <p className="mt-3 text-sm leading-6 text-slate-600">
                    {formatLastOrder(selectedCustomer.lastOrder)}
                  </p>

                  {selectedCustomer.lastOrder?.orderNumber && (
                    <p className="mt-3 text-xs font-bold text-[#03114C]">
                      Order No: {selectedCustomer.lastOrder.orderNumber}
                    </p>
                  )}

                  {selectedCustomer.lastOrder?.createdAt && (
                    <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
                      <CalendarDays size={14} />

                      {new Date(
                        selectedCustomer.lastOrder.createdAt
                      ).toLocaleString("en-IN")}
                    </div>
                  )}

                </div>

              </div>

            </div>

            {/* MODAL FOOTER */}

            <div className="flex justify-end border-t border-slate-100 px-5 py-4 sm:px-6">

              <button
                type="button"
                onClick={closeDetails}
                className="rounded-xl bg-[#03114C] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#14265F]"
              >
                Close
              </button>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}
