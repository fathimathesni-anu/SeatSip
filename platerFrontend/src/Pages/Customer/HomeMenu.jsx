import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";

import {
  Search,
  Coffee,
  Utensils,
  Plus,
  Minus,
  Home,
  Star,
  ClipboardList,
  UserRound,
  X,
  ArrowRight,
  ShoppingBag,
  Sparkles,
  Sun,
  Sunset,
  Moon,
  MapPin,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  Gift,
  ShieldCheck,
  Clock,
  LogIn,
  Phone,
  RefreshCw,
} from "lucide-react";

import api from "../../services/api";
import Cart, { FloatingCartBar } from "./Cart";
import LoyaltyModal from "./LoyaltyModal";

// ========================================
// STORAGE KEYS
// ========================================

const CART_STORAGE_KEY = "platerCartItems";
const GUEST_SESSION_KEY = "platerGuestSession";
const CUSTOMER_TOKEN_KEY = "platerCustomerToken";
const CUSTOMER_DATA_KEY = "platerCustomer";

// ========================================
// MEAL SLOT TABS
// ========================================

const SCHEDULE_TABS = [
  { id: "Breakfast", label: "Breakfast", icon: Sun },
  { id: "Lunch", label: "Lunch", icon: Sunset },
  { id: "Dinner", label: "Dinner", icon: Moon },
];

// ========================================
// HELPERS
// ========================================

const formatPrice = (price) =>
  Number(price || 0).toFixed(0);

const getStoredCustomer = () => {
  try {
    return (
      JSON.parse(localStorage.getItem(CUSTOMER_DATA_KEY) || "null") ||
      JSON.parse(sessionStorage.getItem(CUSTOMER_DATA_KEY) || "null")
    );
  } catch {
    return null;
  }
};

const getStoredCustomerToken = () =>
  sessionStorage.getItem(CUSTOMER_TOKEN_KEY) ||
  localStorage.getItem(CUSTOMER_TOKEN_KEY) ||
  "";

const getStoredGuestSession = () => {
  try {
    return JSON.parse(
      sessionStorage.getItem(GUEST_SESSION_KEY) || "null"
    );
  } catch {
    return null;
  }
};

// ========================================
// NORMALIZE MEAL SLOTS
// ========================================

const normalizeScheduleSlot = (value = "") => {
  const normalized = String(value).trim().toLowerCase();

  if (
    ["morning", "breakfast", "brunch", "early morning"].includes(
      normalized
    )
  ) {
    return "Breakfast";
  }

  if (
    ["afternoon", "lunch", "midday"].includes(normalized)
  ) {
    return "Lunch";
  }

  if (
    ["evening", "dinner", "night", "supper"].includes(normalized)
  ) {
    return "Dinner";
  }

  return "";
};

// ========================================
// INFER LEGACY MEAL SLOT
// Used only when the API does not provide
// mealSlots or a legacy schedule field.
// ========================================

const inferScheduleSlot = (categoryName = "", productName = "") => {
  const text = `${categoryName} ${productName}`.toLowerCase();

  if (
    text.includes("breakfast") ||
    text.includes("croissant") ||
    text.includes("toast") ||
    text.includes("pancake") ||
    text.includes("morning")
  ) {
    return "Breakfast";
  }

  if (
    text.includes("lunch") ||
    text.includes("bowl") ||
    text.includes("sandwich") ||
    text.includes("meal") ||
    text.includes("afternoon")
  ) {
    return "Lunch";
  }

  if (
    text.includes("dinner") ||
    text.includes("evening") ||
    text.includes("night")
  ) {
    return "Dinner";
  }

  return "";
};

// ========================================
// PRODUCT EMOJI
// ========================================

const getProductEmoji = (category = "") => {
  const name = String(category).toLowerCase();

  if (name.includes("breakfast")) return "🥐";
  if (name.includes("snack")) return "🍟";
  if (name.includes("beverage") || name.includes("coffee")) return "☕";
  if (name.includes("dessert")) return "🍰";

  return "🍽️";
};

// ========================================
// MAP CUSTOMER MENU API DATA
// ========================================

