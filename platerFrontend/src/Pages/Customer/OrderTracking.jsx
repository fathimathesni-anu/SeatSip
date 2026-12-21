import React, { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  ShoppingBag,
  Banknote,
  ChefHat,
  Utensils,
  PackageCheck,
  Home,
  RefreshCw,
  AlertCircle,
  MapPin,
  Sparkles,
  ReceiptText,
  Coffee,
  CircleCheck,
  XCircle,
} from "lucide-react";
import api from "../../services/api";

const GUEST_SESSION_KEY = "platerGuestSession";
const ACTIVE_ORDER_KEY = "platerActiveOrder";

const TRACKING_STEPS = [
  {
    title: "Order Received",
    description: "Your order has reached the cafe.",
    detail: "We have your order details.",
    icon: ShoppingBag,
  },
  {
    title: "Accepted",
    description: "The cafe has accepted your order.",
    detail: "Your order is confirmed.",
    icon: PackageCheck,
  },
  {
    title: "Preparing",
    description: "Freshly prepared by the kitchen.",
    detail: "Good food takes a little care.",
    icon: ChefHat,
  },
  {
    title: "Ready to Serve",
    description: "Your meal is ready for your table.",
    detail: "The cafe is ready to serve you.",
    icon: Utensils,
  },
  {
    title: "Completed",
    description: "Enjoy your meal!",
    detail: "Thank you for dining with us.",
    icon: CheckCircle2,
  },
];

