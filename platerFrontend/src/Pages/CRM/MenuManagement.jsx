import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";

import {
  UtensilsCrossed,
  Tags,
  Search,
  ExternalLink,
  Plus,
  Pencil,
  Trash2,
  Sunrise,
  Sun,
  Sunset,
  X,
  Menu as MenuIcon,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  ImagePlus,
  Upload,
  CheckCircle2,
  Power,
  Coffee,
  Package,
  PackageCheck,
  PackageX,
  ChevronRight,
  Image as ImageIcon,
} from "lucide-react";

import CRMSidebar from "../../Components/CRM/CRMSidebar";
import api from "../../services/api";

// ========================================
// CONSTANTS
// ========================================

const MEAL_FILTERS = [
  { id: "All", label: "All", icon: null },
  { id: "Breakfast", label: "Breakfast", icon: Sunrise },
  { id: "Lunch", label: "Lunch", icon: Sun },
  { id: "Dinner", label: "Dinner", icon: Sunset },
];

const MEAL_SLOTS = ["Breakfast", "Lunch", "Dinner"];

const DEFAULT_IMAGE =
  "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=700&q=80";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const EMPTY_PRODUCT_FORM = {
  name: "",
  description: "",
  price: "",
  categoryId: "",
  mealSlots: ["Breakfast"],
  isAvailable: true,
};

const EMPTY_CATEGORY_FORM = {
  name: "",
  description: "",
};

const getValidImageUrl = (value) => {
  if (typeof value !== "string" || !value.trim()) return "";

  try {
    const url = new URL(value.trim());

    return ["http:", "https:"].includes(url.protocol)
      ? value.trim()
      : "";
  } catch {
    return "";
  }
};

// ========================================
// CATEGORY NORMALIZATION
// ========================================

const normalizeCategory = (category) => ({
  ...category,
  _id: category._id || category.id,
  name: category.name || category.categoryName || "",
  description: category.description || "",
  isActive: category.isActive !== false,
});

// ========================================
// MEAL SLOT NORMALIZATION
// ========================================

const normalizeMealSlots = (value) => {
  let slots = value;

  if (typeof slots === "string") {
    try {
      slots = JSON.parse(slots);
    } catch {
      slots = [slots];
    }
  }

  if (!Array.isArray(slots)) {
    return [];
  }

  return [
    ...new Set(
      slots.filter((slot) => MEAL_SLOTS.includes(slot))
    ),
  ];
};

// ========================================
// REUSABLE SUMMARY CARD
// ========================================