const mapMenuProducts = (menuData, cafeId) => {
  const availableCategories = menuData
    .filter((category) =>
      (category.products || []).some(
        (product) => product.isAvailable !== false
      )
    )
    .map((category) => ({
      id: String(
        category._id ||
        category.categoryId ||
        category.categoryName ||
        category.name ||
        "Uncategorized"
      ),
      name:
        category.categoryName ||
        category.name ||
        "Uncategorized",
    }))
    .filter(
      (category, index, array) =>
        array.findIndex(
          (item) => item.id === category.id
        ) === index
    );

  const products = menuData.flatMap((category) =>
    (category.products || [])
      .filter((product) => product.isAvailable !== false)
      .map((product) => {
        const categoryName =
          category.categoryName ||
          category.name ||
          product.categoryName ||
          "Uncategorized";

        const categoryId =
          product.categoryId ||
          category._id ||
          category.categoryId ||
          "";

        // CRM supports multiple meal slots.
        const rawMealSlots = Array.isArray(product.mealSlots)
          ? product.mealSlots
          : [];

        const normalizedMealSlots = rawMealSlots
          .map((slot) => normalizeScheduleSlot(slot))
          .filter(Boolean);

        // Support older backend field names.
        const legacySchedule = normalizeScheduleSlot(
          product.scheduleSlot ||
            product.mealSchedule ||
            ""
        );

        // Fallback for older products that have no
        // mealSlots information.
        const inferredSchedule = inferScheduleSlot(
          categoryName,
          product.name
        );

        const mealSlots = [
          ...new Set(
            normalizedMealSlots.length
              ? normalizedMealSlots
              : legacySchedule
                ? [legacySchedule]
                : inferredSchedule
                  ? [inferredSchedule]
                  : []
          ),
        ];

        return {
          id: product._id,
          _id: product._id,
          productId: product._id,
          cafeId: product.cafeId || cafeId,

          categoryId: String(categoryId),
          name: product.name || "Unnamed Product",
          category: categoryName,

          mealSlots,
          scheduleSlot: mealSlots[0] || "",

          scheduleSource: normalizedMealSlots.length
            ? "CRM"
            : legacySchedule
              ? "API"
              : inferredSchedule
                ? "Inferred"
                : "Unspecified",

          description: product.description || "",
          price: Number(product.price) || 0,
          image: product.image || "",
          emoji: getProductEmoji(categoryName),
          isVeg: product.isVeg !== false,
          popular: Boolean(product.popular),
        };
      })
  );

  return {
    categories: [
      { id: "All", name: "All" },
      ...availableCategories,
    ],
    products,
  };
};

// ========================================
// DEFAULT CAFE HERO
// ========================================

const DEFAULT_CAFE_HERO = {
  enabled: false,
  imageUrl: "",
  heading: "",
  subtitle: "",
  buttonText: "Explore Menu",
};

// ========================================
// HOME MENU
// ========================================

