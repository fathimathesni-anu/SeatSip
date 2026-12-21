
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";

import {
  Menu,
  ShoppingCart,
  Bell,
  Search,
  ArrowRight,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  X,
  CheckCircle2,
  Clock,
  MapPin,
  ChevronLeft,
  ChevronRight,
  UserRound,
  Users,
  Utensils,
  ExternalLink,
  Timer,
  Ban,
  CalendarDays,
  CreditCard,
  Eye,
  Coffee,
  Sparkles,
} from "lucide-react";

import CRMSidebar from "../../Components/CRM/CRMSidebar";
import api from "../../services/api";

const FILTER_TABS = [
  "All Orders",
  "New",
  "Accepted",
  "Preparing",
  "Ready to Serve",
  "Completed",
  "Cancelled",
];

const STATUS_FILTER_MAP = {
  New: "Order Received",
  Accepted: "Accepted",
  Preparing: "Preparing",
  "Ready to Serve": "Ready to Serve",
  Completed: "Completed",
  Cancelled: "Cancelled",
};

const CUSTOMER_TYPE_FILTERS = [
  {
    label: "All Customers",
    value: "All",
    description: "View every order",
    icon: ShoppingCart,
    activeClass: "border-[#03114C] bg-blue-50 ring-1 ring-[#03114C]",
    iconClass: "bg-slate-100 text-slate-600",
  },
  {
    label: "Registered Customers",
    value: "Registered",
    description: "Member orders",
    icon: UserRound,
    activeClass: "border-blue-600 bg-blue-50 ring-1 ring-blue-600",
    iconClass: "bg-blue-50 text-blue-600",
  },
  {
    label: "Guest Customers",
    value: "Guest",
    description: "Guest orders",
    icon: Users,
    activeClass: "border-orange-500 bg-orange-50 ring-1 ring-orange-500",
    iconClass: "bg-orange-50 text-orange-600",
  },
];

const PAGE_LIMIT = 20;

const getCustomerDetails = (order) => {
  const customer =
    order.customerId && typeof order.customerId === "object"
      ? order.customerId
      : null;

  const isGuest = !order.customerId;

  return {
    isGuest,
    customerName: isGuest
      ? order.guestDetails?.name || "Guest"
      : customer?.name || order.customerName || "Registered Customer",
    customerPhone: isGuest
      ? order.guestDetails?.phone || ""
      : customer?.phone || order.customerPhone || "",
  };
};

const formatAmount = (amount) =>
  Number(amount || 0).toFixed(2);

