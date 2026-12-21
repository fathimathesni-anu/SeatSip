import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  Clock3,
  X,
  AlertCircle,
  ClipboardList,
  ShoppingBag,
  CreditCard,
  MapPin,
  Utensils,
  ReceiptText,
  Sparkles,
  Home,
  Coffee,
} from "lucide-react";

const GUEST_SESSION_KEY = "platerGuestSession";
const ACTIVE_ORDER_KEY = "platerActiveOrder";

const getSavedSession = () => {
  try {
    return JSON.parse(sessionStorage.getItem(GUEST_SESSION_KEY) || "null");
  } catch {
    return null;
  }
};

const getSavedActiveOrder = () => {
  try {
    return JSON.parse(sessionStorage.getItem(ACTIVE_ORDER_KEY) || "null");
  } catch {
    return null;
  }
};

function extractOrderObject(payload) {
  if (!payload || typeof payload !== "object") return null;
  if (payload.order && typeof payload.order === "object") return payload.order;
  if (payload.data && typeof payload.data === "object") {
    return payload.data.order || payload.data;
  }
  return payload;
}

function getOrderIdentifier(order) {
  if (!order || typeof order !== "object") return "";
  return (
    order.orderId ||
    order._id ||
    order.id ||
    order.orderNumber ||
    order.orderCode ||
    ""
  );
}

function getItemName(item) {
  return (
    item.productName ||
    item.name ||
    item.product?.name ||
    item.product?.productName ||
    "Food item"
  );
}

function getItemPrice(item) {
  const price = Number(
    item.unitPrice ?? item.price ?? item.product?.price ?? 0
  );
  return Number.isFinite(price) ? price : 0;
}

function getItemQuantity(item) {
  const quantity = Number(item.quantity || 1);
  return Number.isFinite(quantity) && quantity > 0 ? quantity : 1;
}

function formatAmount(value) {
  return Math.round(Number(value) || 0).toLocaleString("en-IN");
}

