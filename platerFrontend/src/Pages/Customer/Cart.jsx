
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Minus,
  Plus,
  ShoppingBag,
  ChevronRight,
  X,
  ArrowRight,
  Trash2,
  ShieldCheck,
  Gift,
  AlertCircle,
  LoaderCircle,
  UserRound,
  Smartphone,
  CheckCircle2,
} from "lucide-react";

import api from "../../services/api";

const CART_STORAGE_KEY = "platerCartItems";
const GUEST_SESSION_KEY = "platerGuestSession";
const CUSTOMER_TOKEN_KEY = "platerCustomerToken";

// ========================================
// STORAGE HELPERS
// ========================================

const getSavedCart = () => {
  try {
    const saved = JSON.parse(
      sessionStorage.getItem(CART_STORAGE_KEY) || "[]"
    );

    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

const saveCart = (items) => {
  try {
    sessionStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify(items)
    );
    return true;
  } catch (error) {
    console.error("Cart storage error:", error);
    return false;
  }
};

const getSavedSession = () => {
  try {
    return JSON.parse(
      sessionStorage.getItem(GUEST_SESSION_KEY) || "null"
    );
  } catch {
    return null;
  }
};

const getCustomerToken = () => {
  return (
    localStorage.getItem(CUSTOMER_TOKEN_KEY) ||
    sessionStorage.getItem(CUSTOMER_TOKEN_KEY) ||
    ""
  );
};

// ========================================
// FLOATING CART BAR
// ========================================

export function FloatingCartBar({
  cartItems = [],
  onViewCart = () => {},
}) {
  const itemCount = cartItems.reduce(
    (sum, item) =>
      sum + Math.max(0, Number(item.quantity || 0)),
    0
  );

  const subtotal = cartItems.reduce(
    (sum, item) =>
      sum +
      Number(item.unitPrice ?? item.price ?? 0) *
        Number(item.quantity || 0),
    0
  );

  if (itemCount === 0) return null;

  return (
    <div className="fixed bottom-16 left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2 px-3.5">
      <div className="flex items-center justify-between gap-3 rounded-[1.6rem] border border-white/10 bg-gradient-to-r from-[#03114C] via-[#071A42] to-[#10265A] px-4 py-3.5 text-white shadow-[0_18px_45px_rgba(3,17,76,0.28)] backdrop-blur-xl">
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15">
            <ShoppingBag size={19} />

            <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FB7500] px-1 text-[10px] font-extrabold text-white">
              {itemCount}
            </span>
          </div>

          <div>
            <p className="text-sm font-extrabold">
              {Math.round(subtotal)}
            </p>

            <p className="text-[10px] text-white/70">
              {itemCount} {itemCount === 1 ? "item" : "items"} added
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onViewCart}
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FB7500] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-orange-600 active:scale-[0.98]"
        >
          View cart
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}

// ========================================
// MAIN CART COMPONENT
// ========================================

