
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import {
  Coffee,
  MapPin,
  Utensils,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  Gift,
  ArrowRight,
  ShieldCheck,
  Clock,
  Star,
  ShoppingBag,
  Search,
  Plus,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";

import api from "../../services/api";
import Cart, { FloatingCartBar } from "./Cart";

const GUEST_SESSION_STORAGE_KEY = "platerGuestSession";
const CART_STORAGE_KEY = "platerCartItems";
const CUSTOMER_TOKEN_KEY = "platerCustomerToken";

const formatPrice = (price) => Number(price || 0).toFixed(0);

// ========================================
// SEATSIP LOGO
// ========================================

function SeatSipLogo({
  variant = "header",
  className = "",
}) {
  const mark = (
    <svg
      viewBox="0 0 48 48"
      className="h-full w-full"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M27 11c1.8-2.2-1-4.5.8-7M33 12c1.8-2.2-1-4.5.8-7"
        stroke="#FB7500"
        strokeWidth="2.6"
        strokeLinecap="round"
      />

      <path
        d="M22 16h14v7a7 7 0 0 1-14 0v-7Z"
        fill="#FB7500"
      />

      <path
        d="M36 18h3.5a3 3 0 0 1 0 6H36"
        stroke="#FB7500"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      <path
        d="M10 23a4 4 0 0 1 4 4v5h22v-5a4 4 0 0 1 8 0v6a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4v-6a4 4 0 0 1 0-4Z"
        fill="currentColor"
      />

      <path
        d="M16 40v4M36 40v4"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );

  if (variant === "loading") {
    return (
      <div
        className={`flex h-20 w-20 items-center justify-center rounded-3xl bg-[#03114C] p-3 text-[#FFECD8] shadow-lg ${className}`}
      >
        <div className="h-full w-full animate-pulse">
          {mark}
        </div>
      </div>
    );
  }

  if (variant === "footer") {
    return (
      <div
        className={`inline-flex items-center gap-2 text-[#03114C] ${className}`}
      >
        <span className="inline-block h-6 w-6 shrink-0">
          {mark}
        </span>

        <span className="font-black tracking-[2px]">
          Seat<span className="text-[#FB7500]">Sip</span>
        </span>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#03114C] p-1.5 text-[#FFECD8] shadow-sm">
        {mark}
      </div>

      <div>
        <h1 className="text-xl font-black tracking-[1.5px] text-[#03114C]">
          Seat<span className="text-[#FB7500]">Sip</span>
        </h1>

        <p className="text-[9px] font-semibold uppercase tracking-widest text-gray-400">
          Sit · Sip · Enjoy
        </p>
      </div>
    </div>
  );
}

// ========================================
// QR LANDING PAGE
// ========================================

export default function QRLanding() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const qrToken = searchParams.get("qr")?.trim() || "";

  const [cafe, setCafe] = useState(null);
  const [table, setTable] = useState(null);

  const [loading, setLoading] = useState(true);
  const [menuLoading, setMenuLoading] = useState(false);
  const [error, setError] = useState("");
  const [menuError, setMenuError] = useState("");

  const [menuItems, setMenuItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [search, setSearch] = useState("");

  const [cartItems, setCartItems] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);

  const [guestLoading, setGuestLoading] = useState(false);
  const [guestError, setGuestError] = useState("");

  const [authPopupOpen, setAuthPopupOpen] = useState(false);

  // ========================================
  // RESTORE SAVED CART
  // ========================================

  useEffect(() => {
    try {
      const savedCart = JSON.parse(
        sessionStorage.getItem(CART_STORAGE_KEY) || "[]"
      );

      if (Array.isArray(savedCart)) {
        setCartItems(savedCart);
      }
    } catch {
      setCartItems([]);
    }
  }, []);

  // ========================================
  // VERIFY TABLE QR
  // ========================================

  useEffect(() => {
    let isMounted = true;

    const verifyQR = async () => {
      setLoading(true);
      setError("");
      setCafe(null);
      setTable(null);

      if (!qrToken) {
        setError(
          "QR token is missing. Please scan the QR code displayed on your table."
        );
        setLoading(false);
        return;
      }

      try {
        const response = await api.get(
          `/qr/verify/${encodeURIComponent(qrToken)}`
        );

        if (!isMounted) return;

        const data = response.data;

        if (
          data?.success &&
          data?.cafe?.cafeId &&
          data?.table?.tableId
        ) {
          setCafe(data.cafe);
          setTable(data.table);
        } else {
          setError(
            data?.message || "Unable to verify this QR code."
          );
        }
      } catch (err) {
        if (!isMounted) return;

        setError(
          err.response?.data?.message ||
            "QR verification failed. Please try again."
        );
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    verifyQR();

    return () => {
      isMounted = false;
    };
  }, [qrToken]);

  // ========================================
  // LOAD REAL CAFE MENU
  // ========================================

  useEffect(() => {
    if (!cafe?.cafeId) return;

    let isMounted = true;

    const fetchMenu = async () => {
      setMenuLoading(true);
      setMenuError("");

      try {
        const response = await api.get(`/menu/${cafe.cafeId}`);

        if (!isMounted) return;

        const data = response.data;

        if (!data?.success || !Array.isArray(data.menu)) {
          setMenuError("The menu is currently unavailable.");
          return;
        }

        const availableCategories = data.menu.map((category) => ({
          categoryName: category.categoryName,
          products: (category.products || [])
            .filter((product) => product.isAvailable !== false)
            .map((product) => ({
              id: product._id,
              _id: product._id,
              productId: product._id,
              cafeId: product.cafeId || cafe.cafeId,
              categoryId: product.categoryId,
              name: product.name,
              category: category.categoryName,
              description: product.description || "",
              price: Number(product.price) || 0,
              image: product.image || "",
              isVeg: product.isVeg !== false,
              popular: Boolean(product.popular),
            })),
        }));

        setCategories(
          availableCategories
            .filter((category) => category.products.length > 0)
            .map((category) => category.categoryName)
        );

        setMenuItems(
          availableCategories.flatMap(
            (category) => category.products
          )
        );

        // Preserve QR cafe information and hero banner.
        if (data.cafe) {
          setCafe((previous) => ({
            ...previous,
            ...data.cafe,
            cafeId: previous.cafeId,
            hero: previous.hero,
          }));
        }
      } catch (err) {
        if (!isMounted) return;

        setMenuError(
          err.response?.data?.message ||
            "Unable to load the cafe menu. Please try again."
        );
      } finally {
        if (isMounted) {
          setMenuLoading(false);
        }
      }
    };

    fetchMenu();

    return () => {
      isMounted = false;
    };
  }, [cafe?.cafeId]);

  // ========================================
  // NAVIGATION DATA
  // ========================================

  const buildNavigationState = () => ({
    cafeId: cafe.cafeId,
    cafeName: cafe.cafeName,
    cafeAddress: cafe.address || "",
    tableId: table.tableId,
    tableNumber: table.tableNumber,
    qrToken,
  });

  // ========================================
  // FILTER MENU
  // ========================================

  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      const matchesCategory =
        selectedCategory === "All" ||
        item.category === selectedCategory;

      const searchText = search.trim().toLowerCase();

      const matchesSearch =
        !searchText ||
        item.name.toLowerCase().includes(searchText) ||
        item.description.toLowerCase().includes(searchText);

      return matchesCategory && matchesSearch;
    });
  }, [menuItems, selectedCategory, search]);

  const popularItems = useMemo(
    () => menuItems.filter((item) => item.popular).slice(0, 4),
    [menuItems]
  );

  // ========================================
  // HERO BANNER CONFIGURATION
  // ========================================

  const hero = cafe?.hero || {};

  const heroEnabled = hero.enabled === true;

  const heroImage = heroEnabled
    ? hero.imageUrl || ""
    : "";

  const heroHeading = heroEnabled
    ? hero.heading?.trim() || cafe?.cafeName || ""
    : cafe?.cafeName || "";

  const heroSubtitle = heroEnabled
    ? hero.subtitle?.trim() ||
      cafe?.tagline ||
      "Fresh flavours, delicious moments. Explore our menu and find your favourites."
    : cafe?.tagline ||
      "Fresh flavours, delicious moments. Explore our menu and find your favourites.";

  const heroButtonText = heroEnabled
    ? hero.buttonText?.trim() || "Explore Menu"
    : "Explore Menu";

  // ========================================
  // ADD PRODUCT TO CART
  // ========================================

  const handleAddToCart = (product) => {
    setCartItems((previousItems) => {
      const existingItem = previousItems.find(
        (item) =>
          (item.productId || item._id || item.id) === product._id &&
          (item.selectedSize || "Regular") === "Regular" &&
          (!item.addons || item.addons.length === 0)
      );

      let updatedItems;

      if (existingItem) {
        updatedItems = previousItems.map((item) =>
          item === existingItem
            ? {
                ...item,
                quantity: Math.min(
                  Number(item.quantity || 1) + 1,
                  50
                ),
                totalPrice:
                  Number(item.unitPrice || item.price) *
                  Math.min(
                    Number(item.quantity || 1) + 1,
                    50
                  ),
              }
            : item
        );
      } else {
        updatedItems = [
          ...previousItems,
          {
            cartItemId: `${product._id}-${Date.now()}`,
            _id: product._id,
            id: product._id,
            productId: product._id,
            cafeId: product.cafeId,
            name: product.name,
            image: product.image || "",
            price: product.price,
            unitPrice: product.price,
            quantity: 1,
            selectedSize: "Regular",
            totalPrice: product.price,
            addons: [],
            instructions: "",
          },
        ];
      }

      sessionStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify(updatedItems)
      );

      return updatedItems;
    });
  };

  // ========================================
  // CART TOTALS
  // ========================================

  const cartCount = cartItems.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0
  );

  // ========================================
  // GUEST SESSION
  // ========================================

  const getOrCreateGuestSession = async () => {
    let savedSession = null;

    try {
      savedSession = JSON.parse(
        sessionStorage.getItem(GUEST_SESSION_STORAGE_KEY) || "null"
      );
    } catch {
      savedSession = null;
    }

    const validExistingSession =
      savedSession?.guestSessionToken &&
      savedSession?.cafeId === cafe.cafeId &&
      savedSession?.tableId === table.tableId &&
      (!savedSession.expiresAt ||
        new Date(savedSession.expiresAt).getTime() > Date.now());

    if (validExistingSession) {
      return savedSession;
    }

    const response = await api.post("/qr/guest-session", {
      qrToken,
    });

    const data = response.data;

    if (!data?.success || !data?.guestSessionToken) {
      throw new Error(
        data?.message ||
          "Unable to create your guest ordering session."
      );
    }

    const session = data.guestSession || {};

    const guestSession = {
      ...session,
      guestSessionToken: data.guestSessionToken,
      guestSessionId:
        session.guestSessionId ||
        session._id ||
        session.id ||
        "",
      cafeId: session.cafeId || cafe.cafeId,
      cafeName: session.cafeName || cafe.cafeName,
      tableId: session.tableId || table.tableId,
      tableNumber: session.tableNumber || table.tableNumber,
      qrToken,
    };

    sessionStorage.setItem(
      GUEST_SESSION_STORAGE_KEY,
      JSON.stringify(guestSession)
    );

    return guestSession;
  };

  // ========================================
  // OPEN CART
  // ========================================

  const handleOpenCart = async () => {
    if (!cartItems.length) return;

    setGuestError("");

    const customerToken =
      localStorage.getItem(CUSTOMER_TOKEN_KEY) ||
      sessionStorage.getItem(CUSTOMER_TOKEN_KEY);

    if (customerToken) {
      setCartOpen(true);
      return;
    }

    try {
      setGuestLoading(true);

      await getOrCreateGuestSession();

      setCartOpen(true);
    } catch (err) {
      setGuestError(
        err.response?.data?.message ||
          err.message ||
          "Unable to prepare your order."
      );
    } finally {
      setGuestLoading(false);
    }
  };

  // ========================================
  // LOGIN / REGISTER
  // ========================================

  const handleOpenAuth = () => {
    setAuthPopupOpen(true);
  };

  const handleCloseAuth = () => {
    setAuthPopupOpen(false);
  };

  // ========================================
  // RETRY
  // ========================================

  const handleRetry = () => {
    window.location.reload();
  };

  // ========================================
  // LOADING SCREEN
  // ========================================

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#EDF2FA] px-5">
        <SeatSipLogo variant="loading" />

        <LoaderCircle
          className="mt-6 animate-spin text-[#FB7500]"
          size={30}
        />

        <h2 className="mt-4 text-lg font-bold text-[#03114C]">
          Connecting to your table...
        </h2>

        <p className="mt-2 text-center text-sm text-gray-500">
          Preparing your cafe experience.
        </p>
      </div>
    );
  }

  // ========================================
  // QR ERROR
  // ========================================

  if (error || !cafe || !table) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#EDF2FA] p-5">
        <div className="w-full max-w-sm rounded-3xl bg-white p-8 text-center shadow-xl">
          <AlertCircle
            className="mx-auto text-red-500"
            size={42}
          />

          <h2 className="mt-5 text-xl font-bold text-[#03114C]">
            Unable to connect
          </h2>

          <p className="mt-3 text-sm leading-6 text-gray-600">
            {error || "Unable to load cafe and table information."}
          </p>

          <button
            type="button"
            onClick={handleRetry}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#03114C] py-3.5 font-semibold text-white"
          >
            <RefreshCw size={18} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // ========================================
  // MAIN LANDING PAGE
  // ========================================

  return (
    <div className="min-h-screen bg-[#F7F7F5] pb-28">

      {/* TOP NAVIGATION */}

      <header className="sticky top-0 z-30 border-b border-gray-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <SeatSipLogo variant="header" />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenAuth}
              className="flex items-center gap-1.5 rounded-full border border-gray-200 px-3 py-2 text-xs font-bold text-[#03114C] transition hover:bg-gray-50"
            >
              <UserRound size={16} />
              <span className="hidden sm:inline">Login</span>
            </button>

            <button
              type="button"
              onClick={handleOpenCart}
              className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[#FFF0E2] text-[#FB7500]"
              aria-label="Open cart"
            >
              <ShoppingBag size={19} />

              {cartCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FB7500] px-1 text-[10px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6">

        {/* ========================================
            DYNAMIC HERO BANNER
        ======================================== */}

        <section className="relative mt-5 min-h-[350px] overflow-hidden rounded-[28px] bg-[#03114C] sm:mt-7 sm:min-h-[410px]">

          {/* Cloudinary Hero Image */}

          {heroImage ? (
            <img
              src={heroImage}
              alt={heroHeading}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#14285F] via-[#03114C] to-[#090D25]" />
          )}

          {/* Dark Overlay */}

          <div className="absolute inset-0 bg-gradient-to-r from-[#03114C]/95 via-[#03114C]/75 to-[#03114C]/20" />

          {/* Hero Content */}

          <div className="relative flex min-h-[350px] flex-col justify-center px-6 py-9 text-white sm:min-h-[410px] sm:px-12">

            <div className="mb-5 flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-blue-50 backdrop-blur">
              <CheckCircle2
                size={15}
                className="text-emerald-300"
              />
              Table {table.tableNumber} verified
            </div>

            <p className="text-xs font-bold uppercase tracking-[3px] text-[#FFB36F]">
              Welcome to
            </p>

            <h2 className="mt-3 max-w-xl text-4xl font-black leading-tight sm:text-5xl">
              {heroHeading}
            </h2>

            <p className="mt-4 max-w-md text-sm leading-6 text-blue-100 sm:text-base">
              {heroSubtitle}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">

              <button
                type="button"
                onClick={() =>
                  document.getElementById("menu-section")?.scrollIntoView({
                    behavior: "smooth",
                  })
                }
                className="flex items-center gap-2 rounded-full bg-[#FB7500] px-6 py-3.5 text-sm font-extrabold text-white shadow-lg transition hover:bg-orange-600"
              >
                {heroButtonText}
                <ArrowRight size={17} />
              </button>

              <div className="flex items-center gap-1.5 text-xs text-blue-100">
                <MapPin size={15} />
                {cafe.address || `Table ${table.tableNumber}`}
              </div>

            </div>
          </div>
        </section>

        {/* TABLE STRIP */}

        <section className="mt-5 flex items-center justify-between rounded-2xl border border-orange-100 bg-[#FFF8F1] px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFE8D2] text-[#FB7500]">
              <Utensils size={22} />
            </div>

            <div>
              <p className="text-[11px] font-medium text-gray-500">
                Your dine-in table
              </p>

              <p className="text-base font-extrabold text-[#03114C]">
                Table No. {table.tableNumber}
              </p>
            </div>
          </div>

          <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-[10px] font-bold text-emerald-700">
            <CheckCircle2 size={13} />
            Verified
          </span>
        </section>

        {/* POPULAR ITEMS */}

        {popularItems.length > 0 && (
          <section className="mt-9">
            <div className="mb-4 flex items-end justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[2px] text-[#FB7500]">
                  Customer favourites
                </p>

                <h2 className="mt-1 text-2xl font-black text-[#03114C]">
                  Popular right now
                </h2>
              </div>

              <Sparkles className="text-[#FB7500]" size={23} />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {popularItems.map((product) => (
                <div
                  key={product._id}
                  className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"
                >
                  <div className="relative aspect-[4/3] bg-[#F1F1EE]">
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Coffee size={34} className="text-gray-300" />
                      </div>
                    )}

                    <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2 py-1 text-[9px] font-bold text-[#FB7500]">
                      <Star size={10} className="mr-1 inline" />
                      Popular
                    </span>
                  </div>

                  <div className="p-3">
                    <h3 className="line-clamp-1 text-sm font-bold text-[#03114C]">
                      {product.name}
                    </h3>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-[#03114C]">
                        {formatPrice(product.price)}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleAddToCart(product)}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FB7500] text-white transition hover:bg-orange-600"
                        aria-label={`Add ${product.name} to cart`}
                      >
                        <Plus size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* MENU SECTION */}

        <section id="menu-section" className="mt-10 scroll-mt-24">
          <div>
            <p className="text-xs font-bold uppercase tracking-[2px] text-[#FB7500]">
              Made fresh for you
            </p>

            <h2 className="mt-1 text-3xl font-black text-[#03114C]">
              Explore our menu
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Find something delicious and add it to your order.
            </p>
          </div>

          {/* SEARCH */}

          <div className="mt-5 flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3">
            <Search size={19} className="text-gray-400" />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search dishes, drinks..."
              className="w-full bg-transparent text-sm outline-none"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                <X size={17} className="text-gray-400" />
              </button>
            )}
          </div>

          {/* CATEGORY FILTER */}

          <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
            {["All", ...categories].map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`shrink-0 rounded-full px-4 py-2.5 text-xs font-bold transition ${
                  selectedCategory === category
                    ? "bg-[#03114C] text-white"
                    : "border border-gray-200 bg-white text-gray-600 hover:border-[#FB7500]"
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {/* MENU STATUS */}

          {menuLoading && (
            <div className="flex flex-col items-center py-14 text-center">
              <LoaderCircle
                size={30}
                className="animate-spin text-[#FB7500]"
              />

              <p className="mt-3 text-sm font-medium text-gray-500">
                Loading delicious food...
              </p>
            </div>
          )}

          {!menuLoading && menuError && (
            <div className="mt-5 rounded-2xl border border-red-100 bg-red-50 p-5 text-center">
              <AlertCircle
                className="mx-auto text-red-500"
                size={25}
              />

              <p className="mt-2 text-sm text-red-700">
                {menuError}
              </p>

              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-3 text-sm font-bold text-[#03114C] underline"
              >
                Reload menu
              </button>
            </div>
          )}

          {!menuLoading && !menuError && menuItems.length === 0 && (
            <div className="mt-5 rounded-2xl bg-white p-8 text-center">
              <Coffee className="mx-auto text-gray-300" size={35} />

              <p className="mt-3 text-sm font-semibold text-gray-600">
                No menu items are available right now.
              </p>
            </div>
          )}

          {!menuLoading && !menuError && menuItems.length > 0 && (
            <>
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {filteredItems.map((product) => (
                  <article
                    key={product._id}
                    className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className="relative aspect-[4/3] bg-[#F1F1EE]">
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <Coffee size={36} className="text-gray-300" />
                        </div>
                      )}

                      <span
                        className={`absolute left-2 top-2 h-3 w-3 rounded-sm border-2 ${
                          product.isVeg
                            ? "border-green-600"
                            : "border-red-600"
                        } bg-white`}
                      >
                        <span
                          className={`m-auto mt-[2px] block h-1 w-1 rounded-full ${
                            product.isVeg
                              ? "bg-green-600"
                              : "bg-red-600"
                          }`}
                        />
                      </span>
                    </div>

                    <div className="p-3">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-[#FB7500]">
                        {product.category}
                      </p>

                      <h3 className="mt-1 line-clamp-1 text-sm font-extrabold text-[#03114C]">
                        {product.name}
                      </h3>

                      {product.description && (
                        <p className="mt-1 line-clamp-2 min-h-8 text-[10px] leading-4 text-gray-500">
                          {product.description}
                        </p>
                      )}

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className="text-sm font-black text-[#03114C]">
                          {formatPrice(product.price)}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleAddToCart(product)}
                          className="flex items-center gap-1 rounded-lg bg-[#FB7500] px-3 py-2 text-[11px] font-extrabold text-white transition hover:bg-orange-600"
                        >
                          <Plus size={14} />
                          Add
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {filteredItems.length === 0 && (
                <div className="py-12 text-center text-sm text-gray-500">
                  No dishes match your search.
                </div>
              )}
            </>
          )}
        </section>

        {/* REWARDS */}

        <section className="mt-10 overflow-hidden rounded-3xl bg-gradient-to-br from-[#FFF0E1] to-[#FFE2C5] p-5 sm:p-7">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-[#FB7500] shadow-sm">
              <Gift size={25} />
            </div>

            <div className="flex-1">
              <div className="flex items-center gap-2">
                <Sparkles size={15} className="text-[#FB7500]" />

                <p className="text-xs font-bold uppercase tracking-wider text-[#FB7500]">
                  A little extra goodness
                </p>
              </div>

              <h2 className="mt-2 text-xl font-black text-[#03114C]">
                Love rewards? Become a member.
              </h2>

              <p className="mt-2 text-sm leading-6 text-gray-600">
                Register to access your loyalty wallet and earn points on
                eligible orders.
              </p>

              <button
                type="button"
                onClick={handleOpenAuth}
                className="mt-4 flex items-center gap-2 rounded-full bg-[#03114C] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#10266D]"
              >
                Login / Register
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </section>

        {/* FOOTER */}

        <footer className="mt-10 border-t border-gray-200 py-7 text-center">
          <div className="flex items-center justify-center">
            <SeatSipLogo variant="footer" />
          </div>

          <p className="mt-2 text-xs text-gray-500">
            Your table. Your menu. Your moment.
          </p>

          <div className="mt-4 flex items-center justify-center gap-4 text-[10px] text-gray-400">
            <span className="flex items-center gap-1">
              <ShieldCheck size={13} />
              Secure ordering
            </span>

            <span className="flex items-center gap-1">
              <Clock size={13} />
              Easy ordering
            </span>
          </div>
        </footer>
      </main>

      {/* GUEST SESSION ERROR */}

      {guestError && (
        <div className="fixed bottom-24 left-4 right-4 z-40 mx-auto max-w-md rounded-xl border border-red-200 bg-white p-4 shadow-lg">
          <div className="flex items-start gap-2 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <p>{guestError}</p>
          </div>
        </div>
      )}

      {/* FLOATING CART */}

      {cartItems.length > 0 && (
        <FloatingCartBar
          cartItems={cartItems}
          onViewCart={handleOpenCart}
        />
      )}

      {/* CART MODAL */}

      <Cart
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        cartItems={cartItems}
        setCartItems={(items) => {
          setCartItems(items);

          sessionStorage.setItem(
            CART_STORAGE_KEY,
            JSON.stringify(items)
          );
        }}
        navigationState={{
          ...buildNavigationState(),
          guest: true,
          ...(() => {
            try {
              const session = JSON.parse(
                sessionStorage.getItem(GUEST_SESSION_STORAGE_KEY) || "null"
              );

              return {
                guestSessionToken:
                  session?.guestSessionToken || "",
                guestSessionId:
                  session?.guestSessionId || "",
              };
            } catch {
              return {};
            }
          })(),
        }}
      />

      {/* LOGIN / REGISTER POPUP */}

      {authPopupOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#03114C]/70 p-3 backdrop-blur-sm"
          onClick={handleCloseAuth}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-popup-title"
            className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={handleCloseAuth}
              aria-label="Close login and registration popup"
              className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-700 transition hover:bg-gray-200"
            >
              <X size={21} />
            </button>

            <div className="pr-10">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF0E2] text-[#FB7500]">
                <UserRound size={25} />
              </div>

              <h2
                id="auth-popup-title"
                className="mt-4 text-xl font-black text-[#03114C]"
              >
                Welcome to SeatSip
              </h2>

              <p className="mt-2 text-sm leading-6 text-gray-500">
                Sign in or create an account to enjoy member benefits.
                You can close this window and continue ordering as a guest.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setAuthPopupOpen(false);

                navigate("/customer/access", {
                  state: buildNavigationState(),
                });
              }}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#03114C] py-3.5 text-sm font-bold text-white transition hover:bg-[#10266D]"
            >
              Continue to Login / Register
              <ArrowRight size={17} />
            </button>

            <button
              type="button"
              onClick={handleCloseAuth}
              className="mt-3 w-full py-2 text-sm font-semibold text-gray-500"
            >
              Continue browsing as guest
            </button>
          </div>
        </div>
      )}

      {/* GUEST SESSION LOADING OVERLAY */}

      {guestLoading && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-[#03114C]/40 backdrop-blur-sm">
          <div className="rounded-2xl bg-white px-7 py-6 text-center shadow-xl">
            <LoaderCircle
              size={30}
              className="mx-auto animate-spin text-[#FB7500]"
            />

            <p className="mt-3 text-sm font-bold text-[#03114C]">
              Preparing your order...
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