export default function OrderManagement() {
  const navigate = useNavigate();
  const requestIdRef = useRef(0);

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [activeTab, setActiveTab] = useState("All Orders");
  const [customerTypeFilter, setCustomerTypeFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [statusHistory, setStatusHistory] = useState([]);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const [actionModal, setActionModal] = useState(null);
  const [preparationTime, setPreparationTime] = useState("15");
  const [cancellationReason, setCancellationReason] = useState("");
  const [actionModalError, setActionModalError] = useState("");
  const [actionSubmitting, setActionSubmitting] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);

  const [pagination, setPagination] = useState({
    currentPage: 1,
    limit: PAGE_LIMIT,
    totalOrders: 0,
    totalPages: 0,
  });

  const formatOrder = (order) => {
    const tableNumber =
      order.tableId && typeof order.tableId === "object"
        ? order.tableId.tableNumber
        : null;

    const { isGuest, customerName, customerPhone } =
      getCustomerDetails(order);

    return {
      ...order,
      id: order._id,
      displayId: order.orderNumber || "Order",
      table: tableNumber ? `Table ${tableNumber}` : "Table N/A",
      customerName,
      customerPhone,
      customerType: isGuest ? "Guest" : "Registered Customer",
      isGuest,
      status: order.orderStatus,
      items: order.items || [],
      total: Number(order.totalAmount || 0),
      createdAt: order.createdAt,
    };
  };

  // Search debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentPage(1);
      setDebouncedSearchQuery(searchQuery.trim());
    }, 400);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch orders
  const fetchOrders = useCallback(
    async (showLoader = true, page = 1) => {
      const requestId = ++requestIdRef.current;

      try {
        if (showLoader) {
          setLoading(true);
        } else {
          setRefreshing(true);
        }

        setError("");

        const params = {
          page,
          limit: PAGE_LIMIT,
        };

        if (activeTab !== "All Orders") {
          params.status = STATUS_FILTER_MAP[activeTab];
        }

        if (customerTypeFilter !== "All") {
          params.customerType = customerTypeFilter;
        }

        if (debouncedSearchQuery) {
          params.search = debouncedSearchQuery;
        }

        const response = await api.get("/crm/orders", { params });

        if (requestId !== requestIdRef.current) return;

        if (!response.data.success) {
          throw new Error(
            response.data.message || "Unable to fetch orders."
          );
        }

        setOrders((response.data.orders || []).map(formatOrder));

        const serverPagination = response.data.pagination || {};

        const updatedPagination = {
          currentPage: serverPagination.currentPage || page,
          limit: serverPagination.limit || PAGE_LIMIT,
          totalOrders: serverPagination.totalOrders || 0,
          totalPages: serverPagination.totalPages || 0,
        };

        setPagination(updatedPagination);

        if (
          serverPagination.currentPage &&
          serverPagination.currentPage !== page
        ) {
          setCurrentPage(serverPagination.currentPage);
        }
      } catch (err) {
        if (requestId !== requestIdRef.current) return;

        console.error("CRM orders fetch error:", err);

        if (err.response?.status === 401) {
          setError("Your CRM session has expired. Please log in again.");
        } else if (err.response?.status === 403) {
          setError(
            err.response?.data?.message ||
              "You do not have permission to view these orders."
          );
        } else {
          setError(
            err.response?.data?.message ||
              err.message ||
              "Failed to load orders. Please try again."
          );
        }
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [activeTab, customerTypeFilter, debouncedSearchQuery]
  );

  useEffect(() => {
    fetchOrders(true, currentPage);
  }, [fetchOrders, currentPage]);

  // Order details
  const closeDetailsModal = () => {
    setDetailsModalOpen(false);
    setSelectedOrder(null);
    setStatusHistory([]);
    setDetailsError("");
    setDetailsLoading(false);
  };

  const fetchOrderDetails = async (orderId) => {
    try {
      setDetailsModalOpen(true);
      setDetailsLoading(true);
      setDetailsError("");
      setSelectedOrder(null);
      setStatusHistory([]);

      const response = await api.get(`/crm/orders/${orderId}`);

      if (!response.data.success) {
        throw new Error(
          response.data.message || "Unable to fetch order details."
        );
      }

      setSelectedOrder(formatOrder(response.data.order));
      setStatusHistory(response.data.statusHistory || []);
    } catch (err) {
      console.error("Order details error:", err);

      setDetailsError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load order details."
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  // Update order status
  const updateOrderStatus = async (orderId, newStatus, extraData = {}) => {
    try {
      setUpdatingOrderId(orderId);
      setError("");

      const response = await api.patch(
        `/crm/orders/${orderId}/status`,
        {
          status: newStatus,
          ...extraData,
        }
      );

      if (!response.data.success) {
        throw new Error(
          response.data.message || "Status update failed."
        );
      }

      await fetchOrders(false, currentPage);

      if (detailsModalOpen && selectedOrder?._id === orderId) {
        await fetchOrderDetails(orderId);
      }

      return true;
    } catch (err) {
      console.error("Order status update error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to update order status."
      );

      return false;
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleAccept = async (orderId) => {
    await updateOrderStatus(orderId, "Accepted", {
      note: "Order accepted by CRM.",
    });
  };

  const handleMarkReady = async (orderId) => {
    await updateOrderStatus(orderId, "Ready to Serve", {
      note: "Order is ready to serve.",
    });
  };

  const handleComplete = async (orderId) => {
    await updateOrderStatus(orderId, "Completed", {
      note: "Order completed successfully.",
    });
  };

  const handleStartPreparing = (orderId) => {
    setPreparationTime("15");
    setActionModalError("");
    setActionModal({ type: "preparation", orderId });
  };

  const handleCancel = (orderId) => {
    setCancellationReason("");
    setActionModalError("");
    setActionModal({ type: "cancellation", orderId });
  };

  const closeActionModal = () => {
    if (actionSubmitting) return;

    setActionModal(null);
    setPreparationTime("15");
    setCancellationReason("");
    setActionModalError("");
  };

  const handleActionModalSubmit = async (e) => {
    e.preventDefault();

    if (!actionModal || actionSubmitting) return;

    setActionModalError("");

    if (actionModal.type === "preparation") {
      const minutes = Number(preparationTime);

      if (!Number.isInteger(minutes) || minutes <= 0) {
        setActionModalError(
          "Please enter a valid preparation time in minutes."
        );
        return;
      }

      setActionSubmitting(true);

      const success = await updateOrderStatus(
        actionModal.orderId,
        "Preparing",
        {
          preparationTime: minutes,
          note: "Order preparation started.",
        }
      );

      setActionSubmitting(false);

      if (success) {
        setActionModal(null);
        setPreparationTime("15");
        setActionModalError("");
      }

      return;
    }

    if (actionModal.type === "cancellation") {
      const reason = cancellationReason.trim();

      if (!reason) {
        setActionModalError("Please provide a cancellation reason.");
        return;
      }

      setActionSubmitting(true);

      const success = await updateOrderStatus(
        actionModal.orderId,
        "Cancelled",
        { cancellationReason: reason }
      );

      setActionSubmitting(false);

      if (success) {
        setActionModal(null);
        setCancellationReason("");
        setActionModalError("");
      }
    }
  };

  const getBadgeStyle = (status) => {
    switch (status) {
      case "Order Received":
        return "bg-amber-100 text-amber-800";
      case "Accepted":
        return "bg-indigo-100 text-indigo-700";
      case "Preparing":
        return "bg-blue-100 text-blue-700";
      case "Ready to Serve":
        return "bg-purple-100 text-purple-700";
      case "Completed":
        return "bg-emerald-100 text-emerald-700";
      case "Cancelled":
        return "bg-red-100 text-red-700";
      default:
        return "bg-slate-100 text-slate-700";
    }
  };

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Order action buttons
  const renderActions = (order) => {
    const isUpdating = updatingOrderId === order.id;

    return (
      <div className="flex flex-wrap items-center gap-2">
        {order.status === "Order Received" && (
          <>
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => handleAccept(order.id)}
              className="rounded-xl bg-[#03114C] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#14265F] disabled:opacity-50"
            >
              {isUpdating ? "Updating..." : "Accept Order"}
            </button>

            <button
              type="button"
              disabled={isUpdating}
              onClick={() => handleCancel(order.id)}
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
            >
              Reject
            </button>
          </>
        )}

        {order.status === "Accepted" && (
          <button
            type="button"
            disabled={isUpdating}
            onClick={() => handleStartPreparing(order.id)}
            className="rounded-xl bg-[#03114C] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#14265F] disabled:opacity-50"
          >
            {isUpdating ? "Updating..." : "Start Preparing"}
          </button>
        )}

        {order.status === "Preparing" && (
          <button
            type="button"
            disabled={isUpdating}
            onClick={() => handleMarkReady(order.id)}
            className="rounded-xl bg-purple-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-purple-700 disabled:opacity-50"
          >
            {isUpdating ? "Updating..." : "Mark Ready"}
          </button>
        )}

        {order.status === "Ready to Serve" && (
          <button
            type="button"
            disabled={isUpdating}
            onClick={() => handleComplete(order.id)}
            className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {isUpdating ? "Updating..." : "Complete Order"}
          </button>
        )}

        <button
          type="button"
          onClick={() => fetchOrderDetails(order.id)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-[#03114C] transition hover:border-[#03114C] hover:bg-blue-50"
        >
          <Eye size={15} />
          View Details
        </button>
      </div>
    );
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  const handleCustomerTypeChange = (type) => {
    setCustomerTypeFilter(type);
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setActiveTab("All Orders");
    setCustomerTypeFilter("All");
    setSearchQuery("");
    setCurrentPage(1);
  };

  // Guest menu navigation
  const handleGuestMenu = () => {
    try {
      const storedCafes = sessionStorage.getItem(
        "platerCRMAssignedCafes"
      );

      if (!storedCafes) {
        window.alert(
          "No assigned cafe information found. Please log in again."
        );
        return;
      }

      const assignedCafes = JSON.parse(storedCafes);

      if (!Array.isArray(assignedCafes) || assignedCafes.length === 0) {
        window.alert("You do not have any assigned cafes.");
        return;
      }

      const selectedCafe = assignedCafes[0];

      const cafeId =
        typeof selectedCafe.cafeId === "object"
          ? selectedCafe.cafeId?._id
          : selectedCafe.cafeId;

      if (!cafeId) {
        window.alert("Cafe information is unavailable.");
        return;
      }

      navigate("/customer/home", {
        state: {
          cafeId: String(cafeId),
          cafeName: selectedCafe.cafeName || "Cafe",
          guest: true,
          source: "crm",
          crmMenuPreview: true,
        },
      });
    } catch (error) {
      console.error("Guest menu navigation error:", error);
      window.alert("Unable to open the cafe menu. Please try again.");
    }
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F4F6FB] font-sans text-slate-900">
      <CRMSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="min-h-screen w-full lg:ml-64 lg:w-[calc(100%-16rem)]">
        {/* TOP HEADER */}
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="rounded-xl p-2 text-[#03114C] transition hover:bg-slate-100 lg:hidden"
            >
              <Menu size={22} />
            </button>

            <div className="relative w-full max-w-lg">
              <Search
                size={17}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search orders, customers or tables..."
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2.5 pl-10 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-[#03114C] focus:bg-white focus:ring-4 focus:ring-blue-50"
              />
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={handleGuestMenu}
              className="inline-flex items-center gap-2 rounded-xl bg-[#FB7500] px-3 py-2.5 text-xs font-bold text-white shadow-sm shadow-orange-200 transition hover:bg-[#E96900] sm:px-4 sm:text-sm"
            >
              <Utensils size={16} />
              <span className="hidden sm:inline">Guest Menu</span>
              <ExternalLink size={13} />
            </button>

            <button
              type="button"
              onClick={() => fetchOrders(false, currentPage)}
              disabled={refreshing}
              aria-label="Refresh orders"
              className="rounded-xl border border-slate-200 p-2.5 text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={17}
                className={refreshing ? "animate-spin" : ""}
              />
            </button>

            <button
              type="button"
              aria-label="Notifications"
              className="relative rounded-xl border border-slate-200 p-2.5 text-slate-600 transition hover:bg-slate-50"
            >
              <Bell size={18} />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1550px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8 xl:px-10">
          {/* PAGE INTRO */}
          <section className="relative overflow-hidden rounded-[26px] bg-[#03114C] p-6 text-white shadow-xl shadow-blue-950/10 sm:p-8">
            <div className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full border-[35px] border-white/5" />
            <div className="pointer-events-none absolute -bottom-24 right-36 h-48 w-48 rounded-full bg-[#FB7500]/15 blur-3xl" />

            <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[1.8px] text-orange-200">
                  <Sparkles size={13} />
                  SeatSip Partner Workspace
                </div>

                <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                  Order Management
                </h1>

                <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100/75">
                  Keep every order moving smoothly, from the first request
                  to the final serving.
                </p>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FB7500] text-white">
                  <Coffee size={22} />
                </div>
                <div>
                  <p className="text-xs text-blue-100/70">
                    Orders in this view
                  </p>
                  <p className="mt-0.5 text-2xl font-extrabold tabular-nums">
                    {pagination.totalOrders}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* ERROR MESSAGE */}
          {error && (
            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle size={19} className="mt-0.5 shrink-0" />
              <div className="flex-1">{error}</div>
              <button
                type="button"
                onClick={() => setError("")}
                aria-label="Close error"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {/* CUSTOMER TYPE FILTERS */}
          <section className="mt-7">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold text-[#03114C]">
                  Customer Orders
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Choose which customer orders to display.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {CUSTOMER_TYPE_FILTERS.map((filter) => {
                const Icon = filter.icon;
                const isActive = customerTypeFilter === filter.value;

                return (
                  <button
                    key={filter.value}
                    type="button"
                    onClick={() => handleCustomerTypeChange(filter.value)}
                    aria-pressed={isActive}
                    className={`group flex items-center gap-3 rounded-2xl border p-4 text-left transition duration-200 ${
                      isActive
                        ? `${filter.activeClass} shadow-sm`
                        : "border-slate-200 bg-white hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                    }`}
                  >
                    <div className={`rounded-xl p-3 ${filter.iconClass}`}>
                      <Icon size={20} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-800">
                        {filter.label}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {filter.description}
                      </p>
                    </div>

                    {isActive && (
                      <CheckCircle2
                        size={19}
                        className="shrink-0 text-[#03114C]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* STATUS FILTERS */}
          <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
            <div className="mb-3 flex items-center justify-between gap-3 px-1">
              <div>
                <h2 className="text-sm font-extrabold text-[#03114C]">
                  Order Status
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Filter orders by their current progress.
                </p>
              </div>
              <span className="hidden rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#03114C] sm:inline-flex">
                {pagination.totalOrders} orders
              </span>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              {FILTER_TABS.map((tab) => {
                const isActive = activeTab === tab;

                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => handleTabChange(tab)}
                    className={`shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                      isActive
                        ? "bg-[#03114C] text-white shadow-md shadow-blue-950/15"
                        : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>
          </section>

          {/* RESULTS BAR */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#03114C]">
                Order List
              </h2>
              {!loading && (
                <p className="mt-1 text-xs text-slate-500">
                  Showing {orders.length} of {pagination.totalOrders} orders
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
              <span className="rounded-lg bg-white px-3 py-2 shadow-sm">
                {customerTypeFilter === "All"
                  ? "All Customers"
                  : customerTypeFilter === "Registered"
                  ? "Registered Customers"
                  : "Guest Customers"}
              </span>
              <span className="rounded-lg bg-white px-3 py-2 shadow-sm">
                Page {pagination.currentPage} of {pagination.totalPages || 1}
              </span>
            </div>
          </div>

          {/* ORDER CARDS */}
          <div className="mt-4 space-y-4">
            {loading ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-20">
                <LoaderCircle
                  size={32}
                  className="animate-spin text-[#FB7500]"
                />
                <p className="mt-4 text-sm font-semibold text-slate-600">
                  Loading your orders...
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Please wait a moment.
                </p>
              </div>
            ) : orders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-50 text-[#FB7500]">
                  <ShoppingCart size={29} />
                </div>
                <h3 className="mt-4 text-lg font-extrabold text-[#03114C]">
                  No orders found
                </h3>
                <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">
                  There are no orders matching your selected filters.
                  Try changing the filters or search again.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 rounded-xl bg-[#03114C] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#14265F]"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              orders.map((order) => (
                <article
                  key={order.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:border-blue-200 hover:shadow-lg hover:shadow-slate-200/50"
                >
                  <div className="h-1 bg-gradient-to-r from-[#03114C] via-[#284A91] to-[#FB7500]" />

                  <div className="p-5 sm:p-6">
                    {/* ORDER HEADER */}
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div className="flex min-w-0 gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#03114C]">
                          <ShoppingCart size={21} />
                        </div>

                        <div className="min-w-0">
                          <h3 className="break-all text-base font-extrabold text-[#03114C] sm:text-lg">
                            {order.displayId}
                          </h3>

                          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <MapPin size={13} />
                              {order.table}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Clock size={13} />
                              {formatDate(order.createdAt)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <span
                        className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-extrabold ${getBadgeStyle(
                          order.status
                        )}`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {order.status}
                      </span>
                    </div>

                    {/* CUSTOMER INFORMATION */}
                    <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl bg-[#F8FAFD] p-4 sm:grid-cols-2">
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                            order.isGuest
                              ? "bg-orange-100 text-orange-600"
                              : "bg-blue-100 text-blue-700"
                          }`}
                        >
                          {order.isGuest ? (
                            <Users size={18} />
                          ) : (
                            <UserRound size={18} />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-800">
                            {order.customerName}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {order.customerType}
                            {order.customerPhone
                              ? ` • ${order.customerPhone}`
                              : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 sm:justify-end">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-500 shadow-sm">
                          <CreditCard size={18} />
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">
                            Payment
                          </p>
                          <p className="mt-0.5 text-sm font-bold text-slate-800">
                            {order.paymentMethod || "N/A"}
                            <span
                              className={`ml-2 text-xs ${
                                order.paymentStatus === "Paid"
                                  ? "text-emerald-600"
                                  : "text-amber-600"
                              }`}
                            >
                              {order.paymentStatus || "Pending"}
                            </span>
                          </p>
                        </div>
                      </div>
                    </div>

                    {order.cafeId?.cafeName && (
                      <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                        <MapPin size={13} className="text-[#FB7500]" />
                        {order.cafeId.cafeName}
                      </p>
                    )}

                    {/* ORDER ITEMS */}
                    <div className="mt-5">
                      <div className="mb-3 flex items-center justify-between">
                        <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                          Ordered Items
                        </h4>
                        <span className="text-xs font-semibold text-slate-400">
                          {order.items.length} item type(s)
                        </span>
                      </div>

                      <div className="space-y-3">
                        {order.items.map((item, index) => (
                          <div
                            key={index}
                            className="flex items-start justify-between gap-4 border-b border-dashed border-slate-100 pb-3 last:border-0 last:pb-0"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-800">
                                {item.productName}{" "}
                                <span className="text-slate-500">
                                  × {item.quantity}
                                </span>
                              </p>

                              {item.selectedSize && (
                                <p className="mt-1 text-xs text-slate-500">
                                  Size: {item.selectedSize}
                                </p>
                              )}

                              {item.addons?.length > 0 && (
                                <p className="mt-1 text-xs text-slate-500">
                                  Add-ons:{" "}
                                  {item.addons
                                    .map((addon) => addon.name)
                                    .join(", ")}
                                </p>
                              )}

                              {item.instructions && (
                                <p className="mt-1 text-xs italic text-slate-500">
                                  Note: {item.instructions}
                                </p>
                              )}
                            </div>

                            <span className="shrink-0 text-sm font-bold tabular-nums text-slate-700">
                              {formatAmount(item.subtotal)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* TOTAL AND ACTIONS */}
                    <div className="mt-5 flex flex-col justify-between gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Order Total
                        </p>
                        <p className="mt-1 text-2xl font-extrabold tabular-nums text-[#03114C]">
                          {formatAmount(order.total)}
                        </p>
                      </div>

                      {renderActions(order)}
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>

          {/* PAGINATION */}
          {!loading && pagination.totalPages > 1 && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium text-slate-500">
                Page {pagination.currentPage} of {pagination.totalPages}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pagination.currentPage <= 1 || loading}
                  onClick={() =>
                    setCurrentPage((prev) => Math.max(prev - 1, 1))
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={15} />
                  Previous
                </button>

                <button
                  type="button"
                  disabled={
                    pagination.currentPage >= pagination.totalPages ||
                    loading
                  }
                  onClick={() =>
                    setCurrentPage((prev) =>
                      Math.min(prev + 1, pagination.totalPages)
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#03114C] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#14265F] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ORDER DETAILS MODAL */}
      {detailsModalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#020817]/65 p-3 backdrop-blur-sm sm:p-5"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeDetailsModal();
          }}
        >
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-100 bg-white p-5 sm:p-6">
              <div>
                <div className="mb-2 inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest text-[#FB7500]">
                  <Coffee size={13} />
                  SeatSip Partner
                </div>
                <h2 className="text-xl font-extrabold text-[#03114C]">
                  Order Details
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {selectedOrder?.displayId || "Loading order..."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeDetailsModal}
                aria-label="Close order details"
                className="rounded-xl bg-slate-100 p-2 text-slate-500 transition hover:bg-slate-200"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-5 sm:p-6">
              {detailsLoading ? (
                <div className="flex flex-col items-center justify-center py-14">
                  <LoaderCircle
                    size={30}
                    className="animate-spin text-[#FB7500]"
                  />
                  <p className="mt-3 text-sm text-slate-500">
                    Loading order details...
                  </p>
                </div>
              ) : detailsError ? (
                <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  <AlertCircle size={19} className="mt-0.5 shrink-0" />
                  <p>{detailsError}</p>
                </div>
              ) : selectedOrder ? (
                <>
                  <div className="rounded-2xl bg-[#F5F7FC] p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-slate-500">
                        Current status
                      </span>
                      <span
                        className={`rounded-full px-3 py-1.5 text-xs font-bold ${getBadgeStyle(
                          selectedOrder.status
                        )}`}
                      >
                        {selectedOrder.status}
                      </span>
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {[
                        ["Customer", selectedOrder.customerName],
                        ["Order type", selectedOrder.customerType],
                        ["Table", selectedOrder.table],
                        ["Payment", selectedOrder.paymentStatus || "Pending"],
                        [
                          "Customer phone",
                          selectedOrder.customerPhone || "Not provided",
                        ],
                        [
                          "Cafe",
                          selectedOrder.cafeId?.cafeName || "Not available",
                        ],
                      ].map(([label, value]) => (
                        <div key={label}>
                          <p className="text-xs font-medium text-slate-500">
                            {label}
                          </p>
                          <p className="mt-1 break-words text-sm font-bold text-slate-800">
                            {value}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <h3 className="mt-6 text-sm font-extrabold text-[#03114C]">
                    Ordered Items
                  </h3>

                  <div className="mt-3 space-y-3">
                    {selectedOrder.items.map((item, index) => (
                      <div
                        key={index}
                        className="flex justify-between gap-3 rounded-xl border border-slate-100 p-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-800">
                            {item.productName} × {item.quantity}
                          </p>

                          {item.selectedSize && (
                            <p className="mt-1 text-xs text-slate-500">
                              Size: {item.selectedSize}
                            </p>
                          )}

                          {item.addons?.length > 0 && (
                            <p className="mt-1 text-xs text-slate-500">
                              Add-ons:{" "}
                              {item.addons
                                .map((addon) => addon.name)
                                .join(", ")}
                            </p>
                          )}

                          {item.instructions && (
                            <p className="mt-1 text-xs text-slate-500">
                              Note: {item.instructions}
                            </p>
                          )}
                        </div>

                        <span className="shrink-0 text-sm font-bold tabular-nums text-slate-700">
                          {formatAmount(item.subtotal)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 flex items-center justify-between rounded-xl bg-[#03114C] p-4 text-white">
                    <span className="text-sm font-semibold">
                      Total Amount
                    </span>
                    <span className="text-xl font-extrabold tabular-nums">
                      {formatAmount(selectedOrder.total)}
                    </span>
                  </div>

                  {selectedOrder.preparationTime && (
                    <p className="mt-4 flex items-center gap-2 text-sm text-slate-600">
                      <Timer size={16} className="text-[#FB7500]" />
                      Preparation time:{" "}
                      <strong>
                        {selectedOrder.preparationTime} minutes
                      </strong>
                    </p>
                  )}

                  {selectedOrder.cancellationReason && (
                    <div className="mt-4 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
                      <strong>Cancellation reason</strong>
                      <p className="mt-1">
                        {selectedOrder.cancellationReason}
                      </p>
                    </div>
                  )}

                  <h3 className="mt-7 text-sm font-extrabold text-[#03114C]">
                    Order Status History
                  </h3>

                  <div className="mt-4 space-y-4">
                    {statusHistory.length === 0 ? (
                      <p className="text-sm text-slate-500">
                        No status history available.
                      </p>
                    ) : (
                      statusHistory.map((history, index) => (
                        <div
                          key={history._id || index}
                          className="flex gap-3"
                        >
                          <div className="flex flex-col items-center">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-50 text-[#FB7500]">
                              <CheckCircle2 size={16} />
                            </div>
                            {index !== statusHistory.length - 1 && (
                              <div className="mt-1 h-full min-h-5 w-px bg-orange-100" />
                            )}
                          </div>

                          <div className="pb-2">
                            <p className="text-sm font-bold text-slate-800">
                              {history.previousStatus
                                ? `${history.previousStatus} → ${history.newStatus}`
                                : history.newStatus}
                            </p>

                            {history.note && (
                              <p className="mt-1 text-xs text-slate-500">
                                {history.note}
                              </p>
                            )}

                            <p className="mt-1 text-xs text-slate-400">
                              {formatDate(history.updatedAt)}
                            </p>

                            {history.updatedBy?.name && (
                              <p className="mt-1 text-xs text-slate-500">
                                Updated by: {history.updatedBy.name}
                              </p>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              ) : null}

              <button
                type="button"
                onClick={closeDetailsModal}
                className="mt-7 w-full rounded-xl bg-[#03114C] py-3 text-sm font-bold text-white transition hover:bg-[#14265F]"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PREPARATION / CANCELLATION MODAL */}
      {actionModal && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#020817]/65 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeActionModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="action-modal-title"
            className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <div
                  className={`rounded-xl p-3 ${
                    actionModal.type === "preparation"
                      ? "bg-blue-50 text-blue-600"
                      : "bg-red-50 text-red-600"
                  }`}
                >
                  {actionModal.type === "preparation" ? (
                    <Timer size={23} />
                  ) : (
                    <Ban size={23} />
                  )}
                </div>

                <div>
                  <h2
                    id="action-modal-title"
                    className="text-lg font-extrabold text-[#03114C]"
                  >
                    {actionModal.type === "preparation"
                      ? "Start Preparing"
                      : "Cancel Order"}
                  </h2>
                  <p className="mt-1 text-sm leading-5 text-slate-500">
                    {actionModal.type === "preparation"
                      ? "Set the estimated time to prepare this order."
                      : "Please provide a reason for cancelling this order."}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeActionModal}
                disabled={actionSubmitting}
                aria-label="Close modal"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 disabled:opacity-40"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleActionModalSubmit}>
              <div className="space-y-4 p-5 sm:p-6">
                {actionModal.type === "preparation" ? (
                  <>
                    <div>
                      <label
                        htmlFor="preparationTime"
                        className="mb-2 block text-sm font-bold text-slate-700"
                      >
                        Preparation time
                      </label>

                      <div className="relative">
                        <input
                          id="preparationTime"
                          type="number"
                          min="1"
                          step="1"
                          required
                          autoFocus
                          value={preparationTime}
                          onChange={(e) =>
                            setPreparationTime(e.target.value)
                          }
                          placeholder="Enter minutes"
                          disabled={actionSubmitting}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 pr-20 text-base font-semibold outline-none transition focus:border-[#03114C] focus:bg-white focus:ring-4 focus:ring-blue-50 disabled:bg-slate-100"
                        />
                        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                          Minutes
                        </span>
                      </div>

                      <p className="mt-2 text-xs text-slate-500">
                        Enter the estimated preparation time as a whole number.
                      </p>
                    </div>

                    <div className="rounded-xl bg-blue-50 p-3 text-sm text-blue-700">
                      <div className="flex items-start gap-2">
                        <Clock size={17} className="mt-0.5 shrink-0" />
                        <p>
                          The order will move to Preparing after confirmation.
                        </p>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label
                        htmlFor="cancellationReason"
                        className="mb-2 block text-sm font-bold text-slate-700"
                      >
                        Cancellation reason
                      </label>

                      <textarea
                        id="cancellationReason"
                        rows={4}
                        required
                        autoFocus
                        value={cancellationReason}
                        onChange={(e) =>
                          setCancellationReason(e.target.value)
                        }
                        placeholder="Explain why this order is being cancelled..."
                        disabled={actionSubmitting}
                        className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-red-400 focus:bg-white focus:ring-4 focus:ring-red-50 disabled:bg-slate-100"
                      />

                      <p className="mt-2 text-xs text-slate-500">
                        A cancellation reason is required and will be saved with the order.
                      </p>
                    </div>

                    <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                      <div className="flex items-start gap-2">
                        <AlertCircle size={17} className="mt-0.5 shrink-0" />
                        <p>
                          This action will cancel the order. Please check before confirming.
                        </p>
                      </div>
                    </div>
                  </>
                )}

                {actionModalError && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    <AlertCircle size={17} className="mt-0.5 shrink-0" />
                    <p>{actionModalError}</p>
                  </div>
                )}
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50 p-5 sm:flex-row sm:justify-end sm:p-6">
                <button
                  type="button"
                  onClick={closeActionModal}
                  disabled={actionSubmitting}
                  className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
                >
                  Go Back
                </button>

                <button
                  type="submit"
                  disabled={actionSubmitting}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    actionModal.type === "preparation"
                      ? "bg-[#03114C] hover:bg-[#14265F]"
                      : "bg-red-600 hover:bg-red-700"
                  }`}
                >
                  {actionSubmitting ? (
                    <>
                      <LoaderCircle size={17} className="animate-spin" />
                      Processing...
                    </>
                  ) : actionModal.type === "preparation" ? (
                    "Start Preparing"
                  ) : (
                    "Confirm Cancellation"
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
