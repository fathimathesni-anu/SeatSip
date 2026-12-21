
import React, { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  ShoppingBag,
  MapPin,
  UserRound,
  Smartphone,
  CheckCircle2,
  Clock,
  Banknote,
  LoaderCircle,
  AlertCircle,
  ShieldCheck,
  Utensils,
  Gift,
  ChevronRight,
} from "lucide-react";

import api from "../../services/api";

const GUEST_SESSION_KEY = "platerGuestSession";
const CART_STORAGE_KEY = "platerCartItems";

export default function Checkout() {
  const navigate = useNavigate();
  const location = useLocation();

  // ========================================
  // RESTORE GUEST SESSION
  // ========================================

  const savedSession = useMemo(() => {
    try {
      return JSON.parse(
        sessionStorage.getItem(GUEST_SESSION_KEY) || "null"
      );
    } catch {
      return null;
    }
  }, []);

  // ========================================
  // RESTORE CHECKOUT DATA
  // ========================================

  const cartItems = useMemo(() => {
    if (Array.isArray(location.state?.cartItems)) {
      return location.state.cartItems;
    }

    try {
      const savedCart = JSON.parse(
        sessionStorage.getItem(CART_STORAGE_KEY) || "[]"
      );

      return Array.isArray(savedCart) ? savedCart : [];
    } catch {
      return [];
    }
  }, [location.state?.cartItems]);

  const tableNumber =
    location.state?.tableNumber ||
    savedSession?.tableNumber ||
    "05";

  const cafeName =
    location.state?.cafeName ||
    savedSession?.cafeName ||
    "The Green Leaf Cafe";

  const cafeId =
    location.state?.cafeId ||
    savedSession?.cafeId ||
    "";

  const tableId =
    location.state?.tableId ||
    savedSession?.tableId ||
    "";

  const guestSessionId =
    location.state?.guestSessionId ||
    savedSession?.guestSessionId ||
    "";

  const guestSessionToken =
    location.state?.guestSessionToken ||
    savedSession?.guestSessionToken ||
    "";

  const guest =
    location.state?.guest ??
    Boolean(guestSessionToken);

  // ========================================
  // FORM STATES
  // ========================================

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // ========================================
  // PRICE CALCULATIONS
  // ========================================

  const itemTotal = cartItems.reduce((sum, item) => {
    const unitPrice = Number(
      item.unitPrice ?? item.price ?? 0
    );

    const quantity = Number(item.quantity || 0);

    if (
      !Number.isFinite(unitPrice) ||
      !Number.isFinite(quantity)
    ) {
      return sum;
    }

    return sum + unitPrice * quantity;
  }, 0);

  // Keep the existing checkout pricing behavior.
  // Backend must calculate and verify the final order amount.
  const finalTotal = itemTotal;

  const itemCount = cartItems.reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0
  );

  const hasInvalidItems = cartItems.some((item) => {
    const price = Number(item.unitPrice ?? item.price);
    const quantity = Number(item.quantity);

    const productId =
      item.productId || item._id || item.id;

    return (
      !productId ||
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 50
    );
  });

  // ========================================
  // FORM VALIDATION
  // ========================================

  const validateCheckout = () => {
    if (cartItems.length === 0) {
      return "Your cart is empty. Please add items first.";
    }

    if (hasInvalidItems) {
      return "Some cart items contain invalid information. Please return to your cart.";
    }

    if (!guest) {
      return "Registered customer checkout is not connected yet. Please use guest checkout for now.";
    }

    if (!guestSessionToken) {
      return "Your guest session has expired or is missing. Please scan the cafe QR code again.";
    }

    if (customerName.trim().length > 80) {
      return "Name must not exceed 80 characters.";
    }

    if (phone && !/^[6-9]\d{9}$/.test(phone)) {
      return "Please enter a valid 10-digit Indian mobile number.";
    }

    return "";
  };

  // ========================================
  // PLACE ORDER THROUGH BACKEND
  // ========================================

  const handlePlaceOrder = async () => {
    if (loading) return;

    setError("");

    const validationError = validateCheckout();

    if (validationError) {
      setError(validationError);
      return;
    }

    // Prepare backend order items.
    // Keep the fields supported by the existing guest order API.
    const orderItems = cartItems.map((item) => {
      const productId =
        item.productId || item._id || item.id;

      const itemInstruction = item.instructions || "";

      const kitchenInstruction =
        location.state?.kitchenNote || "";

      const combinedInstructions = [
        itemInstruction,
        kitchenInstruction,
      ]
        .filter(Boolean)
        .join(" | ");

      return {
        productId,
        quantity: Number(item.quantity),

        selectedSize:
          item.selectedSize || item.size || "Regular",

        instructions: combinedInstructions,
      };
    });

    const orderPayload = {
      items: orderItems,

      guestDetails: {
        name: customerName.trim(),
        phone: phone.trim(),
      },
    };

    try {
      setLoading(true);

      const response = await api.post(
        "/orders/guest",
        orderPayload,
        {
          headers: {
            "x-guest-session-token": guestSessionToken,
          },
        }
      );

      const result = response.data;

      const savedOrder = result.order || result;

      if (
        result.success === false ||
        savedOrder.success === false
      ) {
        throw new Error(
          result.message || "Unable to create your order."
        );
      }

      console.log(
        "Backend order created:",
        savedOrder
      );

      // Clear saved cart only after successful order creation.
      try {
        sessionStorage.removeItem(CART_STORAGE_KEY);
      } catch (storageError) {
        console.error(
          "Unable to clear saved cart:",
          storageError
        );
      }

      // Navigate with actual backend order information.
      navigate("/customer/order-confirmation", {
        replace: true,

        state: {
          ...savedOrder,

          orderId:
            savedOrder.orderId ||
            savedOrder._id ||
            savedOrder.orderNumber,

          orderNumber: savedOrder.orderNumber,

          cafeId,
          cafeName,
          tableId,
          tableNumber,

          guest: true,
          guestSessionId,
          guestSessionToken,

          customerName: customerName.trim(),
          phone: phone.trim(),

          cartItems,

          total:
            savedOrder.totalAmount ??
            savedOrder.total ??
            finalTotal,

          paymentMethod:
            savedOrder.paymentMethod || "Pay at Counter",

          paymentStatus:
            savedOrder.paymentStatus || "Pending",
        },
      });

    } catch (error) {
      console.error(
        "Place order error:",
        error.response?.data || error
      );

      const message =
        error.response?.data?.message ||
        error.message ||
        "Unable to place your order. Please try again.";

      setError(message);

    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // BACK TO CART
  // ========================================

  const handleBack = () => {
    if (loading) return;

    navigate("/customer/cart", {
      state: {
        cartItems,
        tableNumber,
        cafeName,
        cafeId,
        tableId,
        guest,
        guestSessionId,
        guestSessionToken,
      },
    });
  };

  // ========================================
  // EMPTY CART PROTECTION
  // ========================================

  if (cartItems.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#EDF2FA] p-5">
        <div className="w-full max-w-md rounded-2xl bg-white p-7 text-center shadow-sm">

          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-orange-50">
            <ShoppingBag
              size={30}
              className="text-[#FB7500]"
            />
          </div>

          <h2 className="mt-4 text-xl font-extrabold text-[#03114C]">
            Your cart is empty
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Add some delicious items before proceeding to checkout.
          </p>

          <button
            type="button"
            onClick={() =>
              navigate("/customer/home", {
                state: {
                  tableNumber,
                  cafeName,
                  cafeId,
                  tableId,
                  guest,
                  guestSessionId,
                  guestSessionToken,
                },
              })
            }
            className="mt-6 w-full rounded-xl bg-[#FB7500] py-3.5 font-bold text-white hover:bg-orange-600"
          >
            Explore Menu
          </button>
        </div>
      </div>
    );
  }

  // ========================================
  // CHECKOUT UI
  // ========================================

  return (
    <div className="min-h-screen bg-[#EDF2FA] pb-32">

      {/* HEADER */}

      <header className="bg-[#03114C] px-5 py-5 text-white shadow-md">

        <div className="mx-auto flex max-w-md items-center gap-3">

          <button
            type="button"
            onClick={handleBack}
            disabled={loading}
            aria-label="Back to cart"
            className="rounded-full p-2 transition hover:bg-white/10 disabled:opacity-50"
          >
            <ArrowLeft size={22} />
          </button>

          <div className="flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-200">
              Almost there!
            </p>

            <h1 className="text-xl font-bold">
              Checkout
            </h1>

            <p className="text-xs text-blue-100">
              {cafeName}
            </p>
          </div>

          <div className="rounded-xl bg-white/10 p-3">
            <ShoppingBag size={22} />
          </div>

        </div>

        {/* CHECKOUT PROGRESS */}

        <div className="mx-auto mt-5 max-w-md">
          <div className="flex items-center gap-2">

            <div className="h-1.5 flex-1 rounded-full bg-[#FB7500]" />

            <div className="h-1.5 flex-1 rounded-full bg-[#FB7500]" />

            <div className="h-1.5 flex-1 rounded-full bg-white/25" />

          </div>

          <div className="mt-2 flex justify-between text-[10px] text-blue-100">
            <span>Menu</span>
            <span>Checkout</span>
            <span>Confirmation</span>
          </div>
        </div>

      </header>

      <main className="mx-auto max-w-md space-y-5 px-4 py-5">

        {/* TABLE DETAILS */}

        <section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">

          <div className="flex items-center gap-3">

            <div className="rounded-xl bg-orange-100 p-3 text-[#FB7500]">
              <MapPin size={22} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="font-bold text-[#03114C]">
                Dine-in Order
              </p>

              <p className="mt-1 text-xs text-gray-500">
                {cafeName}
              </p>
            </div>

            <span className="shrink-0 rounded-lg bg-orange-50 px-3 py-2 text-sm font-bold text-[#FB7500]">
              Table {tableNumber}
            </span>

          </div>

          <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3 text-xs text-green-700">
            <CheckCircle2 size={15} />
            <span>Table details verified from your QR session.</span>
          </div>

        </section>

        {/* CUSTOMER DETAILS */}

        <section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">

          <div className="mb-3 flex items-center justify-between">

            <h2 className="flex items-center gap-2 font-bold text-[#03114C]">
              <UserRound size={19} />
              Customer Details
            </h2>

            <span className="rounded-full bg-green-50 px-2.5 py-1 text-[10px] font-bold text-green-700">
              Guest checkout
            </span>

          </div>

          <p className="mb-4 text-xs leading-5 text-gray-500">
            You can place your order without creating an account. Providing your details is optional.
          </p>

          <label
            htmlFor="customer-name"
            className="mb-1.5 block text-xs font-semibold text-gray-700"
          >
            Your name
            <span className="ml-1 font-normal text-gray-400">
              (Optional)
            </span>
          </label>

          <input
            id="customer-name"
            type="text"
            value={customerName}
            onChange={(event) =>
              setCustomerName(event.target.value)
            }
            placeholder="Enter your name"
            maxLength={80}
            disabled={loading}
            autoComplete="name"
            className="mb-4 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#FB7500] focus:ring-2 focus:ring-orange-100 disabled:bg-gray-50"
          />

          <label
            htmlFor="customer-phone"
            className="mb-1.5 block text-xs font-semibold text-gray-700"
          >
            Mobile number
            <span className="ml-1 font-normal text-gray-400">
              (Optional)
            </span>
          </label>

          <div className="flex items-center gap-2 rounded-xl border border-gray-200 px-3 transition focus-within:border-[#FB7500] focus-within:ring-2 focus-within:ring-orange-100">

            <Smartphone
              size={18}
              className="text-gray-400"
            />

            <span className="border-r border-gray-200 pr-2 text-sm text-gray-500">
              +91
            </span>

            <input
              id="customer-phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              value={phone}
              onChange={(event) =>
                setPhone(
                  event.target.value
                    .replace(/\D/g, "")
                    .slice(0, 10)
                )
              }
              placeholder="10-digit mobile number"
              disabled={loading}
              className="w-full py-3 text-sm outline-none"
            />

          </div>

          <p className="mt-2 text-[10px] leading-4 text-gray-400">
            Providing a mobile number is optional for guest ordering. Any use of contact details should follow your privacy and consent policy.
          </p>

        </section>

        {/* ORDER SUMMARY */}

        <section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">

          <div className="mb-4 flex items-center justify-between">

            <h2 className="flex items-center gap-2 font-bold text-[#03114C]">
              <ShoppingBag size={19} />
              Order Summary
            </h2>

            <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[10px] font-bold text-[#FB7500]">
              {itemCount} {itemCount === 1 ? "item" : "items"}
            </span>

          </div>

          <div className="space-y-4">

            {cartItems.map((item, index) => {

              const price = Number(
                item.unitPrice ?? item.price ?? 0
              );

              const quantity = Number(item.quantity || 1);

              const selectedAddons =
                item.addons || item.selectedAddons || [];

              return (
                <div
                  key={
                    item.cartItemId ||
                    item._id ||
                    item.id ||
                    index
                  }
                  className="flex justify-between gap-3 border-b border-gray-100 pb-3 last:border-0 last:pb-0"
                >

                  <div className="min-w-0 flex-1">

                    <p className="text-sm font-bold text-[#03114C]">
                      {item.name || "Food item"}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {item.selectedSize || item.size || "Regular"}
                      {" "}× {quantity}
                    </p>

                    {selectedAddons.length > 0 && (
                      <p className="mt-1 text-[10px] leading-4 text-gray-500">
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

                    {item.instructions && (
                      <p className="mt-1 text-[10px] text-gray-400">
                        Note: {item.instructions}
                      </p>
                    )}

                  </div>

                  <p className="shrink-0 text-sm font-bold text-[#03114C]">
                    ₹{(price * quantity).toFixed(2)}
                  </p>

                </div>
              );
            })}

          </div>

          {/* PRICE SUMMARY */}

          <div className="mt-4 space-y-3 border-t border-dashed border-gray-200 pt-4">

            <div className="flex justify-between text-sm text-gray-600">
              <span>Subtotal</span>

              <span>
                ₹{itemTotal.toFixed(2)}
              </span>
            </div>

            <div className="flex justify-between text-sm text-gray-600">
              <span>Additional charges</span>

              <span>
                As applicable
              </span>
            </div>

            <div className="flex justify-between border-t border-gray-200 pt-3 font-bold text-[#03114C]">

              <span>Estimated Total</span>

              <span className="text-xl text-[#FB7500]">
                ₹{finalTotal.toFixed(2)}
              </span>

            </div>

            <p className="text-[10px] leading-4 text-gray-400">
              Final amount will be calculated and confirmed by the cafe system when your order is placed.
            </p>

          </div>

        </section>

        {/* PAYMENT METHOD */}

        <section className="rounded-2xl border-2 border-[#FB7500] bg-orange-50 p-4">

          <div className="mb-3 flex items-center justify-between">

            <h2 className="flex items-center gap-2 font-bold text-[#03114C]">
              <Banknote size={20} />
              Payment Method
            </h2>

            <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-green-700">
              Selected
            </span>

          </div>

          <div className="flex items-center gap-3 rounded-xl border border-orange-200 bg-white p-3">

            <div className="rounded-xl bg-orange-50 p-3 text-[#FB7500]">
              <Banknote size={24} />
            </div>

            <div className="flex-1">
              <p className="text-sm font-bold text-[#03114C]">
                Pay at Cafe Counter
              </p>

              <p className="mt-1 text-xs text-gray-500">
                Pay directly at the cafe counter.
              </p>
            </div>

            <CheckCircle2
              size={21}
              className="text-green-600"
            />

          </div>

          <div className="mt-3 flex items-center gap-2 text-xs font-medium text-orange-800">
            <ShieldCheck size={16} />
            No online payment required
          </div>

        </section>

        {/* LOYALTY PROMOTION */}

        <section className="flex items-start gap-3 rounded-2xl border border-orange-100 bg-white p-4 shadow-sm">

          <div className="rounded-xl bg-orange-50 p-3 text-[#FB7500]">
            <Gift size={21} />
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#03114C]">
              Discover Plater Rewards
            </h3>

            <p className="mt-1 text-xs leading-5 text-gray-500">
              Register for a Plater account to access your centralized loyalty wallet, subject to admin approval.
            </p>

          </div>

        </section>

        {/* ORDER NOTICE */}

        <div className="flex items-start gap-2 rounded-xl bg-white p-3 text-xs leading-5 text-gray-500">
          <Clock size={17} className="mt-0.5 shrink-0 text-[#FB7500]" />

          <p>
            Your order will be sent to the cafe after you confirm. You can then follow its preparation status.
          </p>
        </div>

        {/* ERROR MESSAGE */}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            <AlertCircle
              size={19}
              className="mt-0.5 shrink-0"
            />

            <p>{error}</p>
          </div>
        )}

      </main>

      {/* STICKY BOTTOM CHECKOUT BUTTON */}

      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-gray-100 bg-white p-4 shadow-lg">

        <div className="mx-auto max-w-md">

          <div className="mb-3 flex items-center justify-between">

            <div>
              <p className="text-xs text-gray-500">
                Estimated total
              </p>

              <p className="text-xl font-extrabold text-[#03114C]">
                ₹{finalTotal.toFixed(2)}
              </p>
            </div>

            <div className="text-right">
              <p className="text-[10px] text-gray-400">
                Payment
              </p>

              <p className="text-xs font-bold text-[#FB7500]">
                Pay at Counter
              </p>
            </div>

          </div>

          <button
            type="button"
            onClick={handlePlaceOrder}
            disabled={
              cartItems.length === 0 ||
              loading ||
              hasInvalidItems
            }
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FB7500] px-6 py-4 font-bold text-white shadow-md transition hover:bg-orange-600 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
          >

            {loading ? (
              <>
                <LoaderCircle
                  size={19}
                  className="animate-spin"
                />
                Placing your order...
              </>
            ) : (
              <>
                Confirm Order
                <ChevronRight size={19} />
              </>
            )}

          </button>

          <p className="mt-2 text-center text-[10px] text-gray-400">
            No registration or online payment required.
          </p>

        </div>

      </div>

    </div>
  );
}