function SummaryCard({
  label,
  value,
  description,
  icon: Icon,
  iconClass,
  valueClass,
}) {
  return (
    <div className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_14px_rgba(3,17,76,0.035)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_12px_30px_rgba(3,17,76,0.08)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-slate-500">
            {label}
          </p>

          <p
            className={`mt-3 text-3xl font-extrabold tracking-tight ${
              valueClass || "text-[#03114C]"
            }`}
          >
            {value}
          </p>

          <p className="mt-1.5 text-[11px] text-slate-400">
            {description}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${iconClass}`}
        >
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

// ========================================
// MAIN COMPONENT
// ========================================

export default function MenuManagement() {
  const navigate = useNavigate();

  // SHARED STATE

  const [selectedCafe, setSelectedCafe] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("items");

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // MENU ITEM STATE

  const [items, setItems] = useState([]);
  const [activeCategories, setActiveCategories] = useState([]);

  const [loadingMenu, setLoadingMenu] = useState(true);
  const [savingProduct, setSavingProduct] = useState(false);
  const [updatingProductId, setUpdatingProductId] = useState(null);

  const [menuSearch, setMenuSearch] = useState("");
  const [selectedMeal, setSelectedMeal] = useState("All");

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT_FORM);

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  // CATEGORY STATE

  const [categories, setCategories] = useState([]);

  const [loadingCategories, setLoadingCategories] = useState(true);
  const [savingCategory, setSavingCategory] = useState(false);
  const [updatingCategoryId, setUpdatingCategoryId] = useState(null);

  const [categorySearch, setCategorySearch] = useState("");
  const [categoryStatusFilter, setCategoryStatusFilter] = useState("All");

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [categoryForm, setCategoryForm] = useState(EMPTY_CATEGORY_FORM);

  // ========================================
  // AUTH CONFIG
  // ========================================

  const getAuthConfig = useCallback(() => {
    const token = sessionStorage.getItem("platerCRMToken");

    return {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    };
  }, []);

  // ========================================
  // LOAD ASSIGNED CAFE
  // ========================================

  useEffect(() => {
    try {
      const storedCafes = JSON.parse(
        sessionStorage.getItem("platerCRMAssignedCafes") || "[]"
      );

      if (!Array.isArray(storedCafes) || storedCafes.length === 0) {
        setError("No assigned cafe found. Please log in again.");
        setLoadingMenu(false);
        setLoadingCategories(false);
        return;
      }

      const cafe = storedCafes[0];

      const cafeId =
        typeof cafe.cafeId === "object"
          ? cafe.cafeId?._id
          : cafe.cafeId;

      if (!cafeId) {
        setError("Assigned cafe information is unavailable.");
        setLoadingMenu(false);
        setLoadingCategories(false);
        return;
      }

      setSelectedCafe({
        cafeId,
        cafeName: cafe.cafeName || "Cafe",
      });
    } catch (err) {
      console.error("Assigned Cafe Error:", err);
      setError("Unable to load assigned cafe information.");
      setLoadingMenu(false);
      setLoadingCategories(false);
    }
  }, []);

  // ========================================
  // FETCH MENU ITEMS
  // ========================================

  const fetchMenu = useCallback(async () => {
    if (!selectedCafe?.cafeId) return;

    try {
      setLoadingMenu(true);

      const response = await api.get(
        `/crm/menu?cafeId=${selectedCafe.cafeId}`,
        getAuthConfig()
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Unable to load menu items."
        );
      }

      const fetchedCategories = (
        Array.isArray(response.data.categories)
          ? response.data.categories
          : []
      ).map(normalizeCategory);

      const fetchedProducts = Array.isArray(response.data.products)
        ? response.data.products
        : [];

      // Keep only active categories in the product dropdown.
      setActiveCategories(
        fetchedCategories.filter((category) => category.isActive)
      );

      const formattedItems = fetchedProducts.map((product) => {
        const populatedCategory =
          product.categoryId &&
          typeof product.categoryId === "object"
            ? product.categoryId
            : null;

        const categoryId =
          populatedCategory?._id ||
          product.categoryId ||
          "";

        const matchedCategory = fetchedCategories.find(
          (category) =>
            String(category._id) === String(categoryId)
        );

        return {
          id: product._id,
          name: product.name || "",
          description: product.description || "",
          price: Number(product.price) || 0,

          image: getValidImageUrl(product.image),

          categoryId,

          categoryName:
            populatedCategory?.name ||
            populatedCategory?.categoryName ||
            matchedCategory?.name ||
            "Uncategorized",

          mealSlots: normalizeMealSlots(product.mealSlots),

          inStock: product.isAvailable !== false,
        };
      });

      setItems(formattedItems);
    } catch (err) {
      console.error("Fetch CRM Menu Error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load menu items."
      );
    } finally {
      setLoadingMenu(false);
    }
  }, [selectedCafe, getAuthConfig]);

  // ========================================
  // FETCH CATEGORIES
  // ========================================

  const fetchCategories = useCallback(async () => {
    if (!selectedCafe?.cafeId) return;

    try {
      setLoadingCategories(true);

      const response = await api.get(
        `/crm/categories?cafeId=${selectedCafe.cafeId}`,
        getAuthConfig()
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Unable to load categories."
        );
      }

      const fetchedCategories = Array.isArray(
        response.data.categories
      )
        ? response.data.categories
        : [];

      setCategories(
        fetchedCategories.map(normalizeCategory)
      );

      setActiveCategories(
        fetchedCategories
          .map(normalizeCategory)
          .filter((category) => category.isActive)
      );
    } catch (err) {
      console.error("Fetch Categories Error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load categories."
      );
    } finally {
      setLoadingCategories(false);
    }
  }, [selectedCafe, getAuthConfig]);

  // ========================================
  // INITIAL DATA LOADING
  // ========================================

  useEffect(() => {
    if (selectedCafe?.cafeId) {
      fetchMenu();
      fetchCategories();
    }
  }, [selectedCafe, fetchMenu, fetchCategories]);

  // ========================================
  // REFRESH BOTH SECTIONS
  // ========================================

  const refreshAll = async () => {
    setError("");
    setSuccessMessage("");

    await Promise.all([
      fetchMenu(),
      fetchCategories(),
    ]);
  };

  // ========================================
  // IMAGE PREVIEW CLEANUP
  // ========================================

  useEffect(() => {
    if (!imagePreview?.startsWith("blob:")) return;

    return () => URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  // ========================================
  // SHARED MESSAGE HELPERS
  // ========================================

  const showError = (message) => {
    setError(message);
    setSuccessMessage("");
  };

  const showSuccess = (message) => {
    setSuccessMessage(message);
    setError("");
  };

  // ========================================
  // PRODUCT FORM HELPERS
  // ========================================

  const updateProductField = (field, value) => {
    setProductForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const resetImageSelection = () => {
    setImageFile(null);
    setImagePreview("");
  };

  const openAddProductModal = () => {
    if (!activeCategories.length) {
      showError("Create an active category before adding a menu item.");
      setActiveTab("categories");
      return;
    }

    setEditingProductId(null);

    setProductForm({
      ...EMPTY_PRODUCT_FORM,
      categoryId: activeCategories[0]?._id || "",
    });

    resetImageSelection();
    setError("");
    setProductModalOpen(true);
  };

  const openEditProductModal = (item) => {
    setEditingProductId(item.id);

    setProductForm({
      name: item.name,
      description: item.description,
      price: String(item.price),
      categoryId: item.categoryId,
      mealSlots: item.mealSlots.length
        ? [...item.mealSlots]
        : ["Breakfast"],
      isAvailable: item.inStock,
    });

    setImageFile(null);
    setImagePreview(getValidImageUrl(item.image));

    setError("");
    setProductModalOpen(true);
  };

  const closeProductModal = () => {
    if (savingProduct) return;

    setProductModalOpen(false);
    setEditingProductId(null);
    setProductForm(EMPTY_PRODUCT_FORM);
    resetImageSelection();
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";

    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      showError("Please select a JPG, PNG or WEBP image.");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      showError("Image size must be less than 5 MB.");
      return;
    }

    setError("");
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const toggleMealSlot = (slot) => {
    setProductForm((prev) => ({
      ...prev,
      mealSlots: prev.mealSlots.includes(slot)
        ? prev.mealSlots.length > 1
          ? prev.mealSlots.filter((item) => item !== slot)
          : prev.mealSlots
        : [...prev.mealSlots, slot],
    }));
  };

  // ========================================
  // SAVE PRODUCT
  // ========================================

  const handleSaveProduct = async (e) => {
    e.preventDefault();

    const name = productForm.name.trim();
    const price = Number(productForm.price);

    if (!name) {
      showError("Please enter a product name.");
      return;
    }

    if (!Number.isFinite(price) || price <= 0) {
      showError("Please enter a valid product price.");
      return;
    }

    if (!productForm.categoryId) {
      showError("Please select a product category.");
      return;
    }

    if (!productForm.mealSlots.length) {
      showError("Please select at least one meal slot.");
      return;
    }

    if (!selectedCafe?.cafeId) {
      showError("Cafe information is unavailable.");
      return;
    }

    try {
      setSavingProduct(true);
      setError("");
      setSuccessMessage("");

      const payload = new FormData();

      payload.append("cafeId", selectedCafe.cafeId);
      payload.append("categoryId", productForm.categoryId);
      payload.append("name", name);
      payload.append("description", productForm.description.trim());
      payload.append("price", String(price));
      payload.append(
        "mealSlots",
        JSON.stringify(productForm.mealSlots)
      );
      payload.append(
        "isAvailable",
        String(productForm.isAvailable)
      );

      if (imageFile instanceof File) {
        payload.append("image", imageFile);
      }

      let response;

      if (editingProductId) {
        response = await api.put(
          `/crm/menu/${editingProductId}`,
          payload,
          getAuthConfig()
        );
      } else {
        response = await api.post(
          "/crm/menu",
          payload,
          getAuthConfig()
        );
      }

      if (response.data?.success === false) {
        throw new Error(
          response.data?.message || "Unable to save menu item."
        );
      }

      const wasEditing = Boolean(editingProductId);

      setProductModalOpen(false);
      setEditingProductId(null);
      setProductForm(EMPTY_PRODUCT_FORM);
      resetImageSelection();

      showSuccess(
        wasEditing
          ? "Menu item updated successfully."
          : "Menu item added successfully."
      );

      await fetchMenu();
    } catch (err) {
      console.error("Save Menu Item Error:", err);

      showError(
        err.response?.data?.message ||
          err.message ||
          "Unable to save menu item."
      );
    } finally {
      setSavingProduct(false);
    }
  };

  // ========================================
  // TOGGLE PRODUCT AVAILABILITY
  // ========================================

  const toggleProductStock = async (item) => {
    try {
      setUpdatingProductId(item.id);
      setError("");
      setSuccessMessage("");

      const newAvailability = !item.inStock;

      const response = await api.patch(
        `/crm/menu/${item.id}/availability`,
        { isAvailable: newAvailability },
        getAuthConfig()
      );

      if (response.data?.success === false) {
        throw new Error(
          response.data?.message ||
            "Unable to update product availability."
        );
      }

      setItems((prev) =>
        prev.map((product) =>
          product.id === item.id
            ? { ...product, inStock: newAvailability }
            : product
        )
      );

      showSuccess(
        newAvailability
          ? "Product is now available."
          : "Product is now out of stock."
      );
    } catch (err) {
      console.error("Toggle Product Stock Error:", err);

      showError(
        err.response?.data?.message ||
          err.message ||
          "Unable to update product availability."
      );
    } finally {
      setUpdatingProductId(null);
    }
  };

  // ========================================
  // DELETE PRODUCT
  // ========================================

  const deleteProduct = async (item) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${item.name}"?`
    );

    if (!confirmed) return;

    try {
      setUpdatingProductId(item.id);
      setError("");
      setSuccessMessage("");

      const response = await api.delete(
        `/crm/menu/${item.id}`,
        getAuthConfig()
      );

      if (response.data?.success === false) {
        throw new Error(
          response.data?.message || "Unable to delete menu item."
        );
      }

      setItems((prev) =>
        prev.filter((product) => product.id !== item.id)
      );

      showSuccess("Menu item deleted successfully.");
    } catch (err) {
      console.error("Delete Product Error:", err);

      showError(
        err.response?.data?.message ||
          "Unable to delete menu item."
      );
    } finally {
      setUpdatingProductId(null);
    }
  };

  // ========================================
  // CATEGORY FORM HELPERS
  // ========================================

  const updateCategoryField = (field, value) => {
    setCategoryForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const openAddCategoryModal = () => {
    setEditingCategoryId(null);
    setCategoryForm(EMPTY_CATEGORY_FORM);
    setError("");
    setCategoryModalOpen(true);
  };

  const openEditCategoryModal = (category) => {
    setEditingCategoryId(category._id);

    setCategoryForm({
      name: category.name || category.categoryName || "",
      description: category.description || "",
    });

    setError("");
    setCategoryModalOpen(true);
  };

  const closeCategoryModal = () => {
    if (savingCategory) return;

    setCategoryModalOpen(false);
    setEditingCategoryId(null);
    setCategoryForm(EMPTY_CATEGORY_FORM);
  };

  // ========================================
  // SAVE CATEGORY
  // ========================================

  const handleSaveCategory = async (e) => {
    e.preventDefault();

    const name = categoryForm.name.trim();
    const description = categoryForm.description.trim();

    if (!name) {
      showError("Please enter a category name.");
      return;
    }

    if (!selectedCafe?.cafeId) {
      showError("Cafe information is unavailable.");
      return;
    }

    try {
      setSavingCategory(true);
      setError("");
      setSuccessMessage("");

      const payload = {
        name,
        description,
        ...(!editingCategoryId && {
          cafeId: selectedCafe.cafeId,
        }),
      };

      let response;

      if (editingCategoryId) {
        response = await api.put(
          `/crm/categories/${editingCategoryId}`,
          payload,
          getAuthConfig()
        );
      } else {
        response = await api.post(
          "/crm/categories",
          payload,
          getAuthConfig()
        );
      }

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Unable to save category."
        );
      }

      const wasEditing = Boolean(editingCategoryId);

      setCategoryModalOpen(false);
      setEditingCategoryId(null);
      setCategoryForm(EMPTY_CATEGORY_FORM);

      showSuccess(
        wasEditing
          ? "Category updated successfully."
          : "Category created successfully."
      );

      await Promise.all([
        fetchCategories(),
        fetchMenu(),
      ]);
    } catch (err) {
      console.error("Save Category Error:", err);

      showError(
        err.response?.data?.message ||
          err.message ||
          "Unable to save category."
      );
    } finally {
      setSavingCategory(false);
    }
  };

  // ========================================
  // ACTIVATE / DEACTIVATE CATEGORY
  // ========================================

  const toggleCategoryStatus = async (category) => {
    const newStatus = !category.isActive;

    try {
      setUpdatingCategoryId(category._id);
      setError("");
      setSuccessMessage("");

      const response = await api.patch(
        `/crm/categories/${category._id}/status`,
        { isActive: newStatus },
        getAuthConfig()
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message ||
            "Unable to update category."
        );
      }

      showSuccess(
        newStatus
          ? "Category activated successfully."
          : "Category deactivated successfully."
      );

      await Promise.all([
        fetchCategories(),
        fetchMenu(),
      ]);
    } catch (err) {
      console.error("Toggle Category Error:", err);

      showError(
        err.response?.data?.message ||
          "Unable to update category status."
      );
    } finally {
      setUpdatingCategoryId(null);
    }
  };

  // ========================================
  // DELETE CATEGORY
  // ========================================

  const deleteCategory = async (category) => {
    const categoryName = category.name || category.categoryName;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${categoryName}"?`
    );

    if (!confirmed) return;

    try {
      setUpdatingCategoryId(category._id);
      setError("");
      setSuccessMessage("");

      const response = await api.delete(
        `/crm/categories/${category._id}`,
        getAuthConfig()
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message ||
            "Unable to delete category."
        );
      }

      showSuccess("Category deleted successfully.");

      await Promise.all([
        fetchCategories(),
        fetchMenu(),
      ]);
    } catch (err) {
      console.error("Delete Category Error:", err);

      showError(
        err.response?.data?.message ||
          "Unable to delete category."
      );
    } finally {
      setUpdatingCategoryId(null);
    }
  };

  // ========================================
  // GUEST MENU NAVIGATION
  // ========================================

  const handleGuestMenu = () => {
    if (!selectedCafe?.cafeId) {
      window.alert("Cafe information is unavailable.");
      return;
    }

    navigate("/customer/home", {
      state: {
        cafeId: selectedCafe.cafeId,
        cafeName: selectedCafe.cafeName,
        guest: true,
        source: "crm",
      },
    });
  };

  // ========================================
  // MENU FILTERING
  // ========================================

  const filteredItems = useMemo(() => {
    const query = menuSearch.trim().toLowerCase();

    return items.filter((item) => {
      const matchesSearch =
        item.name.toLowerCase().includes(query) ||
        item.categoryName.toLowerCase().includes(query);

      const matchesMeal =
        selectedMeal === "All" ||
        item.mealSlots.length === 0 ||
        item.mealSlots.includes(selectedMeal);

      return matchesSearch && matchesMeal;
    });
  }, [items, menuSearch, selectedMeal]);

  const outOfStockCount = items.filter(
    (item) => !item.inStock
  ).length;

  const availableProductCount =
    items.length - outOfStockCount;

  const groupedSections = useMemo(() => {
    const slots =
      selectedMeal === "All"
        ? MEAL_SLOTS
        : [selectedMeal];

    return slots
      .map((slot) => ({
        slot,
        label: slot.toUpperCase(),

        list: filteredItems.filter(
          (item) =>
            item.mealSlots.length === 0 ||
            item.mealSlots.includes(slot)
        ),
      }))
      .filter((group) => group.list.length > 0);
  }, [filteredItems, selectedMeal]);

  // ========================================
  // CATEGORY FILTERING
  // ========================================

  const filteredCategories = useMemo(() => {
    const query = categorySearch.trim().toLowerCase();

    return categories.filter((category) => {
      const categoryName =
        category.name || category.categoryName || "";

      const matchesSearch =
        categoryName.toLowerCase().includes(query) ||
        category.description?.toLowerCase().includes(query);

      const matchesStatus =
        categoryStatusFilter === "All" ||
        (categoryStatusFilter === "Active" && category.isActive) ||
        (categoryStatusFilter === "Inactive" && !category.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [categories, categorySearch, categoryStatusFilter]);

  const activeCategoryCount = categories.filter(
    (category) => category.isActive
  ).length;

  const inactiveCategoryCount =
    categories.length - activeCategoryCount;

  // ========================================
  // SHARED INPUT STYLE
  // ========================================

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-[#03114C] outline-none transition placeholder:text-slate-400 focus:border-[#FB7500] focus:bg-white focus:ring-4 focus:ring-orange-100";

  const labelClass =
    "mb-2 block text-xs font-bold text-[#03114C]";

  // ========================================
  // MAIN PAGE
  // ========================================

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F4F6FB] font-sans text-slate-800">
      <CRMSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="min-h-screen w-full min-w-0 lg:ml-64 lg:w-[calc(100%-16rem)]">

        {/* TOP NAVIGATION */}

        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 shadow-[0_2px_12px_rgba(3,17,76,0.025)] backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#03114C] transition hover:bg-[#EDF2FA] lg:hidden"
            >
              <MenuIcon size={21} />
            </button>

            <div className="relative w-full max-w-md">
              <Search
                size={17}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={
                  activeTab === "items"
                    ? menuSearch
                    : categorySearch
                }
                onChange={(e) =>
                  activeTab === "items"
                    ? setMenuSearch(e.target.value)
                    : setCategorySearch(e.target.value)
                }
                placeholder={
                  activeTab === "items"
                    ? "Search menu items..."
                    : "Search categories..."
                }
                className="w-full rounded-xl border border-slate-200 bg-[#F7F8FC] py-2.5 pl-10 pr-4 text-xs outline-none transition placeholder:text-slate-400 focus:border-[#FB7500] focus:bg-white focus:ring-4 focus:ring-orange-100"
              />
            </div>
          </div>

          <div className="ml-3 flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={refreshAll}
              disabled={
                loadingMenu ||
                loadingCategories ||
                !selectedCafe?.cafeId
              }
              aria-label="Refresh menu and categories"
              title="Refresh"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#03114C] transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#FB7500] disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={
                  loadingMenu || loadingCategories
                    ? "animate-spin"
                    : ""
                }
              />
            </button>

            <button
              type="button"
              onClick={handleGuestMenu}
              disabled={!selectedCafe?.cafeId}
              className="inline-flex items-center gap-2 rounded-xl bg-[#03114C] px-3.5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#10265F] disabled:opacity-50 sm:px-4"
            >
              <ExternalLink size={14} />
              <span className="hidden sm:inline">Guest Menu</span>
            </button>
          </div>
        </header>

        {/* PAGE CONTENT */}

        <main className="mx-auto w-full max-w-[1450px] min-w-0 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 xl:px-10">

          {/* PAGE HEADING */}

          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#03114C] text-white shadow-lg shadow-blue-950/15">
                {activeTab === "items" ? (
                  <UtensilsCrossed size={22} />
                ) : (
                  <Tags size={22} />
                )}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-extrabold tracking-tight text-[#03114C] sm:text-2xl">
                    Menu Management
                  </h1>

                  <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider text-[#D95D00]">
                    Partner
                  </span>
                </div>

                <p className="mt-1.5 text-xs text-slate-500 sm:text-sm">
                  {selectedCafe?.cafeName || "Your Cafe"}
                  <span className="mx-2 text-slate-300">/</span>
                  Manage your menu and categories
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={
                activeTab === "items"
                  ? openAddProductModal
                  : openAddCategoryModal
              }
              disabled={
                !selectedCafe?.cafeId ||
                (activeTab === "items" && !activeCategories.length)
              }
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#FB7500] px-5 py-3 text-xs font-extrabold text-white shadow-lg shadow-orange-500/20 transition hover:-translate-y-0.5 hover:bg-[#E96800] hover:shadow-orange-500/30 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              <Plus size={17} />
              {activeTab === "items" ? "Add Menu Item" : "Add Category"}
            </button>
          </div>

          {/* TAB SWITCHER */}

          <div className="mt-7 inline-flex w-full gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-sm sm:w-auto">
            <button
              type="button"
              onClick={() => {
                setActiveTab("items");
                setError("");
                setSuccessMessage("");
              }}
              className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-bold transition sm:flex-none ${
                activeTab === "items"
                  ? "bg-[#03114C] text-white shadow-md shadow-blue-950/15"
                  : "text-slate-500 hover:bg-[#EDF2FA] hover:text-[#03114C]"
              }`}
            >
              <UtensilsCrossed size={16} />
              Menu Items

              <span
                className={`rounded-full px-2 py-0.5 text-[10px] ${
                  activeTab === "items"
                    ? "bg-white/15 text-white"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {items.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("categories");
                setError("");
                setSuccessMessage("");
              }}
              className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-bold transition sm:flex-none ${
                activeTab === "categories"
                  ? "bg-[#03114C] text-white shadow-md shadow-blue-950/15"
                  : "text-slate-500 hover:bg-[#EDF2FA] hover:text-[#03114C]"
              }`}
            >
              <Tags size={16} />
              Categories

              <span
                className={`rounded-full px-2 py-0.5 text-[10px] ${
                  activeTab === "categories"
                    ? "bg-white/15 text-white"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {categories.length}
              </span>
            </button>
          </div>

          {/* SUCCESS MESSAGE */}

          {successMessage && (
            <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-xs font-semibold text-emerald-700">
              <span className="flex items-center gap-2">
                <CheckCircle2 size={16} className="shrink-0" />
                {successMessage}
              </span>

              <button
                type="button"
                onClick={() => setSuccessMessage("")}
                aria-label="Dismiss success message"
                className="rounded-lg p-1 transition hover:bg-emerald-100"
              >
                <X size={15} />
              </button>
            </div>
          )}

          {/* ERROR MESSAGE */}

          {error && (
            <div className="mt-5 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-xs font-medium text-red-700">
              <div className="flex items-start gap-2">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>

              <button
                type="button"
                onClick={() => setError("")}
                aria-label="Dismiss error"
                className="rounded-lg p-1 transition hover:bg-red-100"
              >
                <X size={15} />
              </button>
            </div>
          )}

          {/* ======================================
              MENU ITEMS TAB
          ====================================== */}

          {activeTab === "items" && (
            <>
              {!loadingMenu && activeCategories.length === 0 && (
                <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-extrabold text-amber-900">
                      Your menu needs a category
                    </p>

                    <p className="mt-1 text-xs leading-5 text-amber-800">
                      Create or activate a category before adding menu items.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab("categories")}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-amber-800"
                  >
                    Manage Categories
                    <ChevronRight size={15} />
                  </button>
                </div>
              )}

              {/* PRODUCT SUMMARY */}

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <SummaryCard
                  label="Total Menu Items"
                  value={items.length}
                  description="All products in your menu"
                  icon={Package}
                  iconClass="bg-[#EDF2FA] text-[#03114C]"
                />

                <SummaryCard
                  label="Available Items"
                  value={availableProductCount}
                  description="Currently available to customers"
                  icon={PackageCheck}
                  iconClass="bg-emerald-50 text-emerald-600"
                  valueClass="text-emerald-600"
                />

                <SummaryCard
                  label="Out of Stock"
                  value={outOfStockCount}
                  description="Currently unavailable items"
                  icon={PackageX}
                  iconClass="bg-red-50 text-red-500"
                  valueClass="text-red-500"
                />
              </div>

              {/* MENU SECTION HEADING AND FILTERS */}

              <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="text-lg font-extrabold text-[#03114C]">
                    Your Menu
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    Organise and update the items customers can order.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {MEAL_FILTERS.map((filter) => {
                    const Icon = filter.icon;
                    const active = selectedMeal === filter.id;

                    return (
                      <button
                        key={filter.id}
                        type="button"
                        onClick={() => setSelectedMeal(filter.id)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-bold transition ${
                          active
                            ? "border-[#03114C] bg-[#03114C] text-white shadow-md shadow-blue-950/10"
                            : "border-slate-200 bg-white text-slate-600 hover:border-orange-200 hover:bg-orange-50 hover:text-[#D95D00]"
                        }`}
                      >
                        {Icon && <Icon size={14} />}
                        {filter.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* PRODUCT LIST */}

              <div className="mt-5 space-y-9">
                {loadingMenu && items.length === 0 ? (
                  <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white">
                    <LoaderCircle
                      size={30}
                      className="animate-spin text-[#FB7500]"
                    />

                    <p className="mt-3 text-xs font-semibold text-slate-500">
                      Loading your menu...
                    </p>
                  </div>
                ) : groupedSections.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white px-5 py-16 text-center shadow-sm">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EDF2FA] text-[#03114C]">
                      <UtensilsCrossed size={27} />
                    </div>

                    <p className="mt-4 text-base font-extrabold text-[#03114C]">
                      No menu items found
                    </p>

                    <p className="mx-auto mt-1.5 max-w-sm text-xs leading-5 text-slate-500">
                      {items.length === 0
                        ? "Start building your cafe menu by adding your first product."
                        : "No items match your current search or meal filter. Try changing your filters."}
                    </p>

                    {items.length === 0 && activeCategories.length > 0 && (
                      <button
                        type="button"
                        onClick={openAddProductModal}
                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#FB7500] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#E96800]"
                      >
                        <Plus size={15} />
                        Add Your First Item
                      </button>
                    )}
                  </div>
                ) : (
                  groupedSections.map((group) => (
                    <section key={group.slot}>
                      <div className="mb-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#FB7500]">
                            {group.slot === "Breakfast" && (
                              <Sunrise size={19} />
                            )}

                            {group.slot === "Lunch" && (
                              <Sun size={19} />
                            )}

                            {group.slot === "Dinner" && (
                              <Sunset size={19} />
                            )}
                          </div>

                          <div>
                            <h3 className="text-sm font-extrabold tracking-wide text-[#03114C]">
                              {group.slot}
                            </h3>

                            <p className="mt-0.5 text-[11px] text-slate-400">
                              {group.list.length} menu items
                            </p>
                          </div>
                        </div>

                        <span className="rounded-full bg-[#EDF2FA] px-3 py-1.5 text-[10px] font-bold text-[#03114C]">
                          {group.list.length} items
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                        {group.list.map((item) => {
                          const isUpdating =
                            updatingProductId === item.id;

                          return (
                            <article
                              key={`${group.slot}-${item.id}`}
                              className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_3px_14px_rgba(3,17,76,0.035)] transition duration-300 hover:-translate-y-1 hover:border-orange-200 hover:shadow-[0_14px_35px_rgba(3,17,76,0.09)]"
                            >
                              {/* PRODUCT IMAGE */}

                              <div className="relative h-48 overflow-hidden bg-[#EDF2FA]">
                                <img
                                  src={item.image || DEFAULT_IMAGE}
                                  alt={item.name}
                                  onError={(e) => {
                                    e.currentTarget.onerror = null;
                                    e.currentTarget.src = DEFAULT_IMAGE;
                                  }}
                                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                                />

                                <div className="absolute inset-0 bg-gradient-to-t from-[#03114C]/45 via-transparent to-transparent opacity-70" />

                                <button
                                  type="button"
                                  onClick={() => openEditProductModal(item)}
                                  aria-label={`Edit ${item.name}`}
                                  className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-xl border border-white/60 bg-white/95 text-[#03114C] shadow-lg transition hover:bg-[#FB7500] hover:text-white"
                                >
                                  <Pencil size={15} />
                                </button>

                                <div className="absolute bottom-3 left-3">
                                  <span
                                    className={`rounded-lg px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wide shadow-sm ${
                                      item.inStock
                                        ? "bg-emerald-500 text-white"
                                        : "bg-red-500 text-white"
                                    }`}
                                  >
                                    {item.inStock
                                      ? "Available"
                                      : "Out of Stock"}
                                  </span>
                                </div>
                              </div>

                              {/* PRODUCT DETAILS */}

                              <div className="p-4">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <h3 className="break-words text-sm font-extrabold leading-5 text-[#03114C]">
                                      {item.name}
                                    </h3>

                                    <p className="mt-1.5 text-[11px] font-bold text-[#FB7500]">
                                      {item.categoryName}
                                    </p>
                                  </div>

                                  <span className="shrink-0 rounded-xl bg-[#FFF1E6] px-3 py-2 text-sm font-extrabold text-[#D95D00]">
                                    {item.price.toFixed(2)}
                                  </span>
                                </div>

                                <p className="mt-3 min-h-10 text-xs leading-5 text-slate-500">
                                  {item.description ||
                                    "No product description added."}
                                </p>

                                <div className="mt-3 flex flex-wrap gap-1.5">
                                  {item.mealSlots.length > 0 ? (
                                    item.mealSlots.map((slot) => (
                                      <span
                                        key={slot}
                                        className="rounded-lg bg-[#EDF2FA] px-2.5 py-1.5 text-[10px] font-bold text-[#03114C]"
                                      >
                                        {slot}
                                      </span>
                                    ))
                                  ) : (
                                    <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[10px] font-bold text-slate-500">
                                      All meal slots
                                    </span>
                                  )}
                                </div>

                                {/* PRODUCT ACTIONS */}

                                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                                  <div className="flex items-center gap-2">
                                    <span
                                      className={`h-2 w-2 rounded-full ${
                                        item.inStock
                                          ? "bg-emerald-500"
                                          : "bg-red-500"
                                      }`}
                                    />

                                    <span
                                      className={`text-[11px] font-bold ${
                                        item.inStock
                                          ? "text-emerald-600"
                                          : "text-red-500"
                                      }`}
                                    >
                                      {item.inStock
                                        ? "In stock"
                                        : "Unavailable"}
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => deleteProduct(item)}
                                      disabled={isUpdating}
                                      aria-label={`Delete ${item.name}`}
                                      title="Delete item"
                                      className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                                    >
                                      {isUpdating ? (
                                        <LoaderCircle
                                          size={15}
                                          className="animate-spin"
                                        />
                                      ) : (
                                        <Trash2 size={15} />
                                      )}
                                    </button>

                                    <button
                                      type="button"
                                      role="switch"
                                      aria-checked={item.inStock}
                                      aria-label={`Toggle stock for ${item.name}`}
                                      onClick={() =>
                                        toggleProductStock(item)
                                      }
                                      disabled={isUpdating}
                                      title={
                                        item.inStock
                                          ? "Mark as out of stock"
                                          : "Mark as available"
                                      }
                                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-50 ${
                                        item.inStock
                                          ? "bg-emerald-500"
                                          : "bg-slate-300"
                                      }`}
                                    >
                                      <span
                                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${
                                          item.inStock
                                            ? "translate-x-6"
                                            : "translate-x-1"
                                        }`}
                                      />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </section>
                  ))
                )}
              </div>
            </>
          )}

          {/* ======================================
              CATEGORIES TAB
          ====================================== */}

          {activeTab === "categories" && (
            <>
              {/* CATEGORY SUMMARY */}

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <SummaryCard
                  label="Total Categories"
                  value={categories.length}
                  description="All menu categories"
                  icon={Tags}
                  iconClass="bg-[#EDF2FA] text-[#03114C]"
                />

                <SummaryCard
                  label="Active Categories"
                  value={activeCategoryCount}
                  description="Currently available categories"
                  icon={CheckCircle2}
                  iconClass="bg-emerald-50 text-emerald-600"
                  valueClass="text-emerald-600"
                />

                <SummaryCard
                  label="Inactive Categories"
                  value={inactiveCategoryCount}
                  description="Currently disabled categories"
                  icon={Power}
                  iconClass="bg-slate-100 text-slate-500"
                  valueClass="text-slate-500"
                />
              </div>

              {/* CATEGORY HEADING AND FILTERS */}

              <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="text-lg font-extrabold text-[#03114C]">
                    Menu Categories
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    Organise your menu into clear customer-friendly sections.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {["All", "Active", "Inactive"].map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setCategoryStatusFilter(filter)}
                      className={`rounded-xl border px-4 py-2.5 text-xs font-bold transition ${
                        categoryStatusFilter === filter
                          ? "border-[#03114C] bg-[#03114C] text-white shadow-md shadow-blue-950/10"
                          : "border-slate-200 bg-white text-slate-600 hover:border-orange-200 hover:bg-orange-50 hover:text-[#D95D00]"
                      }`}
                    >
                      {filter}
                      {filter === "All" && ` (${categories.length})`}
                      {filter === "Active" && ` (${activeCategoryCount})`}
                      {filter === "Inactive" && ` (${inactiveCategoryCount})`}
                    </button>
                  ))}
                </div>
              </div>

              {/* CATEGORY LIST */}

              <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_3px_14px_rgba(3,17,76,0.035)]">
                <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDF2FA] text-[#03114C]">
                      <Tags size={18} />
                    </div>

                    <div>
                      <h3 className="text-sm font-extrabold text-[#03114C]">
                        Category List
                      </h3>

                      <p className="mt-1 text-[11px] text-slate-400">
                        Manage your cafe menu categories
                      </p>
                    </div>
                  </div>

                  <span className="w-fit rounded-full bg-[#EDF2FA] px-3.5 py-2 text-[10px] font-extrabold text-[#03114C]">
                    {filteredCategories.length} RESULTS
                  </span>
                </div>

                {loadingCategories ? (
                  <div className="flex min-h-56 flex-col items-center justify-center">
                    <LoaderCircle
                      size={29}
                      className="animate-spin text-[#FB7500]"
                    />

                    <p className="mt-3 text-xs font-semibold text-slate-500">
                      Loading categories...
                    </p>
                  </div>
                ) : filteredCategories.length === 0 ? (
                  <div className="px-5 py-16 text-center">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EDF2FA] text-[#03114C]">
                      <Tags size={26} />
                    </div>

                    <p className="mt-4 text-sm font-extrabold text-[#03114C]">
                      No categories found
                    </p>

                    <p className="mx-auto mt-1.5 max-w-sm text-xs leading-5 text-slate-500">
                      {categories.length === 0
                        ? "Create your first category to organise your cafe menu."
                        : "Try changing your search or category status filter."}
                    </p>

                    {categories.length === 0 && (
                      <button
                        type="button"
                        onClick={openAddCategoryModal}
                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#FB7500] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#E96800]"
                      >
                        <Plus size={15} />
                        Add First Category
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {filteredCategories.map((category) => {
                      const isUpdating =
                        updatingCategoryId === category._id;

                      const categoryName =
                        category.name || category.categoryName;

                      return (
                        <div
                          key={category._id}
                          className="flex flex-col gap-4 px-5 py-5 transition hover:bg-[#F9FAFD] sm:flex-row sm:items-center sm:justify-between sm:px-6"
                        >
                          {/* CATEGORY DETAILS */}

                          <div className="flex min-w-0 items-start gap-3.5">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EDF2FA] text-[#03114C]">
                              <Tags size={20} />
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="break-words text-sm font-extrabold text-[#03114C]">
                                  {categoryName}
                                </h3>

                                <span
                                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                                    category.isActive
                                      ? "bg-emerald-50 text-emerald-700"
                                      : "bg-slate-100 text-slate-500"
                                  }`}
                                >
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full ${
                                      category.isActive
                                        ? "bg-emerald-500"
                                        : "bg-slate-400"
                                    }`}
                                  />

                                  {category.isActive
                                    ? "Active"
                                    : "Inactive"}
                                </span>
                              </div>

                              <p className="mt-1.5 break-words text-xs leading-5 text-slate-500">
                                {category.description ||
                                  "No description added"}
                              </p>
                            </div>
                          </div>

                          {/* CATEGORY ACTIONS */}

                          <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                            <button
                              type="button"
                              onClick={() =>
                                openEditCategoryModal(category)
                              }
                              disabled={isUpdating}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-[#03114C] transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#D95D00] disabled:opacity-50"
                            >
                              <Pencil size={14} />
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                toggleCategoryStatus(category)
                              }
                              disabled={isUpdating}
                              title={
                                category.isActive
                                  ? "Deactivate category"
                                  : "Activate category"
                              }
                              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition disabled:opacity-50 ${
                                category.isActive
                                  ? "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
                                  : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              }`}
                            >
                              {isUpdating ? (
                                <LoaderCircle
                                  size={14}
                                  className="animate-spin"
                                />
                              ) : (
                                <Power size={14} />
                              )}

                              {category.isActive
                                ? "Deactivate"
                                : "Activate"}
                            </button>

                            <button
                              type="button"
                              onClick={() => deleteCategory(category)}
                              disabled={isUpdating}
                              aria-label={`Delete ${categoryName}`}
                              title="Delete category"
                              className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-100 bg-white text-red-500 transition hover:bg-red-50 disabled:opacity-50"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {/* FOOTER */}

          <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-slate-200/80 py-6 text-center sm:flex-row sm:text-left">
            <div className="flex items-center gap-2 text-[11px] font-bold text-[#03114C]">
              <Coffee size={15} className="text-[#FB7500]" />
              SeatSip Partner
            </div>

            <p className="text-[10px] text-slate-400">
              Menu Management · Manage your cafe experience
            </p>
          </div>
        </main>
      </div>

      {/* ======================================
          ADD / EDIT PRODUCT MODAL
      ====================================== */}

      {productModalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-[#03114C]/60 p-3 backdrop-blur-sm sm:p-5"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeProductModal();
          }}
        >
          <div className="my-auto max-h-[94vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-white/70 bg-white shadow-2xl">

            {/* MODAL HEADER */}

            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4 sm:px-7">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-[#FB7500]">
                  {editingProductId ? (
                    <Pencil size={19} />
                  ) : (
                    <Plus size={20} />
                  )}
                </div>

                <div>
                  <h3 className="text-base font-extrabold text-[#03114C]">
                    {editingProductId
                      ? "Edit Menu Item"
                      : "Add Menu Item"}
                  </h3>

                  <p className="mt-1 text-[11px] text-slate-500">
                    Add the details customers will see.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeProductModal}
                disabled={savingProduct}
                aria-label="Close modal"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-[#03114C] disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>

            {/* PRODUCT FORM */}

            <form
              onSubmit={handleSaveProduct}
              className="space-y-5 px-5 py-6 sm:px-7"
            >
              <div>
                <label className={labelClass}>
                  Item Name <span className="text-[#FB7500]">*</span>
                </label>

                <input
                  type="text"
                  required
                  value={productForm.name}
                  onChange={(e) =>
                    updateProductField("name", e.target.value)
                  }
                  placeholder="e.g. Cold Brew Latte"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Description
                </label>

                <textarea
                  rows={3}
                  value={productForm.description}
                  onChange={(e) =>
                    updateProductField("description", e.target.value)
                  }
                  placeholder="Describe your menu item..."
                  className={`${inputClass} resize-none`}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>
                    Price <span className="text-[#FB7500]">*</span>
                  </label>

                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={productForm.price}
                    onChange={(e) =>
                      updateProductField("price", e.target.value)
                    }
                    placeholder="180"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Menu Category <span className="text-[#FB7500]">*</span>
                  </label>

                  <select
                    required
                    value={productForm.categoryId}
                    onChange={(e) =>
                      updateProductField("categoryId", e.target.value)
                    }
                    className={`${inputClass} bg-white`}
                  >
                    <option value="">Select category</option>

                    {activeCategories.map((category) => (
                      <option
                        key={category._id}
                        value={category._id}
                      >
                        {category.name || category.categoryName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* IMAGE UPLOAD */}

              <div>
                <label className={labelClass}>
                  Product Image
                </label>

                {imagePreview ? (
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[#F7F8FC]">
                    <div className="relative">
                      <img
                        src={imagePreview}
                        alt="Product preview"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = DEFAULT_IMAGE;
                        }}
                        className="h-48 w-full object-cover"
                      />

                      <button
                        type="button"
                        onClick={resetImageSelection}
                        disabled={savingProduct}
                        className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-red-600 shadow-lg transition hover:bg-red-50 disabled:opacity-50"
                        aria-label="Remove selected image"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-3">
                      <div className="flex min-w-0 items-center gap-2 text-[11px] text-slate-500">
                        <ImageIcon size={14} className="shrink-0" />

                        <span className="truncate">
                          {imageFile
                            ? imageFile.name
                            : "Current product image"}
                        </span>
                      </div>

                      <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-[#03114C] transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#D95D00]">
                        <Upload size={13} />
                        Change

                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleImageChange}
                          disabled={savingProduct}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                ) : (
                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-[#F8F9FC] px-4 py-8 text-center transition hover:border-[#FB7500] hover:bg-orange-50/40">
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-100 text-[#FB7500]">
                      <ImagePlus size={22} />
                    </div>

                    <span className="text-xs font-extrabold text-[#03114C]">
                      Upload product image
                    </span>

                    <span className="mt-1.5 text-[10px] text-slate-400">
                      Click to browse JPG, PNG or WEBP
                    </span>

                    <span className="mt-1 text-[10px] font-semibold text-slate-400">
                      Maximum file size: 5 MB
                    </span>

                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageChange}
                      disabled={savingProduct}
                      className="hidden"
                    />
                  </label>
                )}

                <p className="mt-2 text-[10px] leading-4 text-slate-400">
                  Your selected image will be uploaded when you save the menu item.
                </p>
              </div>

              {/* MEAL SLOTS */}

              <div>
                <label className={labelClass}>
                  Available Meal Slots{" "}
                  <span className="text-[#FB7500]">*</span>
                </label>

                <div className="grid grid-cols-3 gap-2">
                  {MEAL_SLOTS.map((slot) => {
                    const checked =
                      productForm.mealSlots.includes(slot);

                    const SlotIcon =
                      slot === "Breakfast"
                        ? Sunrise
                        : slot === "Lunch"
                          ? Sun
                          : Sunset;

                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => toggleMealSlot(slot)}
                        className={`flex flex-col items-center justify-center gap-2 rounded-xl border px-2 py-3 text-[11px] font-bold transition ${
                          checked
                            ? "border-[#FB7500] bg-orange-50 text-[#D95D00] shadow-sm"
                            : "border-slate-200 bg-white text-slate-500 hover:border-slate-300"
                        }`}
                      >
                        <SlotIcon size={18} />
                        {slot}
                      </button>
                    );
                  })}
                </div>

                <p className="mt-2 text-[10px] text-slate-400">
                  Select at least one meal slot.
                </p>
              </div>

              {/* AVAILABILITY */}

              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8F9FC] px-4 py-3.5">
                <div>
                  <p className="text-xs font-extrabold text-[#03114C]">
                    Available in stock
                  </p>

                  <p className="mt-1 text-[10px] text-slate-500">
                    Allow customers to order this item.
                  </p>
                </div>

                <input
                  type="checkbox"
                  checked={productForm.isAvailable}
                  onChange={(e) =>
                    updateProductField(
                      "isAvailable",
                      e.target.checked
                    )
                  }
                  className="h-5 w-5 shrink-0 rounded accent-[#FB7500]"
                />
              </label>

              {/* FORM ACTIONS */}

              <div className="flex flex-col-reverse justify-end gap-2 border-t border-slate-100 pt-5 sm:flex-row">
                <button
                  type="button"
                  onClick={closeProductModal}
                  disabled={savingProduct}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    savingProduct ||
                    !productForm.name.trim() ||
                    !productForm.price ||
                    Number(productForm.price) <= 0 ||
                    !productForm.categoryId ||
                    productForm.mealSlots.length === 0
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FB7500] px-6 py-3 text-xs font-extrabold text-white shadow-lg shadow-orange-500/20 transition hover:bg-[#E96800] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingProduct && (
                    <LoaderCircle
                      size={15}
                      className="animate-spin"
                    />
                  )}

                  {savingProduct
                    ? "Saving..."
                    : editingProductId
                      ? "Update Menu Item"
                      : "Save Menu Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================
          ADD / EDIT CATEGORY MODAL
      ====================================== */}

      {categoryModalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-[#03114C]/60 p-3 backdrop-blur-sm sm:p-5"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeCategoryModal();
          }}
        >
          <div className="my-auto w-full max-w-lg overflow-hidden rounded-3xl border border-white/70 bg-white shadow-2xl">

            {/* MODAL HEADER */}

            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 sm:px-7">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EDF2FA] text-[#03114C]">
                  <Tags size={20} />
                </div>

                <div>
                  <h3 className="text-base font-extrabold text-[#03114C]">
                    {editingCategoryId
                      ? "Edit Category"
                      : "Add Category"}
                  </h3>

                  <p className="mt-1 text-[11px] text-slate-500">
                    Organise your cafe menu.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeCategoryModal}
                disabled={savingCategory}
                aria-label="Close modal"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-[#03114C] disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>

            {/* CATEGORY FORM */}

            <form
              onSubmit={handleSaveCategory}
              className="space-y-5 px-5 py-6 sm:px-7"
            >
              <div>
                <label className={labelClass}>
                  Category Name{" "}
                  <span className="text-[#FB7500]">*</span>
                </label>

                <input
                  type="text"
                  required
                  maxLength={60}
                  autoFocus
                  value={categoryForm.name}
                  onChange={(e) =>
                    updateCategoryField("name", e.target.value)
                  }
                  placeholder="e.g. Beverages"
                  className={inputClass}
                />

                <p className="mt-1.5 text-right text-[10px] text-slate-400">
                  {categoryForm.name.length}/60 characters
                </p>
              </div>

              <div>
                <label className={labelClass}>
                  Description
                </label>

                <textarea
                  rows={4}
                  maxLength={250}
                  value={categoryForm.description}
                  onChange={(e) =>
                    updateCategoryField(
                      "description",
                      e.target.value
                    )
                  }
                  placeholder="Describe this category..."
                  className={`${inputClass} resize-none`}
                />

                <p className="mt-1.5 text-right text-[10px] text-slate-400">
                  {categoryForm.description.length}/250 characters
                </p>
              </div>

              <div className="rounded-xl bg-[#EDF2FA] px-4 py-3">
                <p className="text-[11px] leading-5 text-[#03114C]">
                  <span className="font-extrabold">Tip:</span>{" "}
                  Use clear category names such as Breakfast, Main Course,
                  Beverages or Desserts to help customers browse your menu.
                </p>
              </div>

              {/* FORM ACTIONS */}

              <div className="flex flex-col-reverse justify-end gap-2 border-t border-slate-100 pt-5 sm:flex-row">
                <button
                  type="button"
                  onClick={closeCategoryModal}
                  disabled={savingCategory}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    savingCategory ||
                    !categoryForm.name.trim()
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FB7500] px-6 py-3 text-xs font-extrabold text-white shadow-lg shadow-orange-500/20 transition hover:bg-[#E96800] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingCategory && (
                    <LoaderCircle
                      size={15}
                      className="animate-spin"
                    />
                  )}

                  {savingCategory
                    ? "Saving..."
                    : editingCategoryId
                      ? "Update Category"
                      : "Create Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}