export default function HomeMenu() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const routeState = location.state || {};

  // ========================================
  // IDENTITY: GUEST VS REGISTERED CUSTOMER
  // ========================================

  const explicitGuest =
    routeState.guest === true ||
    searchParams.get("guest") === "true";

  const customerToken = getStoredCustomerToken();

  const registeredCustomerData =
    routeState.loyaltyCustomer ||
    routeState.customer ||
    getStoredCustomer();

  const isRegisteredCustomer =
    !explicitGuest &&
    Boolean(customerToken) &&
    Boolean(registeredCustomerData);

  const isGuest = !isRegisteredCustomer;

  const savedRegisteredCustomer = useMemo(() => {
    if (!isRegisteredCustomer) return null;

    const customer = {
      ...registeredCustomerData,
      phone:
        routeState.phone ||
        registeredCustomerData.phone ||
        "",
      points: Number(
        registeredCustomerData.points ??
          registeredCustomerData.availablePoints ??
          registeredCustomerData.loyaltyPoints ??
          0
      ),
    };

    return customer;
  }, [
    isRegisteredCustomer,
    routeState.customer,
    routeState.loyaltyCustomer,
    routeState.phone,
  ]);

  // ========================================
  // CAFE AND TABLE INFORMATION
  // ========================================

  const savedGuestSession = getStoredGuestSession();

  const cafeId =
    routeState.cafeId ||
    searchParams.get("cafeId") ||
    (isGuest ? savedGuestSession?.cafeId : "") ||
    "";

  const cafeName =
    routeState.cafeName ||
    searchParams.get("cafeName") ||
    (isGuest ? savedGuestSession?.cafeName : "") ||
    "Your cafe";

  const tableNumber =
    routeState.tableNumber ||
    searchParams.get("table") ||
    (isGuest ? savedGuestSession?.tableNumber : "") ||
    "";

  const tableId =
    routeState.tableId ||
    (isGuest ? savedGuestSession?.tableId : "") ||
    "";

  const guestSessionToken =
    isGuest ? savedGuestSession?.guestSessionToken || "" : "";

  const guestSessionId =
    isGuest ? savedGuestSession?.guestSessionId || "" : "";

  const qrToken =
    routeState.qrToken ||
    (isGuest ? savedGuestSession?.qrToken : "") ||
    "";

  const [displayCafeName, setDisplayCafeName] = useState(cafeName);

  // ========================================
  // CART
  // ========================================

  const [cartItems, setCartItems] = useState(() => {
    if (Array.isArray(routeState.cartItems)) {
      return routeState.cartItems;
    }

    try {
      const saved = JSON.parse(
        sessionStorage.getItem(CART_STORAGE_KEY) || "[]"
      );

      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    sessionStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify(cartItems)
    );
  }, [cartItems]);

  // ========================================
  // LOYALTY AND CUSTOMER PROFILE
  // ========================================

  const [loyaltyCustomer, setLoyaltyCustomer] = useState(
    savedRegisteredCustomer
  );

  const [isLoyaltyOpen, setIsLoyaltyOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  useEffect(() => {
    if (!isRegisteredCustomer) {
      setLoyaltyCustomer(null);
      return;
    }

    setLoyaltyCustomer(savedRegisteredCustomer);
  }, [isRegisteredCustomer, savedRegisteredCustomer]);

  // ========================================
  // FETCH REGISTERED CUSTOMER WALLET
  // ========================================

  useEffect(() => {
    if (!isRegisteredCustomer || !customerToken) return;

    let isMounted = true;

    const fetchRegisteredWallet = async () => {
      try {
        const response = await api.get("/loyalty/wallet", {
          headers: {
            Authorization: `Bearer ${customerToken}`,
          },
        });

        if (
          !isMounted ||
          !response.data?.success ||
          !response.data?.data
        ) {
          return;
        }

        const walletData = response.data.data;

        const storedCustomer =
          savedRegisteredCustomer || getStoredCustomer() || {};

        const hydratedProfile = {
          ...storedCustomer,
          id: storedCustomer.id || walletData.customerId,
          name: storedCustomer.name || "Registered Member",
          phone:
            routeState.phone ||
            storedCustomer.phone ||
            "",
          points: Number(walletData.availablePoints || 0),
          totalEarned: Number(walletData.totalEarned || 0),
          totalRedeemed: Number(walletData.totalRedeemed || 0),
          walletId: walletData.walletId,
          token: customerToken,
        };

        if (!isMounted) return;

        setLoyaltyCustomer(hydratedProfile);

        localStorage.setItem(
          CUSTOMER_DATA_KEY,
          JSON.stringify(hydratedProfile)
        );

        sessionStorage.setItem(
          CUSTOMER_DATA_KEY,
          JSON.stringify(hydratedProfile)
        );
      } catch (error) {
        console.error("Customer wallet sync failed:", error);
      }
    };

    fetchRegisteredWallet();

    return () => {
      isMounted = false;
    };
  }, [
    isRegisteredCustomer,
    customerToken,
    savedRegisteredCustomer,
    routeState.phone,
  ]);

  // ========================================
  // PRODUCT POPUP
  // ========================================

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedQuantity, setSelectedQuantity] = useState(1);

  // ========================================
  // MENU API AND CAFE HERO
  // ========================================

  const [menuItems, setMenuItems] = useState([]);

  const [categories, setCategories] = useState([
    { id: "All", name: "All" },
  ]);

  const [cafeHero, setCafeHero] = useState(DEFAULT_CAFE_HERO);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ========================================
  // UI STATES
  // ========================================

  const [selectedSchedule, setSelectedSchedule] = useState("Breakfast");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("Menu");
  const [notice, setNotice] = useState("");

  // ========================================
  // NAVIGATION STATE
  // ========================================

  const navigationState = {
    cafeId,
    cafeName: displayCafeName,
    tableId,
    tableNumber,
    qrToken,
    guest: isGuest,
    registered: isRegisteredCustomer,
    guestSessionId: isGuest ? guestSessionId : "",
    guestSessionToken: isGuest ? guestSessionToken : "",
    customer: isRegisteredCustomer ? loyaltyCustomer : null,
    loyaltyCustomer: isRegisteredCustomer ? loyaltyCustomer : null,
    phone: isRegisteredCustomer
      ? routeState.phone || loyaltyCustomer?.phone || ""
      : "",
  };

  // ========================================
  // APPLY CAFE DATA
  // ========================================

  const applyCafeData = (cafeData = {}) => {
    if (cafeData.cafeName) {
      setDisplayCafeName(cafeData.cafeName);
    }

    const heroData = cafeData.hero || {};

    setCafeHero({
      enabled: heroData.enabled === true,
      imageUrl: heroData.imageUrl || "",
      heading: heroData.heading || "",
      subtitle: heroData.subtitle || "",
      buttonText: heroData.buttonText || "Explore Menu",
    });
  };

  // ========================================
  // APPLY MENU DATA
  // ========================================

  const applyMenuData = (menuData, currentCafeId) => {
    const mappedMenu = mapMenuProducts(menuData, currentCafeId);

    setCategories(mappedMenu.categories);
    setMenuItems(mappedMenu.products);

    // Keep the selected category valid after refreshing
    // or when CRM changes the available categories.
    setSelectedCategory((previous) => {
      const categoryExists = mappedMenu.categories.some(
        (category) => category.id === previous
      );

      return categoryExists ? previous : "All";
    });
  };

  // ========================================
  // LOAD CAFE MENU
  // ========================================

  useEffect(() => {
    let isMounted = true;

    const fetchCustomerMenu = async () => {
      if (!cafeId) {
        setError(
          "Cafe information is missing. Please scan the QR code displayed on your table again."
        );
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const response = await api.get(`/menu/${cafeId}`);

        if (!response.data?.success) {
          throw new Error(
            response.data?.message || "Unable to load menu."
          );
        }

        if (!isMounted) return;

        const menuData = response.data.menu || [];
        const cafeData = response.data.cafe || {};

        applyCafeData(cafeData);
        applyMenuData(menuData, cafeId);
      } catch (err) {
        console.error("Customer menu API error:", err);

        if (isMounted) {
          setError(
            err.response?.data?.message ||
              err.message ||
              "Unable to load the menu. Please try again."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchCustomerMenu();

    return () => {
      isMounted = false;
    };
  }, [cafeId]);

  // ========================================
  // CART TOTALS
  // ========================================

  const cartCount = cartItems.reduce(
    (total, item) =>
      total + Number(item.quantity || 0),
    0
  );

  const cartSubtotal = cartItems.reduce(
    (total, item) =>
      total +
      Number(item.unitPrice ?? item.price ?? 0) *
        Number(item.quantity || 0),
    0
  );

  // ========================================
  // MEAL SLOT, CATEGORY AND SEARCH FILTER
  // ========================================

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();

    return menuItems.filter((item) => {
      // Products with no meal slots are available
      // under every meal-slot filter.
      const matchesSchedule =
        !item.mealSlots?.length ||
        item.mealSlots.includes(selectedSchedule);

      // Category filter uses the actual category ID.
      const matchesCategory =
        selectedCategory === "All" ||
        String(item.categoryId) === String(selectedCategory);

      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query);

      return (
        matchesSchedule &&
        matchesCategory &&
        matchesSearch
      );
    });
  }, [
    menuItems,
    selectedSchedule,
    selectedCategory,
    search,
  ]);

  // ========================================
  // POPULAR ITEMS
  // ========================================

  const popularItems = useMemo(
    () =>
      menuItems
        .filter((item) => item.popular)
        .slice(0, 4),
    [menuItems]
  );

  // ========================================
  // NOTIFICATION
  // ========================================

  const showTempNotice = (message) => {
    setNotice(message);

    window.setTimeout(() => {
      setNotice((previous) =>
        previous === message ? "" : previous
      );
    }, 2500);
  };

  // ========================================
  // PRODUCT POPUP
  // ========================================

  const openProduct = (product) => {
    setSelectedProduct(product);
    setSelectedQuantity(1);
  };

  const closeProductPopup = () => {
    setSelectedProduct(null);
    setSelectedQuantity(1);
  };

  // ========================================
  // ADD TO CART
  // ========================================

  const handleAddToCart = (
    itemToAdd = selectedProduct,
    quantityToAdd = selectedQuantity,
    options = {}
  ) => {
    if (!itemToAdd) return;

    const {
      openDrawer = false,
      showAddedToast = false,
    } = options;

    const productId =
      itemToAdd.productId ||
      itemToAdd._id ||
      itemToAdd.id;

    const unitPrice = Number(itemToAdd.price) || 0;

    setCartItems((previous) => {
      const existingItem = previous.find(
        (item) =>
          String(
            item.productId || item._id || item.id
          ) === String(productId) &&
          (item.selectedSize || "Regular") === "Regular" &&
          (!item.addons || item.addons.length === 0)
      );

      if (existingItem) {
        return previous.map((item) => {
          if (
            item.cartItemId !== existingItem.cartItemId
          ) {
            return item;
          }

          const quantity = Math.min(
            Number(item.quantity || 0) + quantityToAdd,
            50
          );

          return {
            ...item,
            quantity,
            totalPrice: unitPrice * quantity,
          };
        });
      }

      return [
        ...previous,
        {
          ...itemToAdd,
          id: productId,
          _id: productId,
          productId,
          cartItemId: `${productId}-${Date.now()}`,
          selectedSize: "Regular",
          quantity: quantityToAdd,
          unitPrice,
          totalPrice: unitPrice * quantityToAdd,
          addons: [],
          instructions: "",
        },
      ];
    });

    closeProductPopup();

    if (openDrawer) {
      setIsCartOpen(true);
    } else if (showAddedToast) {
      showTempNotice(`Added ${itemToAdd.name} to your order`);
    }
  };

  // ========================================
  // AUTHENTICATION
  // ========================================

  const handleOpenAuth = () => {
    navigate("/customer/access", {
      state: {
        ...navigationState,
        cartItems,
        returnToCart: cartItems.length > 0,
      },
    });
  };

  // ========================================
  // LOYALTY
  // ========================================

  const handleOpenLoyalty = () => {
    if (!isRegisteredCustomer) {
      showTempNotice(
        "Sign in or register to access your loyalty wallet."
      );
      handleOpenAuth();
      return;
    }

    setIsLoyaltyOpen(true);
  };

  // ========================================
  // PROFILE
  // ========================================

  const handleOpenProfile = () => {
    setActiveTab("Profile");
    setIsProfileOpen(true);
  };

  // ========================================
  // BOTTOM NAVIGATION
  // ========================================

  const handleNavigation = (tabName) => {
    setActiveTab(tabName);

    if (tabName === "Menu") {
      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
      return;
    }

    if (tabName === "Loyalty") {
      handleOpenLoyalty();
      return;
    }

    if (tabName === "Orders") {
      navigate("/customer/order-tracking", {
        state: navigationState,
      });
      return;
    }

    if (tabName === "Profile") {
      handleOpenProfile();
    }
  };

  // ========================================
  // CART
  // ========================================

  const openCart = () => {
    setIsCartOpen(true);
  };

  // ========================================
  // RETRY MENU
  // ========================================

  const handleRetry = async () => {
    if (!cafeId) {
      navigate("/customer/qr-landing");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await api.get(`/menu/${cafeId}`);

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Unable to load menu."
        );
      }

      const menuData = response.data.menu || [];
      const cafeData = response.data.cafe || {};

      applyCafeData(cafeData);
      applyMenuData(menuData, cafeId);
    } catch (err) {
      console.error("Menu retry error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load menu."
      );
    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // PROFILE MODAL
  // ========================================

  const renderProfileModal = () => {
    if (!isProfileOpen) return null;

    return (
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-[#03114C]/65 p-4 backdrop-blur-sm"
        onClick={() => setIsProfileOpen(false)}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-title"
          onClick={(event) => event.stopPropagation()}
          className="w-full max-w-sm overflow-hidden rounded-[28px] bg-white shadow-2xl"
        >
          <div className="relative overflow-hidden bg-[#03114C] px-6 pb-7 pt-6 text-white">
            <button
              type="button"
              onClick={() => setIsProfileOpen(false)}
              aria-label="Close profile"
              className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
            >
              <X size={18} />
            </button>

            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-[#FFECD8]">
              <UserRound size={28} />
            </div>

            <p className="mt-4 text-xs font-semibold uppercase tracking-[2px] text-orange-200">
              Your account
            </p>

            <h2
              id="profile-title"
              className="mt-1 text-2xl font-black"
            >
              {isRegisteredCustomer
                ? loyaltyCustomer?.name || "Member"
                : "Welcome to SeatSip"}
            </h2>

            <p className="mt-1 text-sm text-blue-100">
              {isRegisteredCustomer
                ? "Your SeatSip member profile"
                : "Enjoy your cafe experience"}
            </p>
          </div>

          <div className="space-y-3 p-5">
            {isRegisteredCustomer ? (
              <>
                <div className="flex items-center gap-3 rounded-2xl bg-[#F5F7FB] p-4">
                  <Phone size={19} className="text-[#FB7500]" />
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
                      Mobile number
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-[#03114C]">
                      {loyaltyCustomer?.phone || "Not available"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-2xl border border-orange-100 bg-[#FFF8F1] p-4">
                  <div className="flex items-center gap-2">
                    <Gift size={20} className="text-[#FB7500]" />
                    <div>
                      <p className="text-xs font-bold text-[#03114C]">
                        Loyalty wallet
                      </p>
                      <p className="text-[10px] text-gray-500">
                        Available reward points
                      </p>
                    </div>
                  </div>

                  <span className="text-lg font-black text-[#FB7500]">
                    {Number(loyaltyCustomer?.points || 0)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setIsProfileOpen(false);
                    handleOpenLoyalty();
                  }}
                  className="flex w-full items-center justify-between rounded-xl bg-[#03114C] px-4 py-3.5 text-sm font-bold text-white hover:bg-[#10266D]"
                >
                  View loyalty wallet
                  <ArrowRight size={17} />
                </button>
              </>
            ) : (
              <>
                <p className="text-sm leading-6 text-gray-600">
                  You are currently enjoying SeatSip as a guest.
                  You can continue browsing the menu and placing orders
                  without creating an account.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setIsProfileOpen(false);
                    handleOpenAuth();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FB7500] px-4 py-3.5 text-sm font-bold text-white hover:bg-orange-600"
                >
                  <LogIn size={17} />
                  Login / Register
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setIsProfileOpen(false)}
              className="w-full py-2 text-sm font-semibold text-gray-500 hover:text-[#03114C]"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  };

  // ========================================
  // LOADING SCREEN
  // ========================================

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#EDF2FA] px-5">
        <div className="w-full max-w-sm rounded-[32px] bg-white p-9 text-center shadow-xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#03114C] text-[#FFECD8]">
            <Coffee size={32} />
          </div>

          <LoaderCircle
            size={29}
            className="mx-auto mt-6 animate-spin text-[#FB7500]"
          />

          <h2 className="mt-4 text-xl font-black text-[#03114C]">
            Preparing your table
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Loading your cafe menu and favourites...
          </p>
        </div>
      </div>
    );
  }

  // ========================================
  // CAFE ERROR
  // ========================================

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#EDF2FA] p-5">
        <div className="w-full max-w-sm rounded-[28px] bg-white p-8 text-center shadow-xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <AlertCircle size={30} />
          </div>

          <h2 className="mt-5 text-xl font-black text-[#03114C]">
            Unable to load your menu
          </h2>

          <p className="mt-3 text-sm leading-6 text-gray-600">
            {error}
          </p>

          <button
            type="button"
            onClick={handleRetry}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#03114C] py-3.5 text-sm font-bold text-white hover:bg-[#10266D]"
          >
            <RefreshCw size={17} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // ========================================
  // MAIN SCREEN
  // ========================================

  return (
    <div className="min-h-screen bg-[#F7F7F5] pb-36">
      {/* HEADER */}

      <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#03114C] text-[#FFECD8] shadow-sm">
              <Coffee size={21} />
            </div>

            <div>
              <h1 className="text-xl font-black tracking-[1px] text-[#03114C]">
                Seat<span className="text-[#FB7500]">Sip</span>
              </h1>

              <p className="max-w-[180px] truncate text-[10px] font-medium text-gray-500">
                {displayCafeName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenAuth}
              className="flex items-center gap-1.5 rounded-full border border-gray-200 px-3 py-2 text-xs font-bold text-[#03114C] transition hover:border-[#FB7500] hover:bg-orange-50"
            >
              <UserRound size={15} />
              <span>
                {isRegisteredCustomer ? "Member" : "Login"}
              </span>
            </button>

            <button
              type="button"
              onClick={openCart}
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
        {/* ADMIN-CONTROLLED CAFE HERO */}

        {cafeHero.enabled && (
          <section className="relative mt-5 min-h-[330px] overflow-hidden rounded-[28px] bg-[#03114C] shadow-lg sm:mt-7 sm:min-h-[390px]">
            {cafeHero.imageUrl ? (
              <img
                src={cafeHero.imageUrl}
                alt={cafeHero.heading || displayCafeName}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-[#1B316F] via-[#03114C] to-[#080D25]" />
            )}

            <div className="absolute inset-0 bg-gradient-to-r from-[#03114C]/95 via-[#03114C]/75 to-[#03114C]/20" />

            <div className="relative flex min-h-[330px] flex-col justify-center px-6 py-9 text-white sm:min-h-[390px] sm:px-12">
              <div className="mb-5 flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-blue-50 backdrop-blur">
                <CheckCircle2 size={15} className="text-emerald-300" />
                Table {tableNumber || "Verified"}
              </div>

              <p className="text-xs font-bold uppercase tracking-[3px] text-[#FFB36F]">
                Welcome to
              </p>

              <h2 className="mt-3 max-w-xl text-4xl font-black leading-tight sm:text-5xl">
                {cafeHero.heading || displayCafeName}
              </h2>

              {cafeHero.subtitle && (
                <p className="mt-4 max-w-md text-sm leading-6 text-blue-100 sm:text-base">
                  {cafeHero.subtitle}
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    document
                      .getElementById("menu-section")
                      ?.scrollIntoView({ behavior: "smooth" })
                  }
                  className="flex items-center gap-2 rounded-full bg-[#FB7500] px-6 py-3.5 text-sm font-extrabold text-white shadow-lg transition hover:bg-orange-600"
                >
                  {cafeHero.buttonText || "Explore Menu"}
                  <ArrowRight size={17} />
                </button>

                <div className="flex items-center gap-1.5 text-xs text-blue-100">
                  <MapPin size={15} />
                  {tableNumber
                    ? `Table ${tableNumber}`
                    : "Dine-in"}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* TABLE INFORMATION */}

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
                Table No. {tableNumber || "—"}
              </p>
            </div>
          </div>

          <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-[10px] font-bold text-emerald-700">
            <CheckCircle2 size={13} />
            Connected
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

              <Sparkles size={23} className="text-[#FB7500]" />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {popularItems.map((product) => (
                <article
                  key={product._id}
                  className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <button
                    type="button"
                    onClick={() => openProduct(product)}
                    className="relative block aspect-[4/3] w-full overflow-hidden bg-[#FFECD8] text-left"
                  >
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-4xl">
                        {product.emoji}
                      </div>
                    )}

                    <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2 py-1 text-[9px] font-bold text-[#FB7500]">
                      <Star size={10} className="mr-1 inline" />
                      Popular
                    </span>
                  </button>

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
                        onClick={() =>
                          handleAddToCart(product, 1, {
                            showAddedToast: true,
                          })
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FB7500] text-white transition hover:bg-orange-600"
                        aria-label={`Add ${product.name} to cart`}
                      >
                        <Plus size={18} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* MENU */}

        <section
          id="menu-section"
          className="mt-10 scroll-mt-24"
        >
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

          {/* MEAL SLOT FILTER */}

          <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-[#EDF2FA] p-1.5">
            {SCHEDULE_TABS.map((slot) => {
              const Icon = slot.icon;
              const selected = selectedSchedule === slot.id;

              return (
                <button
                  type="button"
                  key={slot.id}
                  onClick={() => setSelectedSchedule(slot.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-3 text-xs font-bold transition ${
                    selected
                      ? "bg-[#03114C] text-white shadow-md"
                      : "text-gray-500 hover:bg-white"
                  }`}
                >
                  <Icon
                    size={15}
                    className={
                      selected ? "text-[#FFB36F]" : "text-gray-400"
                    }
                  />
                  {slot.label}
                </button>
              );
            })}
          </div>

          {/* SEARCH */}

          <div className="mt-4 flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm">
            <Search size={19} className="shrink-0 text-gray-400" />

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

          {/* DYNAMIC CATEGORY FILTER */}

          <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => setSelectedCategory(category.id)}
                className={`shrink-0 rounded-full px-4 py-2.5 text-xs font-bold transition ${
                  selectedCategory === category.id
                    ? "bg-[#FB7500] text-white shadow-sm"
                    : "border border-gray-200 bg-white text-gray-600 hover:border-[#FB7500]"
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>

          {/* MENU COUNT */}

          <div className="mt-3 flex items-center justify-between">
            <p className="text-xs font-semibold text-gray-500">
              {selectedSchedule} selection
            </p>

            <p className="text-xs font-bold text-[#03114C]">
              {filteredItems.length} items
            </p>
          </div>

          {/* PRODUCT GRID */}

          {filteredItems.length > 0 ? (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {filteredItems.map((product) => (
                <article
                  key={product._id}
                  className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <button
                    type="button"
                    onClick={() => openProduct(product)}
                    className="relative block aspect-[4/3] w-full overflow-hidden bg-[#FFECD8] text-left"
                  >
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-4xl">
                        {product.emoji}
                      </div>
                    )}

                    <span
                      title={
                        product.isVeg
                          ? "Vegetarian"
                          : "Non-vegetarian"
                      }
                      className={`absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded border bg-white ${
                        product.isVeg
                          ? "border-green-600"
                          : "border-red-600"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          product.isVeg
                            ? "bg-green-600"
                            : "bg-red-600"
                        }`}
                      />
                    </span>

                    {product.popular && (
                      <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2 py-1 text-[9px] font-bold text-[#FB7500]">
                        Popular
                      </span>
                    )}
                  </button>

                  <div className="p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-[#FB7500]">
                      {product.category}
                    </p>

                    <h3 className="mt-1 line-clamp-1 text-sm font-extrabold text-[#03114C]">
                      {product.name}
                    </h3>

                    <p className="mt-1 line-clamp-2 min-h-8 text-[10px] leading-4 text-gray-500">
                      {product.description ||
                        `Freshly prepared ${product.category.toLowerCase()}.`}
                    </p>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-sm font-black text-[#03114C]">
                        {formatPrice(product.price)}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          handleAddToCart(product, 1, {
                            showAddedToast: true,
                          })
                        }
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
          ) : (
            <div className="mt-5 rounded-2xl border border-gray-100 bg-white px-5 py-12 text-center">
              <Coffee
                size={38}
                className="mx-auto text-[#FB7500]/50"
              />

              <h3 className="mt-3 text-base font-bold text-[#03114C]">
                No dishes found
              </h3>

              <p className="mt-1 text-xs leading-5 text-gray-500">
                Try another meal slot, category or search term.
              </p>

              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("All");
                  setSearch("");
                }}
                className="mt-4 text-xs font-bold text-[#FB7500]"
              >
                Clear filters
              </button>
            </div>
          )}
        </section>

        {/* REGISTERED CUSTOMER REWARDS */}

        {isRegisteredCustomer && (
          <section className="mt-10 overflow-hidden rounded-3xl bg-gradient-to-br from-[#03114C] to-[#182D68] p-5 text-white shadow-lg sm:p-7">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-[#FFB36F]">
                <Gift size={25} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-wider text-orange-200">
                  Your member rewards
                </p>

                <h2 className="mt-2 text-xl font-black">
                  Hello, {loyaltyCustomer?.name || "Member"}!
                </h2>

                <p className="mt-2 text-sm leading-6 text-blue-100">
                  Your loyalty wallet is linked to your registered
                  mobile number.
                </p>

                <div className="mt-4 flex items-center justify-between rounded-2xl border border-white/10 bg-white/10 px-4 py-3">
                  <span className="text-xs font-semibold text-blue-100">
                    Available points
                  </span>

                  <span className="text-2xl font-black text-[#FFB36F]">
                    {Number(loyaltyCustomer?.points || 0)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleOpenLoyalty}
                  className="mt-4 flex items-center gap-2 rounded-full bg-[#FB7500] px-5 py-3 text-xs font-bold text-white hover:bg-orange-600"
                >
                  View my rewards
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          </section>
        )}

        {/* GUEST ORDERING INFORMATION */}

        {isGuest && (
          <section className="mt-10 overflow-hidden rounded-3xl border border-orange-100 bg-gradient-to-br from-[#FFF8F1] to-[#FFECD8] p-5 sm:p-7">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-[#FB7500] shadow-sm">
                <ShoppingBag size={24} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-wider text-[#FB7500]">
                  Guest ordering
                </p>

                <h2 className="mt-2 text-xl font-black text-[#03114C]">
                  Enjoy your meal!
                </h2>

                <p className="mt-2 text-sm leading-6 text-gray-600">
                  You are ordering as a guest. Browse the menu,
                  add your favourite dishes, and place your order
                  directly from your table.
                </p>

                <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-[#03114C]">
                  <CheckCircle2 size={16} className="text-emerald-600" />
                  No registration required to order.
                </div>
              </div>
            </div>
          </section>
        )}

        {/* FOOTER */}

        <footer className="mt-10 border-t border-gray-200 py-7 text-center">
          <h2 className="text-xl font-black tracking-[1px] text-[#03114C]">
            Seat<span className="text-[#FB7500]">Sip</span>
          </h2>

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

      {/* PRODUCT SELECTION POPUP */}

      {selectedProduct && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#03114C]/65 px-4 py-6 backdrop-blur-sm"
          onClick={closeProductPopup}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Select ${selectedProduct.name}`}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-[28px] bg-white shadow-2xl"
          >
            <div className="relative flex h-52 items-center justify-center overflow-hidden bg-[#FFECD8]">
              {selectedProduct.image ? (
                <img
                  src={selectedProduct.image}
                  alt={selectedProduct.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-6xl">
                  {selectedProduct.emoji || "🍽️"}
                </span>
              )}

              <button
                type="button"
                onClick={closeProductPopup}
                aria-label="Close product popup"
                className="absolute right-3 top-3 rounded-full bg-white/95 p-2 text-[#03114C] shadow"
              >
                <X size={19} />
              </button>
            </div>

            <div className="p-5 sm:p-6">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#FB7500]">
                {selectedProduct.category}
              </p>

              <h2 className="mt-1 text-xl font-black text-[#03114C]">
                {selectedProduct.name}
              </h2>

              {selectedProduct.description && (
                <p className="mt-2 text-sm leading-6 text-gray-500">
                  {selectedProduct.description}
                </p>
              )}

              <div className="mt-4 flex items-center justify-between">
                <span className="text-lg font-black text-[#03114C]">
                  {formatPrice(selectedProduct.price)}
                </span>

                <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
                  <CheckCircle2 size={13} />
                  Available
                </span>
              </div>

              <div className="mt-5 flex items-center justify-between rounded-xl bg-[#EDF2FA] px-4 py-3">
                <span className="text-sm font-bold text-[#03114C]">
                  Quantity
                </span>

                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedQuantity((previous) =>
                        Math.max(1, previous - 1)
                      )
                    }
                    disabled={selectedQuantity <= 1}
                    className="rounded-lg bg-white p-2 text-[#03114C] shadow-sm disabled:opacity-40"
                    aria-label="Decrease quantity"
                  >
                    <Minus size={16} />
                  </button>

                  <span className="min-w-5 text-center text-sm font-black text-[#03114C]">
                    {selectedQuantity}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setSelectedQuantity((previous) =>
                        Math.min(50, previous + 1)
                      )
                    }
                    disabled={selectedQuantity >= 50}
                    className="rounded-lg bg-white p-2 text-[#FB7500] shadow-sm disabled:opacity-40"
                    aria-label="Increase quantity"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  handleAddToCart(
                    selectedProduct,
                    selectedQuantity,
                    { openDrawer: true }
                  )
                }
                className="mt-5 flex w-full items-center justify-between rounded-xl bg-[#FB7500] px-4 py-4 text-sm font-bold text-white shadow-md transition hover:bg-orange-600"
              >
                <span className="flex items-center gap-2">
                  <ShoppingBag size={18} />
                  Add to Cart
                </span>

                <span className="flex items-center gap-2">
                  {formatPrice(
                    Number(selectedProduct.price) *
                      selectedQuantity
                  )}
                  <ArrowRight size={17} />
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CART BAR */}

      {cartItems.length > 0 && (
        <FloatingCartBar
          cartItems={cartItems}
          onViewCart={openCart}
        />
      )}

      {/* CART MODAL */}

      <Cart
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        setCartItems={setCartItems}
        navigationState={{
          ...navigationState,
          guest: isGuest,
          registered: isRegisteredCustomer,
          guestSessionToken: isGuest
            ? guestSessionToken
            : "",
          guestSessionId: isGuest
            ? guestSessionId
            : "",
        }}
        loyaltyCustomer={
          isRegisteredCustomer ? loyaltyCustomer : null
        }
        onOpenLoyalty={() => {
          setIsCartOpen(false);
          handleOpenLoyalty();
        }}
      />

      {/* LOYALTY MODAL */}

      {isRegisteredCustomer && (
        <LoyaltyModal
          isOpen={isLoyaltyOpen}
          onClose={() => setIsLoyaltyOpen(false)}
          onContinueAsGuest={() => setIsLoyaltyOpen(false)}
          onSelectCustomer={(profile) => {
            setLoyaltyCustomer(profile);

            showTempNotice(
              `${profile.name}: ${profile.points} points`
            );
          }}
          initialCustomer={loyaltyCustomer}
          initialPhone={
            routeState.phone || loyaltyCustomer?.phone || ""
          }
          cafeId={cafeId}
          cafeName={displayCafeName}
          tableNumber={tableNumber}
          estimatedPoints={Math.max(
            0,
            Math.floor(cartSubtotal / 10)
          )}
        />
      )}

      {/* PROFILE MODAL */}

      {renderProfileModal()}

      {/* NOTICE */}

      {notice && (
        <div className="fixed bottom-32 left-1/2 z-[120] -translate-x-1/2 rounded-xl bg-[#03114C] px-4 py-3 text-center text-xs font-semibold text-white shadow-xl">
          {notice}
        </div>
      )}

      {/* BOTTOM NAVIGATION */}

      <nav className="fixed bottom-0 left-1/2 z-40 flex w-full max-w-6xl -translate-x-1/2 justify-around border-t border-gray-200 bg-white/95 px-2 py-2.5 shadow-[0_-5px_20px_rgba(3,17,76,0.06)] backdrop-blur-xl">
        {[
          { name: "Menu", icon: Home },
          ...(isRegisteredCustomer
            ? [{ name: "Loyalty", icon: Star }]
            : []),
          { name: "Orders", icon: ClipboardList },
          { name: "Profile", icon: UserRound },
        ].map((tab) => {
          const Icon = tab.icon;
          const selected = activeTab === tab.name;

          return (
            <button
              type="button"
              key={tab.name}
              onClick={() => handleNavigation(tab.name)}
              className={`flex min-w-16 flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[10px] transition ${
                selected
                  ? "font-bold text-[#FB7500]"
                  : "font-medium text-gray-400 hover:text-[#03114C]"
              }`}
            >
              <Icon size={19} />
              <span>{tab.name}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}