export default function Cart({
  isOpen = false,
  onClose = () => {},
  cartItems = [],
  setCartItems = () => {},
  navigationState = {},
}) {
  const navigate = useNavigate();

  const savedSession = getSavedSession();

  // ========================================
  // CART STATE
  // ========================================

  const [internalCartItems, setInternalCartItems] = useState(
    () => {
      if (Array.isArray(cartItems) && cartItems.length > 0) {
        return cartItems;
      }

      return getSavedCart();
    }
  );

  const [kitchenNote, setKitchenNote] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");

  const [showClearConfirmation, setShowClearConfirmation] =
    useState(false);

  const [storageError, setStorageError] = useState("");
  const [orderError, setOrderError] = useState("");
  const [loading, setLoading] = useState(false);

  // ========================================
  // CURRENT CART
  // ========================================

  const currentCart =
    Array.isArray(cartItems) && cartItems.length > 0
      ? cartItems
      : internalCartItems;

  useEffect(() => {
    if (Array.isArray(cartItems) && cartItems.length > 0) {
      setInternalCartItems(cartItems);
      saveCart(cartItems);
    }
  }, [cartItems]);

  // ========================================
  // CAFE AND GUEST SESSION
  // ========================================

  const {
    tableNumber = savedSession?.tableNumber || "05",
    cafeName =
      savedSession?.cafeName || "The Green Leaf Cafe",
    cafeId = savedSession?.cafeId || "",
    tableId = savedSession?.tableId || "",
    guest = Boolean(savedSession?.guestSessionToken),
    guestSessionId = savedSession?.guestSessionId || "",
    guestSessionToken = savedSession?.guestSessionToken || "",
  } = navigationState;

  const actualGuestToken =
    guestSessionToken ||
    savedSession?.guestSessionToken ||
    "";

  const actualGuestSessionId =
    guestSessionId ||
    savedSession?.guestSessionId ||
    "";

  // ========================================
  // CUSTOMER / GUEST DETECTION
  // ========================================

  const customerToken = getCustomerToken();

  const isRegisteredCustomer = Boolean(customerToken);

  // A registered customer takes priority over an old guest session.
  const isGuest =
    !isRegisteredCustomer &&
    (guest || Boolean(actualGuestToken));

  const sharedNavigationState = {
    ...navigationState,
    tableNumber,
    tableId,
    cafeName,
    cafeId,
    guest: isGuest,
    guestSessionId: actualGuestSessionId,
    guestSessionToken: actualGuestToken,
  };

  // ========================================
  // CART UPDATE HELPER
  // ========================================

  const commitCart = (updatedCart) => {
    setInternalCartItems(updatedCart);
    setCartItems(updatedCart);

    const saved = saveCart(updatedCart);

    if (!saved) {
      setStorageError(
        "Your cart could not be saved. Please keep this page open."
      );
    } else {
      setStorageError("");
    }
  };

  // ========================================
  // MODAL SCROLL AND ESCAPE HANDLING
  // ========================================

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleEscape = (event) => {
      if (event.key === "Escape" && !loading) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose, loading]);

  // ========================================
  // CART CALCULATIONS
  // ========================================

  const getItemId = (item) =>
    item.cartItemId ||
    item.productId ||
    item._id ||
    item.id;

  const getUnitPrice = (item) => {
    const price = Number(
      item.unitPrice ?? item.price ?? 0
    );

    return Number.isFinite(price) && price >= 0
      ? price
      : 0;
  };

  const itemCount = currentCart.reduce(
    (sum, item) =>
      sum + Math.max(0, Number(item.quantity || 0)),
    0
  );

  const subtotal = currentCart.reduce(
    (sum, item) =>
      sum +
      getUnitPrice(item) *
        Math.max(0, Number(item.quantity || 0)),
    0
  );

  const total = subtotal;

  const hasInvalidItems = currentCart.some((item) => {
    const quantity = Number(item.quantity);
    const price = Number(item.unitPrice ?? item.price);

    return (
      !getItemId(item) ||
      !Number.isFinite(quantity) ||
      quantity < 1 ||
      quantity > 50 ||
      !Number.isFinite(price) ||
      price < 0
    );
  });

  const hasItems =
    currentCart.length > 0 && itemCount > 0;

  // ========================================
  // UPDATE QUANTITY
  // ========================================

  const updateQuantity = (id, change) => {
    if (loading) return;

    const updatedCart = currentCart
      .map((item) => {
        if (getItemId(item) !== id) return item;

        const currentQuantity = Number(item.quantity || 0);

        const quantity = Math.min(
          50,
          Math.max(0, currentQuantity + change)
        );

        return {
          ...item,
          quantity,
          totalPrice: getUnitPrice(item) * quantity,
        };
      })
      .filter((item) => Number(item.quantity) > 0);

    commitCart(updatedCart);
  };

  // ========================================
  // REMOVE ITEM
  // ========================================

  const removeItem = (id) => {
    if (loading) return;

    const updatedCart = currentCart.filter(
      (item) => getItemId(item) !== id
    );

    commitCart(updatedCart);
  };

  // ========================================
  // CLEAR CART
  // ========================================

  const clearCart = () => {
    if (loading) return;

    commitCart([]);
    setShowClearConfirmation(false);
  };

  // ========================================
  // JOIN PLATER REWARDS
  // ========================================

  const handleJoinAndEarn = () => {
    if (!hasItems || loading) return;

    onClose();

    navigate("/customer/access", {
      state: {
        ...sharedNavigationState,
        cartItems: currentCart,
        kitchenNote,
        subtotal,
        total,
        returnToCart: true,
      },
    });
  };

  // ========================================
  // PLACE ORDER
  // ========================================

  const handlePlaceOrder = async () => {
    if (loading) return;

    setOrderError("");

    if (!hasItems) {
      setOrderError("Your cart is empty.");
      return;
    }

    if (hasInvalidItems) {
      setOrderError(
        "Please check your cart. One or more items have invalid details."
      );
      return;
    }

    if (!cafeId || !tableId) {
      setOrderError(
        "Cafe or table information is missing. Please scan the table QR code again."
      );
      return;
    }

    if (!isRegisteredCustomer && !isGuest) {
      setOrderError(
        "Please log in or continue as a guest before placing your order."
      );
      return;
    }

    if (isGuest && !actualGuestToken) {
      setOrderError(
        "Your guest session has expired or is missing. Please scan the table QR code again."
      );
      return;
    }

    const cleanPhone = phone.trim();

    if (
      cleanPhone &&
      !/^[6-9]\d{9}$/.test(cleanPhone)
    ) {
      setOrderError(
        "Please enter a valid 10-digit Indian mobile number."
      );
      return;
    }

    // ========================================
    // PREPARE ORDER ITEMS
    // ========================================

    const orderItems = currentCart.map((item) => {
      const productId =
        item.productId || item._id || item.id;

      const combinedInstructions = [
        item.instructions || "",
        kitchenNote.trim(),
      ]
        .filter(Boolean)
        .join(" | ");

      return {
        productId,
        quantity: Number(item.quantity || 1),
        selectedSize:
          item.selectedSize || item.size || "Regular",
        instructions: combinedInstructions,
      };
    });

    if (orderItems.some((item) => !item.productId)) {
      setOrderError(
        "Some products are missing their product ID. Please remove them and add them again."
      );
      return;
    }

    // ========================================
    // CUSTOMER PAYLOAD
    // ========================================

    const customerPayload = {
      items: orderItems,
      cafeId,
      tableId,
    };

    // ========================================
    // GUEST PAYLOAD
    // ========================================

    const guestPayload = {
      items: orderItems,
      guestDetails: {
        name: customerName.trim(),
        phone: cleanPhone,
      },
    };

    try {
      setLoading(true);

      const saved = saveCart(currentCart);

      if (!saved) {
        throw new Error(
          "Unable to save your cart. Please try again."
        );
      }

      let response;

      // ========================================
      // REGISTERED CUSTOMER ORDER
      // ========================================

      if (isRegisteredCustomer) {
        response = await api.post(
          "/orders/customer",
          customerPayload
        );
      }

      // ========================================
      // GUEST ORDER
      // ========================================

      else {
        response = await api.post(
          "/orders/guest",
          guestPayload,
          {
            headers: {
              "x-guest-session-token": actualGuestToken,
            },
          }
        );
      }

      const result = response.data;

      if (!result?.success) {
        throw new Error(
          result?.message || "Unable to place your order."
        );
      }

      const savedOrder = result.order || result;

      const orderId =
        savedOrder.orderId ||
        savedOrder._id ||
        savedOrder.orderNumber;

      const orderNumber =
        savedOrder.orderNumber || "";

      // ========================================
      // CONFIRMATION PAGE STATE
      // ========================================

      const confirmationState = {
        ...sharedNavigationState,
        ...savedOrder,

        orderId,
        orderNumber,

        cafeId:
          savedOrder.cafeId?._id ||
          savedOrder.cafeId ||
          cafeId,

        cafeName:
          savedOrder.cafeName || cafeName,

        tableId:
          savedOrder.tableId?._id ||
          savedOrder.tableId ||
          tableId,

        tableNumber:
          savedOrder.tableNumber || tableNumber,

        guest: !isRegisteredCustomer,

        guestSessionId: isGuest
          ? actualGuestSessionId
          : "",

        guestSessionToken: isGuest
          ? actualGuestToken
          : "",

        customerName: customerName.trim(),
        phone: cleanPhone,

        cartItems: currentCart,
        kitchenNote,

        total:
          savedOrder.totalAmount ??
          savedOrder.total ??
          total,

        submitGuestOrder: false,
      };

      // ========================================
      // CLEAR CART AFTER SUCCESS
      // ========================================

      saveCart([]);
      setInternalCartItems([]);
      setCartItems([]);

      onClose();

      // ========================================
      // REDIRECT TO ORDER CONFIRMATION
      // ========================================

      navigate("/customer/order-confirmation", {
        replace: true,
        state: confirmationState,
      });

    } catch (error) {
      console.error(
        "Order submission error:",
        error.response?.data || error
      );

      setOrderError(
        error.response?.data?.message ||
          error.message ||
          "Something went wrong while placing your order. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // MODAL CLOSED
  // ========================================

  if (!isOpen) return null;

  // ========================================
  // CART UI
  // ========================================

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-4">

      {/* BACKDROP */}

      <button
        type="button"
        onClick={() => !loading && onClose()}
        disabled={loading}
        className="absolute inset-0 h-full w-full cursor-default bg-[#020817]/65 backdrop-blur-md"
        aria-label="Close order modal"
      />

      {/* CART MODAL */}

      <section
        role="dialog"
        aria-modal="true"
        aria-label="Your order"
        className="relative z-10 flex max-h-[94vh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-[2rem] border border-white/70 bg-[#F8FAFD] shadow-[0_28px_90px_rgba(3,17,76,0.30)] sm:rounded-[2rem] animate-[orderSheetUp_0.22s_ease-out]"
      >

        {/* HEADER */}

        <header className="relative flex shrink-0 items-start justify-between overflow-hidden bg-gradient-to-br from-[#03114C] via-[#071A42] to-[#17366D] px-5 pb-5 pt-5 text-white">
          <div className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full border-[22px] border-white/5" />
          <div className="pointer-events-none absolute -bottom-16 right-20 h-32 w-32 rounded-full bg-[#FB7500]/15 blur-2xl" />

          <div>
            <div className="relative mb-2 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.18em] text-orange-200">
              <ShoppingBag size={11} />
              SeatSip · Your dining cart
            </div>
            <h2 className="relative text-xl font-black tracking-tight text-white">
              Your order
            </h2>

            <p className="relative mt-1 text-xs font-medium text-white/70">
              Table {tableNumber} &bull; {cafeName}
            </p>

            {hasItems && (
              <p className="relative mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-2.5 py-1 text-[10px] font-bold text-emerald-200">
                <ShieldCheck size={12} />
                Your order is ready
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close cart"
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-50"
          >
            <X size={16} />
          </button>
        </header>

        {/* SCROLLABLE CONTENT */}

        <main className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-[#F7F9FC] px-4 pb-5 pt-4 sm:px-5">

          {!hasItems ? (
            <div className="flex flex-col items-center justify-center rounded-[1.75rem] border border-slate-200/80 bg-white px-4 py-12 text-center shadow-[0_12px_35px_rgba(3,17,76,0.06)]">

              <div className="flex h-20 w-20 items-center justify-center rounded-[1.7rem] bg-gradient-to-br from-[#FFECD8] to-orange-100 shadow-inner">
                <ShoppingBag
                  size={30}
                  className="text-[#FB7500]"
                />
              </div>

              <p className="mt-3 text-sm font-bold text-slate-800">
                Your cart is waiting!
              </p>

              <p className="mt-1 max-w-[230px] text-xs leading-5 text-slate-500">
                Explore our menu and add your favourite dishes.
              </p>

              <button
                type="button"
                onClick={onClose}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#FB7500] px-5 py-3 text-xs font-bold text-white transition hover:bg-orange-600"
              >
                Explore Menu
                <ArrowRight size={14} />
              </button>
            </div>
          ) : (
            <>

              {/* ITEM COUNT */}

              <div className="flex items-center justify-between gap-2">

                <div>
                  <p className="text-sm font-extrabold tracking-tight text-[#071A42]">
                    Your selected items
                  </p>

                  <p className="mt-0.5 text-[10px] text-slate-500">
                    Review your choices before placing your order.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-orange-100 bg-orange-50 px-3 py-1.5 text-[10px] font-extrabold text-[#FB7500]">
                    {itemCount} {itemCount === 1 ? "item" : "items"}
                  </span>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => setShowClearConfirmation(true)}
                    className="text-[10px] font-semibold text-red-500 hover:text-red-700 disabled:opacity-40"
                  >
                    Clear
                  </button>
                </div>
              </div>

              {/* CART ITEMS */}

              <div className="space-y-3">

                {currentCart.map((item, index) => {
                  const itemId = getItemId(item);
                  const unitPrice = getUnitPrice(item);
                  const quantity = Number(item.quantity || 0);

                  const image =
                    typeof item.image === "string"
                      ? item.image
                      : "";

                  const hasImage =
                    image.startsWith("http") ||
                    image.startsWith("/");

                  const selectedAddons = Array.isArray(
                    item.addons
                  )
                    ? item.addons
                    : [];

                  return (
                    <div
                      key={item.cartItemId || itemId || index}
                      className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-[0_5px_18px_rgba(3,17,76,0.045)] transition-shadow hover:shadow-[0_10px_28px_rgba(3,17,76,0.08)]"
                    >

                      <div className="flex items-center justify-between gap-3">

                        <div className="flex min-w-0 items-center gap-3">

                          <div className="flex h-[4.25rem] w-[4.25rem] shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#FFECD8] to-orange-100 text-2xl shadow-sm ring-1 ring-orange-100">
                            {hasImage ? (
                              <img
                                src={image}
                                alt={item.name || "Food item"}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              item.emoji || "🍽️"
                            )}
                          </div>

                          <div className="min-w-0">
                            <h3 className="text-sm font-extrabold leading-tight text-[#071A42]">
                              {item.name || "Food item"}
                            </h3>

                            {item.selectedSize && (
                              <p className="mt-0.5 text-[10px] text-slate-500">
                                Size: {item.selectedSize}
                              </p>
                            )}

                            {selectedAddons.length > 0 && (
                              <p className="mt-0.5 text-[10px] text-slate-500">
                                Add-ons:{" "}
                                {selectedAddons
                                  .map((addon) =>
                                    typeof addon === "string"
                                      ? addon
                                      : addon.name
                                  )
                                  .filter(Boolean)
                                  .join(", ")}
                              </p>
                            )}

                            <p className="mt-1 text-[10px] font-semibold text-[#FB7500]">
                              {Math.round(unitPrice)} each
                            </p>
                          </div>
                        </div>

                        {/* QUANTITY */}

                        <div className="flex shrink-0 items-center gap-2 rounded-full border border-orange-100 bg-orange-50 px-2.5 py-1.5 text-[#FB7500] shadow-sm">

                          <button
                            type="button"
                            disabled={loading}
                            onClick={() =>
                              updateQuantity(itemId, -1)
                            }
                            aria-label={`Decrease quantity of ${item.name}`}
                            className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#FB7500] shadow-sm transition hover:bg-orange-100 disabled:opacity-40"
                          >
                            <Minus size={12} />
                          </button>

                          <span className="min-w-3 text-center text-xs font-extrabold">
                            {quantity}
                          </span>

                          <button
                            type="button"
                            disabled={loading || quantity >= 50}
                            onClick={() =>
                              updateQuantity(itemId, 1)
                            }
                            aria-label={`Increase quantity of ${item.name}`}
                            className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#FB7500] shadow-sm transition hover:bg-orange-100 disabled:opacity-40"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                      </div>

                      {/* ITEM TOTAL */}

                      <div className="mt-3 flex items-center justify-between border-t border-dashed border-slate-100 pt-2.5 pl-[calc(4.25rem+0.75rem)]">

                        <p className="text-sm font-black tracking-tight text-[#071A42]">
                          {Math.round(unitPrice * quantity)}
                        </p>

                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => removeItem(itemId)}
                          className="inline-flex items-center gap-1 text-[10px] font-semibold text-red-500 hover:text-red-700 disabled:opacity-40"
                        >
                          <Trash2 size={12} />
                          Remove
                        </button>
                      </div>

                      {item.instructions && (
                        <p className="mt-2 ml-[68px] rounded-lg bg-slate-50 p-2 text-[10px] text-slate-500">
                          Note: {item.instructions}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* CUSTOMER DETAILS */}

              <div className="space-y-3 rounded-[1.5rem] border border-slate-200/80 bg-white p-4 shadow-[0_5px_18px_rgba(3,17,76,0.04)]">

                <div>
                  <p className="text-xs font-extrabold text-[#071A42]">
                    Your details
                  </p>

                  <p className="mt-1 text-[10px] text-slate-500">
                    Optional details to help the cafe identify your order.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="customer-name"
                    className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700"
                  >
                    <UserRound size={13} />
                    Your name (Optional)
                  </label>

                  <input
                    id="customer-name"
                    type="text"
                    maxLength={60}
                    value={customerName}
                    onChange={(event) =>
                      setCustomerName(event.target.value)
                    }
                    placeholder="Enter your name"
                    disabled={loading}
                    className="w-full rounded-xl border border-slate-200 bg-[#FBFCFE] px-3.5 py-3 text-xs text-[#071A42] outline-none transition placeholder:text-slate-400 focus:border-[#FB7500] focus:bg-white focus:ring-4 focus:ring-orange-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="customer-phone"
                    className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700"
                  >
                    <Smartphone size={13} />
                    Mobile number (Optional)
                  </label>

                  <input
                    id="customer-phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={phone}
                    onChange={(event) =>
                      setPhone(
                        event.target.value.replace(/\D/g, "").slice(0, 10)
                      )
                    }
                    placeholder="10-digit mobile number"
                    disabled={loading}
                    className="w-full rounded-xl border border-slate-200 bg-[#FBFCFE] px-3.5 py-3 text-xs text-[#071A42] outline-none transition placeholder:text-slate-400 focus:border-[#FB7500] focus:bg-white focus:ring-4 focus:ring-orange-100"
                  />
                </div>
              </div>

              {/* KITCHEN NOTE */}

              <div>
                <label
                  htmlFor="kitchen-note"
                  className="mb-2 block text-xs font-bold text-slate-700"
                >
                  Additional order instructions

                  <span className="ml-1 font-normal text-slate-400">
                    (Optional)
                  </span>
                </label>

                <textarea
                  id="kitchen-note"
                  rows={2}
                  maxLength={250}
                  value={kitchenNote}
                  disabled={loading}
                  onChange={(event) =>
                    setKitchenNote(event.target.value)
                  }
                  placeholder="Any additional preferences for your order?"
                  className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-xs text-slate-800 placeholder-slate-400 shadow-sm focus:border-[#FB7500] focus:outline-none focus:ring-4 focus:ring-orange-100 disabled:bg-slate-50"
                />

                <p className="mt-1 text-right text-[10px] text-slate-400">
                  {kitchenNote.length}/250
                </p>
              </div>

              {/* BILL SUMMARY */}

              <div className="space-y-3 rounded-[1.5rem] border border-[#DCE4F1] bg-gradient-to-br from-white to-[#F0F4FA] p-4 shadow-[0_8px_24px_rgba(3,17,76,0.055)]">

                <p className="text-xs font-extrabold text-[#071A42]">
                  Bill summary
                </p>

                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Subtotal</span>

                  <span className="font-semibold text-slate-700">
                    {Math.round(subtotal)}
                  </span>
                </div>

                <div className="flex items-center justify-between border-t border-dashed border-slate-300 pt-3 text-sm font-extrabold text-[#071A42]">
                  <span>Order total</span>

                  <span className="text-xl font-black tracking-tight text-[#FB7500]">
                    {Math.round(total)}
                  </span>
                </div>

                <p className="text-[10px] leading-4 text-slate-400">
                  Final amount will be calculated and confirmed by the server.
                </p>
              </div>

              {/* LOYALTY PROMOTION */}

              {!isRegisteredCustomer && (
                <div className="flex items-start gap-3 rounded-[1.4rem] border border-orange-100 bg-gradient-to-r from-orange-50 to-[#FFF8F0] p-4 shadow-sm">

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white">
                    <Gift
                      size={19}
                      className="text-[#FB7500]"
                    />
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#071A42]">
                      Make every order more rewarding!
                    </p>

                    <p className="mt-1 text-[10px] leading-4 text-slate-600">
                      Register for SeatSip Rewards to access your loyalty wallet and eligible points after account approval.
                    </p>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleJoinAndEarn}
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#FB7500] hover:text-orange-700 disabled:opacity-40"
                    >
                      Join SeatSip Rewards
                      <ArrowRight size={12} />
                    </button>
                  </div>
                </div>
              )}

              {/* CUSTOMER / GUEST MESSAGE */}

              {isGuest && (
                <div className="flex items-center gap-2 rounded-xl bg-green-50 p-3 text-green-700">
                  <ShieldCheck size={17} />

                  <p className="text-[10px] font-semibold">
                    No registration required. Place your order directly as a guest.
                  </p>
                </div>
              )}

              {isRegisteredCustomer && (
                <div className="flex items-center gap-2 rounded-xl bg-blue-50 p-3 text-blue-700">
                  <ShieldCheck size={17} />

                  <p className="text-[10px] font-semibold">
                    You are ordering with your registered SeatSip customer account.
                  </p>
                </div>
              )}

              {/* CLEAR CART CONFIRMATION */}

              {showClearConfirmation && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3">

                  <p className="text-xs font-bold text-red-700">
                    Clear all items?
                  </p>

                  <p className="mt-1 text-[10px] text-red-600">
                    This will remove every item from your cart.
                  </p>

                  <div className="mt-3 flex gap-2">

                    <button
                      type="button"
                      disabled={loading}
                      onClick={() =>
                        setShowClearConfirmation(false)
                      }
                      className="flex-1 rounded-lg border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700"
                    >
                      Keep items
                    </button>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={clearCart}
                      className="flex-1 rounded-lg bg-red-600 py-2 text-xs font-semibold text-white"
                    >
                      Clear cart
                    </button>
                  </div>
                </div>
              )}

              {/* STORAGE ERROR */}

              {storageError && (
                <div className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-red-600">
                  <AlertCircle size={16} className="shrink-0" />

                  <p className="text-[10px]">
                    {storageError}
                  </p>
                </div>
              )}

              {/* ORDER ERROR */}

              {orderError && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-red-600">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />

                  <p className="text-[11px] leading-5">
                    {orderError}
                  </p>
                </div>
              )}

            </>
          )}
        </main>

        {/* FOOTER */}

        {hasItems && (
          <footer className="shrink-0 border-t border-slate-200/80 bg-white px-5 pb-5 pt-4 shadow-[0_-10px_30px_rgba(3,17,76,0.045)]">

            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-[10px] text-slate-500">
                  Order total
                </p>

                <p className="text-2xl font-black tracking-tight text-[#071A42]">
                  {Math.round(total)}
                </p>
              </div>

              <div className="flex items-center gap-1 text-[10px] font-semibold text-green-600">
                <CheckCircle2 size={13} />
                Ready to order
              </div>
            </div>

            <button
              type="button"
              onClick={handlePlaceOrder}
              disabled={
                !hasItems ||
                hasInvalidItems ||
                loading
              }
              className="flex h-[3.35rem] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#FB7500] to-[#FF8A24] px-4 text-sm font-black tracking-wide text-white shadow-[0_10px_24px_rgba(251,117,0,0.28)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_28px_rgba(251,117,0,0.34)] active:translate-y-0 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />
                  Placing your order...
                </>
              ) : (
                <>
                  Place Order
                  <ArrowRight size={17} />
                </>
              )}
            </button>

            <p className="mt-2 text-center text-[10px] text-slate-400">
              Payment at cafe counter. No online payment required.
            </p>

          </footer>
        )}
      </section>

      <style>{`
        @keyframes orderSheetUp {
          from {
            opacity: 0;
            transform: translateY(16px) scale(0.98);
          }

          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      `}</style>
    </div>
  );
}