function getSavedData(key) {
  try {
    return JSON.parse(sessionStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}

function getCustomerToken(order) {
  if (order?.customerToken) return order.customerToken;
  try {
    return (
      localStorage.getItem("platerCustomerToken") ||
      localStorage.getItem("customerToken") ||
      localStorage.getItem("token") ||
      sessionStorage.getItem("platerCustomerToken") ||
      sessionStorage.getItem("customerToken") ||
      sessionStorage.getItem("token") ||
      ""
    );
  } catch {
    return "";
  }
}

function getOrderId(source) {
  if (!source || typeof source !== "object") return "";
  return source.orderId || source._id || source.id || "";
}

function formatAmount(value) {
  return Math.round(Number(value) || 0).toLocaleString("en-IN");
}

export default function OrderTracking() {
  const navigate = useNavigate();
  const location = useLocation();

  const [order, setOrder] = useState(() => {
    const savedOrder = getSavedData(ACTIVE_ORDER_KEY);
    return { ...(savedOrder || {}), ...(location.state || {}) };
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const orderId = getOrderId(order);
  const savedSession = getSavedData(GUEST_SESSION_KEY);
  const guestSessionToken =
    order.guestSessionToken || savedSession?.guestSessionToken || "";
  const customerToken = getCustomerToken(order);

  const isCustomerOrder = Boolean(
    order.customerId || (!guestSessionToken && customerToken)
  );

  const tableNumber =
    order.tableNumber || savedSession?.tableNumber || "05";
  const cafeName =
    order.cafeName || savedSession?.cafeName || "The Green Leaf Cafe";

  const currentStatus = order.orderStatus || "Order Received";
  const isCompleted = currentStatus === "Completed";
  const isCancelled = currentStatus === "Cancelled";
  const isTerminal = isCompleted || isCancelled;

  const fetchOrderTracking = useCallback(
    async ({ manual = false } = {}) => {
      try {
        if (manual) {
          setRefreshing(true);
          setError("");
        }

        if (!orderId) {
          setError("Order ID is missing. Please open your order again.");
          return;
        }

        let response;
        if (isCustomerOrder) {
          if (!customerToken) {
            setError("Please log in to track your order.");
            return;
          }
          response = await api.get(
            `/orders/customer/${encodeURIComponent(orderId)}/tracking`,
            {
              headers: {
                Authorization: `Bearer ${customerToken}`,
              },
            }
          );
        } else {
          if (!guestSessionToken) {
            setError("Guest session not found. Please scan the cafe QR code again.");
            return;
          }
          response = await api.get(
            `/orders/guest/${encodeURIComponent(orderId)}/tracking`,
            {
              headers: {
                "x-guest-session-token": guestSessionToken,
              },
            }
          );
        }

        const updatedOrder =
          response.data?.order ||
          response.data?.data?.order ||
          response.data?.data ||
          null;

        if (!response.data?.success || !updatedOrder) {
          throw new Error(
            response.data?.message ||
              "Unable to retrieve order tracking details."
          );
        }

        setOrder((previous) => {
          const mergedOrder = {
            ...previous,
            ...updatedOrder,
            guestSessionToken:
              previous.guestSessionToken || guestSessionToken,
          };
          try {
            sessionStorage.setItem(
              ACTIVE_ORDER_KEY,
              JSON.stringify(mergedOrder)
            );
          } catch {
            // Ignore session storage errors.
          }
          return mergedOrder;
        });
        setError("");
      } catch (err) {
        setError(
          err.response?.data?.message ||
            err.message ||
            "Unable to load order tracking details."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [orderId, guestSessionToken, customerToken, isCustomerOrder]
  );

  useEffect(() => {
    fetchOrderTracking();
  }, [fetchOrderTracking]);

  useEffect(() => {
    const hasAuth = isCustomerOrder
      ? Boolean(customerToken)
      : Boolean(guestSessionToken);

    if (!orderId || !hasAuth || isTerminal) return undefined;

    const interval = setInterval(() => fetchOrderTracking(), 10000);
    return () => clearInterval(interval);
  }, [
    orderId,
    guestSessionToken,
    customerToken,
    isCustomerOrder,
    isTerminal,
    fetchOrderTracking,
  ]);

  const matchedStep = TRACKING_STEPS.findIndex(
    (step) => step.title.toLowerCase() === String(currentStatus).toLowerCase()
  );
  const currentStep = matchedStep >= 0 ? matchedStep : 0;
  const currentStatusDetails = TRACKING_STEPS[currentStep];
  const CurrentIcon = currentStatusDetails.icon;

  const orderedItems = order.items || order.cartItems || [];
  const finalTotal = Number(order.totalAmount ?? order.total ?? 0);

  const getItemTotal = (item) => {
    if (item.subtotal !== undefined && item.subtotal !== null) {
      return Number(item.subtotal) || 0;
    }
    return (
      (Number(item.unitPrice ?? item.price) || 0) *
      (Number(item.quantity) || 0)
    );
  };

  const handleBackToHome = () => {
    const target = isCustomerOrder
      ? `/customer/home?table=${tableNumber}`
      : `/customer/home?table=${tableNumber}&guest=true`;

    navigate(target, {
      state: {
        cafeId: order.cafeId || savedSession?.cafeId,
        cafeName,
        tableId: order.tableId || savedSession?.tableId,
        tableNumber,
        guest: !isCustomerOrder,
        guestSessionId:
          order.guestSessionId || savedSession?.guestSessionId,
        guestSessionToken,
      },
    });
  };

  return (
    <div className="min-h-screen bg-[#F2F5FA] text-[#071A42]">
      <div className="relative mx-auto min-h-screen w-full max-w-[430px] overflow-hidden bg-[#F7F9FC] pb-8 shadow-[0_0_60px_rgba(7,26,66,0.10)]">
        {/* Subtle brand backdrop */}
        <div className="pointer-events-none absolute -right-24 top-24 h-56 w-56 rounded-full bg-orange-100/70 blur-3xl" />
        <div className="pointer-events-none absolute -left-28 top-[470px] h-56 w-56 rounded-full bg-blue-100/70 blur-3xl" />

        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#071A42]/95 px-4 py-3.5 text-white shadow-lg shadow-[#071A42]/10 backdrop-blur-xl">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Go back"
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
            >
              <ArrowLeft size={18} />
            </button>
            <div className="min-w-0 leading-tight">
              <p className="text-[9px] font-extrabold uppercase tracking-[0.22em] text-orange-300">
                SeatSip
              </p>
              <h1 className="mt-0.5 truncate text-[15px] font-extrabold tracking-tight">
                Order tracking
              </h1>
            </div>
          </div>
          <button
            type="button"
            onClick={() => fetchOrderTracking({ manual: true })}
            disabled={refreshing}
            aria-label="Refresh order status"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin text-orange-300" : ""}
            />
          </button>
        </header>

        <main className="relative space-y-4 px-4 pb-6 pt-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#FB7500]">
                Your dining experience
              </p>
              <h2 className="mt-1 text-[22px] font-black leading-tight tracking-tight text-[#071A42]">
                Sit back. We’re on it.
              </h2>
              <p className="mt-1 text-[11px] text-slate-500">
                Follow your order from kitchen to table.
              </p>
            </div>
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[20px] bg-gradient-to-br from-[#FFF0DF] to-[#FFE1C2] text-[#FB7500] shadow-sm">
              <Coffee size={27} strokeWidth={1.8} />
            </div>
          </div>

          {loading && (
            <div className="rounded-[24px] border border-slate-100 bg-white p-6 text-center shadow-[0_8px_30px_rgba(7,26,66,0.05)]">
              <div className="mx-auto h-9 w-9 animate-spin rounded-full border-[3px] border-[#071A42] border-t-transparent" />
              <p className="mt-3 text-xs font-bold text-slate-500">
                Loading your order...
              </p>
            </div>
          )}

          {error && (
            <div className="rounded-[22px] border border-rose-200 bg-rose-50 p-4 text-rose-800 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-rose-600">
                  <AlertCircle size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold">{error}</p>
                  <button
                    type="button"
                    onClick={() => fetchOrderTracking({ manual: true })}
                    className="mt-3 rounded-full bg-rose-700 px-4 py-2 text-[11px] font-extrabold text-white transition hover:bg-rose-800"
                  >
                    Try again
                  </button>
                </div>
              </div>
            </div>
          )}

          {orderId && (
            <>
              {/* Order identity */}
              <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#071A42] via-[#0A2458] to-[#12366E] p-5 text-white shadow-[0_16px_34px_rgba(7,26,66,0.20)]">
                <div className="pointer-events-none absolute -right-8 -top-12 h-40 w-40 rounded-full border-[22px] border-white/[0.05]" />
                <div className="pointer-events-none absolute -bottom-16 right-16 h-36 w-36 rounded-full bg-[#FB7500]/15 blur-2xl" />
                <div className="relative">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[9px] font-extrabold uppercase tracking-[0.2em] text-blue-200">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#FB7500]" />
                        Order number
                      </div>
                      <h3 className="mt-2 break-all text-[19px] font-black tracking-wide">
                        #{order.orderNumber || order.orderCode || orderId}
                      </h3>
                    </div>
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10">
                      <ReceiptText size={20} />
                    </div>
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/15 pt-4">
                    <div className="min-w-0">
                      <p className="text-[9px] font-bold uppercase tracking-wider text-blue-200">
                        Cafe
                      </p>
                      <p className="mt-1 truncate text-xs font-extrabold">
                        {cafeName}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[9px] font-bold uppercase tracking-wider text-blue-200">
                        Your table
                      </p>
                      <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-extrabold">
                        <MapPin size={12} className="text-orange-300" />
                        Table {tableNumber}
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Live status */}
              <section className="overflow-hidden rounded-[24px] border border-white bg-white p-4 shadow-[0_8px_28px_rgba(7,26,66,0.06)]">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[9px] font-extrabold uppercase tracking-[0.18em] text-slate-400">
                    Live order status
                  </p>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] font-extrabold ${
                      isCancelled
                        ? "border-rose-200 bg-rose-50 text-rose-700"
                        : isCompleted
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-orange-200 bg-orange-50 text-[#D65F00]"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isCancelled
                          ? "bg-rose-500"
                          : isCompleted
                            ? "bg-emerald-500"
                            : "animate-pulse bg-[#FB7500]"
                      }`}
                    />
                    {currentStatus}
                  </span>
                </div>
                <div className="mt-4 flex items-center gap-3">
                  <div
                    className={`flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-[20px] ${
                      isCancelled
                        ? "bg-rose-50 text-rose-600"
                        : isCompleted
                          ? "bg-emerald-50 text-emerald-600"
                          : "bg-gradient-to-br from-[#FFF2E4] to-[#FFE4C9] text-[#FB7500]"
                    }`}
                  >
                    {isCancelled ? (
                      <XCircle size={27} />
                    ) : (
                      <CurrentIcon size={27} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[16px] font-black tracking-tight text-[#071A42]">
                      {isCancelled ? "Order cancelled" : currentStatus}
                    </h3>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                      {isCancelled
                        ? "This order was cancelled. Please contact the cafe team if you need assistance."
                        : currentStatusDetails.description}
                    </p>
                  </div>
                </div>
                {!isTerminal && (
                  <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[#F4F7FC] px-3 py-2.5">
                    <Sparkles size={14} className="shrink-0 text-[#FB7500]" />
                    <p className="text-[10px] font-semibold text-slate-600">
                      We’ll automatically check for updates every 10 seconds.
                    </p>
                  </div>
                )}
                {isCompleted && (
                  <div className="mt-4 flex items-center gap-2 rounded-2xl bg-emerald-50 px-3 py-2.5 text-emerald-700">
                    <CircleCheck size={15} />
                    <p className="text-[10px] font-bold">
                      Your order is complete. Enjoy your meal!
                    </p>
                  </div>
                )}
              </section>

              {/* Progress timeline */}
              <section className="rounded-[24px] border border-white bg-white p-4 shadow-[0_8px_28px_rgba(7,26,66,0.06)]">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <p className="text-[9px] font-extrabold uppercase tracking-[0.18em] text-[#FB7500]">
                      The journey
                    </p>
                    <h3 className="mt-1 text-[14px] font-black text-[#071A42]">
                      Order progress
                    </h3>
                  </div>
                  <div className="rounded-xl bg-[#F3F6FB] px-3 py-2 text-right">
                    <p className="text-[8px] font-bold uppercase tracking-wider text-slate-400">
                      Progress
                    </p>
                    <p className="text-xs font-black text-[#071A42]">
                      {isCancelled
                        ? "Stopped"
                        : `${Math.round(((currentStep + (isCompleted ? 0 : 0)) / (TRACKING_STEPS.length - 1)) * 100)}%`}
                    </p>
                  </div>
                </div>

                <div className="space-y-0">
                  {TRACKING_STEPS.map((step, index) => {
                    const StepIcon = step.icon;
                    const completed = index <= currentStep && !isCancelled;
                    const active = index === currentStep && !isCancelled;
                    const isLast = index === TRACKING_STEPS.length - 1;

                    return (
                      <div key={step.title} className="relative flex gap-3.5">
                        {!isLast && (
                          <div
                            className={`absolute left-[17px] top-9 h-[calc(100%-4px)] w-[2px] ${
                              index < currentStep && !isCancelled
                                ? "bg-emerald-400"
                                : "bg-slate-100"
                            }`}
                          />
                        )}
                        <div
                          className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-[14px] transition ${
                            active
                              ? "bg-[#FB7500] text-white shadow-lg shadow-orange-200"
                              : completed
                                ? "border border-emerald-200 bg-emerald-50 text-emerald-600"
                                : "border border-slate-100 bg-slate-50 text-slate-300"
                          }`}
                        >
                          {index < currentStep && !isCancelled ? (
                            <CheckCircle2 size={17} />
                          ) : (
                            <StepIcon size={17} />
                          )}
                        </div>
                        <div className="min-h-[68px] flex-1 pb-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p
                              className={`text-xs font-extrabold ${
                                completed ? "text-[#071A42]" : "text-slate-400"
                              }`}
                            >
                              {step.title}
                            </p>
                            {active && (
                              <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[8px] font-black uppercase tracking-wider text-[#E66B00]">
                                You are here
                              </span>
                            )}
                            {index < currentStep && !isCancelled && (
                              <span className="text-[9px] font-bold text-emerald-600">
                                Done
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                            {step.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {isCancelled && (
                  <div className="mt-1 flex items-start gap-2 rounded-2xl border border-rose-100 bg-rose-50 p-3 text-rose-700">
                    <AlertCircle size={15} className="mt-0.5 shrink-0" />
                    <p className="text-[10px] font-bold">
                      This order was cancelled and will not move through the remaining steps.
                    </p>
                  </div>
                )}
              </section>

              {/* Items and bill */}
              <section className="rounded-[24px] border border-white bg-white p-4 shadow-[0_8px_28px_rgba(7,26,66,0.06)]">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <p className="text-[9px] font-extrabold uppercase tracking-[0.18em] text-[#FB7500]">
                      Your selection
                    </p>
                    <h3 className="mt-1 text-[14px] font-black text-[#071A42]">
                      Ordered items
                    </h3>
                  </div>
                  <span className="rounded-xl bg-[#F3F6FB] px-2.5 py-1.5 text-[9px] font-extrabold text-slate-500">
                    {orderedItems.length} {orderedItems.length === 1 ? "item" : "items"}
                  </span>
                </div>

                {orderedItems.length === 0 ? (
                  <p className="rounded-xl bg-slate-50 p-3 text-[11px] text-slate-500">
                    Order item details are unavailable.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {orderedItems.map((item, index) => (
                      <div
                        key={item._id || item.productId || index}
                        className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-1"
                      >
                        <div className="flex min-w-0 flex-1 gap-2.5">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF3E7] text-[#FB7500]">
                            <Utensils size={16} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-extrabold text-[#071A42]">
                              {item.productName || item.name || "Item"}
                            </p>
                            <p className="mt-1 text-[10px] text-slate-500">
                              {item.selectedSize || item.size || "Regular"}{" "}
                              <span className="px-1 text-slate-300">•</span>
                              Qty {item.quantity || 1}
                            </p>
                          </div>
                        </div>
                        <p className="shrink-0 pt-0.5 text-xs font-black tabular-nums text-[#071A42]">
                          {formatAmount(getItemTotal(item))}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-3 flex items-center justify-between rounded-2xl bg-gradient-to-r from-[#071A42] to-[#12366E] px-4 py-3.5 text-white">
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-blue-200">
                      Order total
                    </p>
                    <p className="mt-0.5 text-[10px] text-blue-100">
                      Pay at the counter
                    </p>
                  </div>
                  <p className="text-[21px] font-black tracking-tight tabular-nums">
                    {formatAmount(finalTotal)}
                  </p>
                </div>
              </section>

              {/* Payment */}
              <section className="rounded-[24px] border border-white bg-white p-4 shadow-[0_8px_28px_rgba(7,26,66,0.06)]">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFF1E3] text-[#FB7500]">
                      <Banknote size={20} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-[#071A42]">
                        {order.paymentMethod || "Pay at Counter"}
                      </p>
                      <p className="mt-1 text-[10px] text-slate-500">
                        Payment status
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-amber-50 px-3 py-1.5 text-[9px] font-extrabold text-amber-700">
                    {order.paymentStatus || "Pending"}
                  </span>
                </div>
                <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-orange-100 bg-[#FFF8F0] p-3">
                  <Clock3 size={15} className="mt-0.5 shrink-0 text-[#FB7500]" />
                  <p className="text-[10px] leading-relaxed text-amber-900">
                    Pay at the counter when you’re done. Your order status is checked automatically every 10 seconds.
                  </p>
                </div>
              </section>
            </>
          )}

          {!loading && !orderId && !error && (
            <div className="rounded-[24px] border border-white bg-white px-5 py-8 text-center shadow-sm">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
                <AlertCircle size={26} />
              </div>
              <h2 className="mt-3 text-sm font-black text-[#071A42]">
                Order information unavailable
              </h2>
              <p className="mt-1 text-[11px] text-slate-500">
                Please return to your order confirmation page.
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={handleBackToHome}
            className="flex h-[50px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#FB7500] to-[#FF963B] text-xs font-black text-white shadow-[0_10px_22px_rgba(251,117,0,0.24)] transition hover:brightness-105 active:scale-[0.99]"
          >
            <Home size={16} />
            Back to menu
          </button>

          <p className="pb-1 text-center text-[9px] font-medium tracking-wide text-slate-400">
            Made for good food and better moments · SeatSip
          </p>
        </main>
      </div>
    </div>
  );
}
