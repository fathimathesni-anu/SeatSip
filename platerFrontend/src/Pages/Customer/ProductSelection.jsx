
import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";

import {
  ArrowLeft,
  Minus,
  Plus,
  ShoppingBag,
  Clock,
  Check,
  AlertCircle,
  Sparkles,
  ShieldCheck,
  ChevronRight,
  Utensils,
  Heart,
  Star,
} from "lucide-react";

const GUEST_SESSION_KEY = "platerGuestSession";
const CART_STORAGE_KEY = "platerCartItems";

const formatPrice = (price) => Number(price || 0).toFixed(0);

export default function ProductSelection() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const product = location.state?.product;

  // Restore guest session
  const savedSession = useMemo(() => {
    try {
      return JSON.parse(
        sessionStorage.getItem(GUEST_SESSION_KEY) || "null"
      );
    } catch {
      return null;
    }
  }, []);

  // Cafe and table information
  const tableNumber =
    location.state?.tableNumber ||
    searchParams.get("table") ||
    savedSession?.tableNumber ||
    "05";

  const cafeName =
    location.state?.cafeName ||
    searchParams.get("cafeName") ||
    savedSession?.cafeName ||
    "The Green Leaf Cafe";

  const cafeId =
    location.state?.cafeId ||
    searchParams.get("cafeId") ||
    product?.cafeId ||
    savedSession?.cafeId ||
    "";

  const tableId =
    location.state?.tableId ||
    savedSession?.tableId ||
    "";

  const guestSessionToken =
    location.state?.guestSessionToken ||
    savedSession?.guestSessionToken ||
    "";

  const guestSessionId =
    location.state?.guestSessionId ||
    savedSession?.guestSessionId ||
    "";

  const isGuest =
    location.state?.guest === true ||
    searchParams.get("guest") === "true" ||
    Boolean(guestSessionToken);

  // Restore cart
  const existingCart = useMemo(() => {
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

  // Product states
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState("Regular");
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [instructions, setInstructions] = useState("");
  const [error, setError] = useState("");

  // Temporary frontend sizes
  const sizes = [
    { name: "Regular", extra: 0, description: "Classic portion" },
    { name: "Large", extra: 50, description: "Extra generous portion" },
  ];

  // Temporary frontend add-ons
  const addons = [
    {
      name: "Extra Cheese",
      price: 30,
      description: "Rich and creamy",
      emoji: "🧀",
    },
    {
      name: "Extra Sauce",
      price: 15,
      description: "More flavour in every bite",
      emoji: "🥫",
    },
    {
      name: "French Fries",
      price: 60,
      description: "Crispy golden fries",
      emoji: "🍟",
    },
  ];

  // Navigation information
  const navigationState = {
    tableNumber,
    tableId,
    cafeName,
    cafeId,
    guest: isGuest,
    guestSessionId,
    guestSessionToken,
  };

  // Persist existing cart
  useEffect(() => {
    try {
      sessionStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify(existingCart)
      );
    } catch (storageError) {
      console.error("Unable to restore cart:", storageError);
    }
  }, [existingCart]);

  // Product missing protection
  if (!product) {
    return (
      <div className="min-h-screen bg-[#EDF2FA] flex items-center justify-center p-5">
        <div className="w-full max-w-sm rounded-[28px] bg-white p-8 text-center shadow-xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-50">
            <AlertCircle size={34} className="text-[#FB7500]" />
          </div>

          <h2 className="mt-5 text-xl font-black text-[#03114C]">
            Product not found
          </h2>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            Please return to the menu and select a delicious item.
          </p>

          <button
            type="button"
            onClick={() =>
              navigate("/customer/home", {
                state: {
                  ...navigationState,
                  cartItems: existingCart,
                },
              })
            }
            className="mt-6 w-full rounded-xl bg-[#03114C] py-3.5 font-bold text-white"
          >
            Back to Menu
          </button>
        </div>
      </div>
    );
  }

  // Price validation
  const basePrice = Number(product.price);
  const validPrice =
    Number.isFinite(basePrice) && basePrice >= 0;

  // Availability
  const isAvailable =
    product.isAvailable !== false &&
    product.available !== false &&
    String(product.status || "").toLowerCase() !== "inactive" &&
    String(product.status || "").toLowerCase() !== "unavailable";

  const selectedSizeData =
    sizes.find((size) => size.name === selectedSize) || sizes[0];

  const addonsTotal = addons
    .filter((addon) => selectedAddons.includes(addon.name))
    .reduce((total, addon) => total + addon.price, 0);

  const unitPrice = validPrice
    ? basePrice + selectedSizeData.extra + addonsTotal
    : 0;

  const totalPrice = unitPrice * quantity;

  // Toggle add-ons
  const toggleAddon = (addonName) => {
    setError("");

    setSelectedAddons((previous) =>
      previous.includes(addonName)
        ? previous.filter((item) => item !== addonName)
        : [...previous, addonName]
    );
  };

  // Add product to cart
  const handleAddToCart = () => {
    setError("");

    const productId =
      product.productId || product.id || product._id;

    if (!productId) {
      setError("Product ID is missing. Please select the product again.");
      return;
    }

    if (!validPrice) {
      setError("Product price is invalid. Please return to the menu.");
      return;
    }

    if (!isAvailable) {
      setError("This product is currently unavailable.");
      return;
    }

    if (quantity < 1 || quantity > 50) {
      setError("Please select a quantity between 1 and 50.");
      return;
    }

    const selectedProduct = {
      ...product,
      id: productId,
      _id: productId,
      productId,
      cartItemId: `${productId}-${Date.now()}`,
      cafeId: product.cafeId || cafeId,
      quantity,
      selectedSize,
      selectedAddons,
      addons: selectedAddons.map((name) => {
        const addon = addons.find((item) => item.name === name);

        return {
          name,
          price: addon?.price || 0,
        };
      }),
      instructions: instructions.trim(),
      price: basePrice,
      unitPrice,
      totalPrice,
    };

    const updatedCart = [
      ...existingCart,
      selectedProduct,
    ];

    try {
      sessionStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify(updatedCart)
      );
    } catch (storageError) {
      console.error("Cart storage error:", storageError);
      setError("Unable to save your cart. Please try again.");
      return;
    }

    navigate("/customer/cart", {
      state: {
        ...navigationState,
        cartItems: updatedCart,
      },
    });
  };

  // Return to menu
  const handleBack = () => {
    const query = new URLSearchParams({
      table: String(tableNumber),
      cafeName: String(cafeName),
      cafeId: String(cafeId),
      guest: String(isGuest),
    });

    navigate(`/customer/home?${query.toString()}`, {
      state: {
        ...navigationState,
        cartItems: existingCart,
      },
    });
  };

  return (
    <div className="min-h-screen bg-[#F5F6F8] flex justify-center">

      <div className="relative w-full max-w-[430px] min-h-screen bg-white shadow-xl pb-36">

        {/* HEADER */}

        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xl border-b border-gray-100">
          <div className="flex items-center justify-between px-5 py-3.5">

            <button
              type="button"
              onClick={handleBack}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDF2FA] text-[#03114C] transition hover:bg-[#dfe7f5]"
              aria-label="Back to menu"
            >
              <ArrowLeft size={20} />
            </button>

            <div className="text-center">
              <h1 className="text-sm font-black tracking-[1.5px] text-[#03114C]">
                Seat<span className="text-[#FB7500]">Sip</span>
              </h1>
              <p className="text-[9px] font-semibold uppercase tracking-widest text-gray-400">
                Product Selection
              </p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF0E2] text-[#FB7500]">
              <ShoppingBag size={19} />
            </div>
          </div>
        </header>

        {/* CAFE AND TABLE */}

        <div className="flex items-center justify-between px-5 py-3 bg-[#F8F9FC]">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-[#03114C]">
              {cafeName}
            </p>
            <p className="mt-0.5 text-[10px] text-gray-500">
              Enjoy your dine-in experience
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-2 text-[10px] font-bold text-[#03114C] shadow-sm">
            <Utensils size={13} className="text-[#FB7500]" />
            Table {tableNumber}
          </div>
        </div>

        {/* PRODUCT IMAGE */}

        <section className="relative">

          <div className="relative h-[290px] overflow-hidden bg-[#F2EDE7]">

            {product.image ? (
              <img
                src={product.image}
                alt={product.name || "Menu item"}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <span className="text-[110px]">
                  {product.emoji || "🍽️"}
                </span>
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />

            <div className="absolute bottom-4 left-5 flex items-center gap-2">
              <span className="rounded-full border border-white/30 bg-white/95 px-3 py-2 text-[10px] font-extrabold uppercase tracking-wider text-[#03114C] shadow-lg">
                {product.category || "Menu Item"}
              </span>

              {product.popular && (
                <span className="flex items-center gap-1 rounded-full bg-[#FB7500] px-3 py-2 text-[10px] font-bold text-white shadow-lg">
                  <Star size={11} fill="currentColor" />
                  Popular
                </span>
              )}
            </div>
          </div>

        </section>

        <main className="px-5">

          {/* PRODUCT INFORMATION */}

          <section className="pt-6">

            <div className="flex items-start justify-between gap-3">

              <div className="min-w-0">
                <h2 className="text-[26px] font-black leading-tight tracking-tight text-[#03114C]">
                  {product.name || "Delicious Menu Item"}
                </h2>

                <p className="mt-2 text-[13px] leading-6 text-gray-500">
                  {product.description ||
                    "Made fresh with delicious ingredients. A perfect choice for your next meal."}
                </p>
              </div>

              <div className="shrink-0">
                <Heart size={21} className="text-gray-300" />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between">

              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                  Starting from
                </p>
                <p className="mt-1 text-2xl font-black text-[#FB7500]">
                  {validPrice ? formatPrice(basePrice) : "Unavailable"}
                </p>
              </div>

              <div
                className={`rounded-full px-3 py-2 text-[10px] font-bold ${
                  isAvailable
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-red-50 text-red-600"
                }`}
              >
                <span className="mr-1">●</span>
                {isAvailable ? "Available now" : "Unavailable"}
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2 rounded-xl bg-[#F8F9FC] px-3.5 py-3 text-xs text-gray-500">
              <Clock size={16} className="shrink-0 text-[#FB7500]" />
              {product.preparationTime || "Preparation time varies"}
              <span className="ml-auto text-[10px] font-semibold text-gray-400">
                Freshly prepared
              </span>
            </div>

          </section>

          {/* QUANTITY */}

          <section className="mt-7 border-t border-gray-100 pt-6">

            <div className="flex items-center justify-between">

              <div>
                <h3 className="text-base font-black text-[#03114C]">
                  How many would you like?
                </h3>
                <p className="mt-1 text-xs text-gray-400">
                  Choose your quantity
                </p>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-1.5">

                <button
                  type="button"
                  onClick={() =>
                    setQuantity((previous) => Math.max(1, previous - 1))
                  }
                  disabled={quantity <= 1}
                  aria-label="Decrease quantity"
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EDF2FA] text-[#03114C] disabled:opacity-30"
                >
                  <Minus size={16} />
                </button>

                <span className="w-5 text-center text-base font-black text-[#03114C]">
                  {quantity}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setQuantity((previous) => Math.min(50, previous + 1))
                  }
                  disabled={quantity >= 50}
                  aria-label="Increase quantity"
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#03114C] text-white disabled:opacity-40"
                >
                  <Plus size={16} />
                </button>

              </div>
            </div>
          </section>

          {/* SIZE SELECTION */}

          <section className="mt-7 border-t border-gray-100 pt-6">

            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-[#03114C]">
                  Choose your size
                </h3>
                <p className="mt-1 text-xs text-gray-400">
                  Pick the portion that suits you
                </p>
              </div>

              <span className="rounded-full bg-[#EDF2FA] px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider text-[#03114C]">
                Required
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">

              {sizes.map((size) => {
                const selected = selectedSize === size.name;

                return (
                  <button
                    type="button"
                    key={size.name}
                    onClick={() => {
                      setSelectedSize(size.name);
                      setError("");
                    }}
                    aria-pressed={selected}
                    className={`relative rounded-2xl border p-4 text-left transition-all ${
                      selected
                        ? "border-[#03114C] bg-[#EDF2FA] shadow-sm"
                        : "border-gray-200 bg-white hover:border-gray-300"
                    }`}
                  >

                    {selected && (
                      <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-[#03114C] text-white">
                        <Check size={12} />
                      </span>
                    )}

                    <p className="text-sm font-black text-[#03114C]">
                      {size.name}
                    </p>

                    <p className="mt-1 text-[10px] text-gray-500">
                      {size.description}
                    </p>

                    <p className="mt-4 text-sm font-extrabold text-[#FB7500]">
                      {size.extra === 0
                        ? "Included"
                        : `+ ${formatPrice(size.extra)}`}
                    </p>

                  </button>
                );
              })}

            </div>
          </section>

          {/* ADD ONS */}

          <section className="mt-7 border-t border-gray-100 pt-6">

            <div className="flex items-center justify-between">

              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-black text-[#03114C]">
                    Make it extra special
                  </h3>
                  <Sparkles size={15} className="text-[#FB7500]" />
                </div>

                <p className="mt-1 text-xs text-gray-400">
                  Add something delicious to your order
                </p>
              </div>

              <span className="text-[10px] font-semibold text-gray-400">
                Optional
              </span>
            </div>

            <div className="mt-4 space-y-3">

              {addons.map((addon) => {
                const selected = selectedAddons.includes(addon.name);

                return (
                  <button
                    type="button"
                    key={addon.name}
                    onClick={() => toggleAddon(addon.name)}
                    aria-pressed={selected}
                    className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                      selected
                        ? "border-[#FB7500] bg-[#FFF7F0]"
                        : "border-gray-100 bg-white hover:border-orange-200"
                    }`}
                  >

                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F7F5F1] text-2xl">
                      {addon.emoji}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-[#03114C]">
                        {addon.name}
                      </p>
                      <p className="mt-1 text-[10px] text-gray-400">
                        {addon.description}
                      </p>
                      <p className="mt-1 text-xs font-extrabold text-[#FB7500]">
                        + {formatPrice(addon.price)}
                      </p>
                    </div>

                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition ${
                        selected
                          ? "border-[#FB7500] bg-[#FB7500] text-white"
                          : "border-gray-300 text-transparent"
                      }`}
                    >
                      <Check size={15} />
                    </div>

                  </button>
                );
              })}

            </div>

            <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#FFF8F1] p-3">
              <Sparkles size={15} className="mt-0.5 shrink-0 text-[#FB7500]" />
              <p className="text-[10px] leading-5 text-gray-500">
                Little extras can make your meal even more enjoyable. Choose your favourites!
              </p>
            </div>

          </section>

          {/* SPECIAL INSTRUCTIONS */}

          <section className="mt-7 border-t border-gray-100 pt-6">

            <h3 className="text-base font-black text-[#03114C]">
              Any special requests?
            </h3>

            <p className="mt-1 text-xs text-gray-400">
              Let our kitchen know how you like your food.
            </p>

            <textarea
              value={instructions}
              onChange={(event) => setInstructions(event.target.value)}
              placeholder="Example: Less spicy, no onions..."
              rows={3}
              maxLength={250}
              className="mt-4 w-full resize-none rounded-2xl border border-gray-200 bg-[#FAFBFD] p-4 text-sm text-[#03114C] outline-none transition focus:border-[#FB7500] focus:bg-white"
            />

            <p className="mt-1 text-right text-[10px] text-gray-400">
              {instructions.length}/250
            </p>

          </section>

          {/* PRICE SUMMARY */}

          <section className="mt-7 overflow-hidden rounded-2xl border border-gray-100 bg-[#F8F9FC]">

            <div className="flex items-center justify-between border-b border-gray-200 px-4 py-4">
              <h3 className="text-sm font-black text-[#03114C]">
                Your order summary
              </h3>
              <ShoppingBag size={17} className="text-[#FB7500]" />
            </div>

            <div className="space-y-3 p-4">

              <div className="flex justify-between text-xs">
                <span className="text-gray-500">Base price</span>
                <span className="font-semibold text-[#03114C]">
                  {formatPrice(validPrice ? basePrice : 0)}
                </span>
              </div>

              <div className="flex justify-between text-xs">
                <span className="text-gray-500">Size upgrade</span>
                <span className="font-semibold text-[#03114C]">
                  {formatPrice(selectedSizeData.extra)}
                </span>
              </div>

              <div className="flex justify-between text-xs">
                <span className="text-gray-500">Add-ons</span>
                <span className="font-semibold text-[#03114C]">
                  {formatPrice(addonsTotal)}
                </span>
              </div>

              <div className="flex justify-between text-xs">
                <span className="text-gray-500">Quantity</span>
                <span className="font-semibold text-[#03114C]">
                  × {quantity}
                </span>
              </div>

              <div className="border-t border-dashed border-gray-300 pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-black text-[#03114C]">
                      Total amount
                    </p>
                    <p className="mt-1 text-[10px] text-gray-400">
                      For {quantity} {quantity === 1 ? "item" : "items"}
                    </p>
                  </div>

                  <p className="text-2xl font-black text-[#FB7500]">
                    {formatPrice(totalPrice)}
                  </p>
                </div>
              </div>

            </div>
          </section>

          {/* ERROR */}

          {error && (
            <div className="mt-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {/* TRUST */}

          <div className="mt-6 flex items-center justify-center gap-2 pb-3 text-[10px] font-medium text-gray-400">
            <ShieldCheck size={15} className="text-emerald-600" />
            Freshly prepared · Secure ordering · Dine-in convenience
          </div>

        </main>

        {/* STICKY PURCHASE BAR */}

        <div className="fixed bottom-0 left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2 border-t border-gray-100 bg-white/95 p-4 pb-[max(16px,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(3,17,76,0.08)] backdrop-blur-xl">

          <div className="flex items-center gap-3">

            <div className="min-w-[90px]">
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                Total amount
              </p>

              <p className="mt-1 text-2xl font-black text-[#03114C]">
                {formatPrice(totalPrice)}
              </p>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!isAvailable || !validPrice}
              className="flex min-h-[54px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#FB7500] px-4 text-sm font-black text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingBag size={19} />
              Add to Cart
              <ChevronRight size={17} />
            </button>

          </div>

          <div className="mt-2 flex items-center justify-center gap-1 text-[9px] font-medium text-gray-400">
            <Check size={11} className="text-emerald-600" />
            Your selections are saved when you add to cart
          </div>

        </div>

      </div>
    </div>
  );
}