export default function OrderConfirmation() {
  const navigate = useNavigate();
  const location = useLocation();

  const savedSession = getSavedSession();
  const savedActiveOrder = getSavedActiveOrder();
  const state = location.state || {};

  // Cart creates the order before navigating here. Do not submit again.
  const stateCandidate = extractOrderObject(state.order || state);
  const initialOrder = getOrderIdentifier(stateCandidate)
    ? stateCandidate
    : savedActiveOrder && getOrderIdentifier(savedActiveOrder)
      ? savedActiveOrder
      : null;

  const [orderData, setOrderData] = useState(initialOrder);
  const [error, setError] = useState(
    initialOrder
      ? ""
      : "Order information could not be found. Please check your order history or return to the menu."
  );

  const cafeId =
    orderData?.cafeId || state.cafeId || savedSession?.cafeId || "";
  const cafeName =
    orderData?.cafeName ||
    state.cafeName ||
    savedSession?.cafeName ||
    "The Green Leaf Cafe";
  const tableId =
    orderData?.tableId || state.tableId || savedSession?.tableId || "";
  const tableNumber =
    orderData?.tableNumber ||
    state.tableNumber ||
    savedSession?.tableNumber ||
    "05";
  const guestSessionId =
    orderData?.guestSessionId ||
    state.guestSessionId ||
    savedSession?.guestSessionId ||
    "";
  const guestSessionToken =
    state.guestSessionToken || savedSession?.guestSessionToken || "";

  const customerName =
    orderData?.guestDetails?.name ||
    orderData?.customerName ||
    state.customerName ||
    "";
  const phone =
    orderData?.guestDetails?.phone ||
    orderData?.phone ||
    state.phone ||
    "";

  const orderedItems = useMemo(() => {
    if (Array.isArray(orderData?.items) && orderData.items.length > 0) {
      return orderData.items;
    }
    if (Array.isArray(state.cartItems) && state.cartItems.length > 0) {
      return state.cartItems;
    }
    if (Array.isArray(state.items) && state.items.length > 0) {
      return state.items;
    }
    return [];
  }, [orderData, state]);

  const calculatedSubtotal = orderedItems.reduce((sum, item) => {
    if (item.subtotal !== undefined) return sum + Number(item.subtotal || 0);
    if (item.totalPrice !== undefined) return sum + Number(item.totalPrice || 0);
    return sum + getItemPrice(item) * getItemQuantity(item);
  }, 0);

  const finalTotal = Number(
    orderData?.totalAmount ??
      orderData?.total ??
      state.totalAmount ??
      state.total ??
      calculatedSubtotal
  );
  const safeTotal = Number.isFinite(finalTotal) ? finalTotal : 0;
  const resolvedOrderId = getOrderIdentifier(orderData);
  const displayOrderNumber =
    orderData?.orderNumber ||
    orderData?.orderCode ||
    resolvedOrderId ||
    "Unavailable";

  const orderStatus =
    orderData?.orderStatus || orderData?.status || "Order Received";
  const paymentMethod = orderData?.paymentMethod || "Pay at Counter";
  const paymentStatus = orderData?.paymentStatus || "Pending";

  useEffect(() => {
    if (!orderData || !getOrderIdentifier(orderData)) return;

    const activeOrder = {
      ...orderData,
      orderId: orderData.orderId || orderData._id || orderData.id || "",
      orderNumber: orderData.orderNumber || orderData.orderCode || "",
      cafeId: orderData.cafeId || cafeId,
      cafeName: orderData.cafeName || cafeName,
      tableId: orderData.tableId || tableId,
      tableNumber: orderData.tableNumber || tableNumber,
      guest: true,
      guestSessionId,
      guestSessionToken,
      total: safeTotal,
      totalAmount: safeTotal,
    };

    try {
      sessionStorage.setItem(ACTIVE_ORDER_KEY, JSON.stringify(activeOrder));
    } catch (storageError) {
      console.error("Unable to save active order:", storageError);
    }
  }, [
    orderData,
    cafeId,
    cafeName,
    tableId,
    tableNumber,
    guestSessionId,
    guestSessionToken,
    safeTotal,
  ]);

  const sharedNavState = {
    ...orderData,
    orderId: resolvedOrderId,
    orderNumber: displayOrderNumber,
    cafeId,
    cafeName,
    tableId,
    tableNumber,
    guest: true,
    guestSessionId,
    guestSessionToken,
    customerName,
    phone,
    items: orderedItems,
    cartItems: orderedItems,
    total: safeTotal,
    totalAmount: safeTotal,
    paymentMethod,
    paymentStatus,
    orderStatus,
  };

  const handleBackToMenu = () => {
    navigate(
      `/customer/home?table=${encodeURIComponent(tableNumber)}&guest=true`,
      {
        replace: true,
        state: {
          cafeId,
          cafeName,
          tableId,
          tableNumber,
          guest: true,
          guestSessionId,
          guestSessionToken,
        },
      }
    );
  };

  const handleTrackOrder = () => {
    if (!resolvedOrderId) {
      setError("The order ID is missing. We cannot open order tracking.");
      return;
    }
    navigate("/customer/order-tracking", { state: sharedNavState });
  };

  if (!orderData || !resolvedOrderId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F2F5FA] p-4">
        <section className="w-full max-w-[430px] rounded-[28px] border border-white bg-white p-6 text-center shadow-[0_20px_60px_rgba(7,26,66,0.12)]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] bg-rose-50 text-rose-600">
            <AlertCircle size={29} />
          </div>
          <p className="mt-5 text-[10px] font-black uppercase tracking-[0.2em] text-[#FB7500]">
            SeatSip order
          </p>
          <h1 className="mt-2 text-xl font-black tracking-tight text-[#071A42]">
            Order information unavailable
          </h1>
          <p className="mt-2 text-xs leading-5 text-slate-500">{error}</p>
          <button
            type="button"
            onClick={handleBackToMenu}
            className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#FB7500] to-[#FF963B] text-sm font-extrabold text-white shadow-lg shadow-orange-200 transition active:scale-[0.99]"
          >
            <Home size={16} />
            Back to menu
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#071A42] sm:flex sm:items-center sm:justify-center sm:p-4">
      <div className="relative mx-auto flex min-h-screen w-full max-w-[430px] flex-col justify-end overflow-hidden bg-[#F3F6FB] shadow-[0_0_70px_rgba(7,26,66,0.22)] sm:min-h-0 sm:rounded-[30px]">
        <div className="pointer-events-none absolute -right-24 top-10 h-64 w-64 rounded-full bg-orange-100/80 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 bottom-24 h-56 w-56 rounded-full bg-blue-100/80 blur-3xl" />

        <section
          role="dialog"
          aria-modal="true"
          aria-label="Order confirmation"
          className="relative z-10 max-h-[96vh] w-full overflow-y-auto rounded-t-[30px] bg-[#F8FAFD] px-4 pb-6 pt-4 shadow-2xl sm:rounded-[30px]"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#071A42] text-white">
                <Coffee size={16} />
              </div>
              <div>
                <p className="text-[9px] font-black uppercase tracking-[0.2em] text-[#FB7500]">
                  SeatSip
                </p>
                <p className="text-[10px] font-bold text-slate-500">
                  Order confirmation
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleBackToMenu}
              aria-label="Close and return to menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100 hover:text-[#071A42]"
            >
              <X size={17} />
            </button>
          </div>

          {/* Success hero */}
          <div className="relative mt-5 overflow-hidden rounded-[26px] bg-gradient-to-br from-[#071A42] via-[#0A2458] to-[#12366E] px-5 pb-5 pt-6 text-center text-white shadow-[0_16px_34px_rgba(7,26,66,0.20)]">
            <div className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full border-[22px] border-white/[0.05]" />
            <div className="pointer-events-none absolute -bottom-20 left-4 h-36 w-36 rounded-full bg-[#FB7500]/20 blur-2xl" />
            <div className="relative mx-auto flex h-[68px] w-[68px] items-center justify-center rounded-[24px] border border-emerald-200/30 bg-emerald-400/15 text-emerald-300 shadow-inner">
              <CheckCircle2 size={39} strokeWidth={2.1} />
            </div>
            <p className="relative mt-4 text-[9px] font-black uppercase tracking-[0.22em] text-orange-300">
              Successfully placed
            </p>
            <h1 className="relative mt-1.5 text-[21px] font-black tracking-tight">
              Your order is confirmed!
            </h1>
            <p className="relative mt-1.5 text-[11px] leading-relaxed text-blue-100">
              Thank you for ordering from {cafeName}.
            </p>

            <div className="relative mt-5 rounded-2xl border border-white/15 bg-white/[0.08] p-4 backdrop-blur-sm">
              <p className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-blue-200">
                Your order number
              </p>
              <p className="mt-1.5 break-all text-[19px] font-black tracking-wide">
                #{displayOrderNumber}
              </p>
              <div className="mt-3 flex items-center justify-center gap-2 text-[10px] font-bold text-blue-100">
                <MapPin size={13} className="text-orange-300" />
                {cafeName} <span className="text-white/30">•</span> Table {tableNumber}
              </div>
            </div>
          </div>

          {/* Cafe/customer details */}
          <div className="mt-4 rounded-[22px] border border-white bg-white p-4 shadow-[0_8px_25px_rgba(7,26,66,0.05)]">
            <div className="mb-3 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFF1E3] text-[#FB7500]">
                <ShoppingBag size={15} />
              </div>
              <h2 className="text-xs font-black text-[#071A42]">
                Dining details
              </h2>
            </div>
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-3 text-[11px]">
                <span className="text-slate-500">Cafe</span>
                <span className="max-w-[65%] text-right font-extrabold text-[#071A42]">
                  {cafeName}
                </span>
              </div>
              {customerName && (
                <div className="flex items-center justify-between gap-3 text-[11px]">
                  <span className="text-slate-500">Customer</span>
                  <span className="font-bold text-[#071A42]">{customerName}</span>
                </div>
              )}
              {phone && (
                <div className="flex items-center justify-between gap-3 text-[11px]">
                  <span className="text-slate-500">Mobile</span>
                  <span className="font-bold text-[#071A42]">{phone}</span>
                </div>
              )}
              <div className="flex items-center justify-between gap-3 text-[11px]">
                <span className="text-slate-500">Table</span>
                <span className="font-extrabold text-[#071A42]">Table {tableNumber}</span>
              </div>
            </div>
          </div>

          {/* Order summary */}
          <div className="mt-4 rounded-[22px] border border-white bg-white p-4 shadow-[0_8px_25px_rgba(7,26,66,0.05)]">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-[9px] font-black uppercase tracking-[0.18em] text-[#FB7500]">
                  Freshly selected
                </p>
                <h2 className="mt-1 text-[13px] font-black text-[#071A42]">
                  Order summary
                </h2>
              </div>
              <span className="rounded-xl bg-[#F1F5FA] px-2.5 py-1.5 text-[9px] font-extrabold text-slate-500">
                {orderedItems.length} {orderedItems.length === 1 ? "item" : "items"}
              </span>
            </div>

            {orderedItems.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {orderedItems.map((item, index) => {
                  const quantity = getItemQuantity(item);
                  const price = getItemPrice(item);
                  const itemTotal =
                    item.subtotal !== undefined
                      ? Number(item.subtotal || 0)
                      : item.totalPrice !== undefined
                        ? Number(item.totalPrice || 0)
                        : price * quantity;

                  return (
                    <div
                      key={item._id || item.productId || index}
                      className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF2E5] text-[#FB7500]">
                          <Utensils size={16} />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[11px] font-extrabold text-[#071A42]">
                            {getItemName(item)}
                          </p>
                          <p className="mt-1 text-[9px] text-slate-500">
                            Qty {quantity}
                            {item.selectedSize ? ` · ${item.selectedSize}` : ""}
                          </p>
                        </div>
                      </div>
                      <p className="shrink-0 text-xs font-black tabular-nums text-[#071A42]">
                        {formatAmount(itemTotal)}
                      </p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-xl bg-slate-50 p-3 text-[10px] text-slate-500">
                Item details are unavailable.
              </p>
            )}

            <div className="mt-3 flex items-center justify-between rounded-2xl bg-gradient-to-r from-[#071A42] to-[#12366E] px-4 py-3.5 text-white">
              <div>
                <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-blue-200">
                  Order total
                </p>
                <p className="mt-0.5 text-[9px] text-blue-100">
                  Amount to be paid
                </p>
              </div>
              <p className="text-[21px] font-black tabular-nums">
                {formatAmount(safeTotal)}
              </p>
            </div>
          </div>

          {/* Payment and status */}
          <div className="mt-4 rounded-[22px] border border-white bg-white p-4 shadow-[0_8px_25px_rgba(7,26,66,0.05)]">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF1E3] text-[#FB7500]">
                <CreditCard size={17} />
              </div>
              <div>
                <h2 className="text-xs font-black text-[#071A42]">
                  Payment information
                </h2>
                <p className="text-[9px] text-slate-500">
                  {paymentMethod}
                </p>
              </div>
              <span className="ml-auto rounded-full bg-amber-50 px-3 py-1.5 text-[9px] font-extrabold text-amber-700">
                {paymentStatus}
              </span>
            </div>
            <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-orange-100 bg-[#FFF8F0] p-3">
              <Clock3 size={15} className="mt-0.5 shrink-0 text-[#FB7500]" />
              <p className="text-[10px] leading-relaxed text-amber-900">
                Pay at the counter when you’re done. You can follow the preparation progress using order tracking.
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-3 rounded-[20px] border border-emerald-100 bg-emerald-50 p-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm">
              <Clock3 size={19} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-black text-emerald-900">
                {orderStatus}
              </p>
              <p className="mt-0.5 text-[10px] leading-relaxed text-emerald-700">
                Your order has been received by the cafe.
              </p>
            </div>
            <Sparkles size={16} className="ml-auto shrink-0 text-emerald-600" />
          </div>

          {error && (
            <p className="mt-3 rounded-xl bg-rose-50 p-3 text-[10px] font-semibold text-rose-700">
              {error}
            </p>
          )}

          {/* Actions */}
          <button
            type="button"
            onClick={handleTrackOrder}
            className="mt-5 flex h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#FB7500] to-[#FF963B] text-sm font-black text-white shadow-[0_10px_22px_rgba(251,117,0,0.25)] transition hover:brightness-105 active:scale-[0.99]"
          >
            <ClipboardList size={17} />
            Track my order
          </button>
          <button
            type="button"
            onClick={handleBackToMenu}
            className="mt-2.5 flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white text-xs font-extrabold text-[#071A42] transition hover:bg-slate-50"
          >
            <Home size={15} />
            Back to menu
          </button>

          <p className="mt-4 text-center text-[9px] font-medium tracking-wide text-slate-400">
            Made for good food and better moments · SeatSip
          </p>
        </section>
      </div>
    </div>
  );
}
