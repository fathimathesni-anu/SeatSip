
import React, { useEffect, useMemo, useState } from "react";

import AdminSidebar from "../../Components/Admin/AdminSidebar";
import api from "../../services/api";

import {
  Menu,
  Search,
  Plus,
  Pencil,
  MapPin,
  ImagePlus,
  X,
  Store,
  RefreshCw,
  Eye,
  EyeOff,
  Sparkles,
  Layout,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Upload,
  Building2,
  Power,
  Camera,
  ChevronRight,
} from "lucide-react";

const DEFAULT_IMAGE =
  "https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=800";

const DEFAULT_HERO_IMAGE =
  "https://images.unsplash.com/photo-1445116572660-236099ec97a0?w=1200";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const EMPTY_HERO = {
  enabled: false,
  imageUrl: "",
  heading: "",
  subtitle: "",
  buttonText: "Explore Menu",
};

const EMPTY_FORM = {
  name: "",
  location: "",
  image: "",
  hero: { ...EMPTY_HERO },
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:ring-2 focus:ring-orange-100";

function StatCard({ label, value, icon: Icon, color, bg }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-slate-500 sm:text-sm">
          {label}
        </p>

        <div className={`rounded-xl p-2.5 ${bg} ${color}`}>
          <Icon size={19} />
        </div>
      </div>

      <h3 className="mt-3 text-2xl font-extrabold tracking-tight text-[#101C45] sm:text-3xl">
        {value}
      </h3>
    </div>
  );
}

export default function ShopManagement() {
  const [shops, setShops] = useState([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState("All Shops");

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingShopId, setEditingShopId] = useState(null);

  const [formData, setFormData] = useState(EMPTY_FORM);

  const [shopImageFile, setShopImageFile] = useState(null);
  const [heroImageFile, setHeroImageFile] = useState(null);

  const [shopImagePreview, setShopImagePreview] = useState("");
  const [heroImagePreview, setHeroImagePreview] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(null);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // ========================================
  // AUTHENTICATION
  // ========================================

  const getAuthConfig = () => ({
    headers: {
      Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
    },
  });

  // ========================================
  // IMAGE PREVIEW URL MANAGEMENT
  // ========================================

  useEffect(() => {
    if (!shopImageFile) {
      setShopImagePreview("");
      return;
    }

    const url = URL.createObjectURL(shopImageFile);
    setShopImagePreview(url);

    return () => URL.revokeObjectURL(url);
  }, [shopImageFile]);

  useEffect(() => {
    if (!heroImageFile) {
      setHeroImagePreview("");
      return;
    }

    const url = URL.createObjectURL(heroImageFile);
    setHeroImagePreview(url);

    return () => URL.revokeObjectURL(url);
  }, [heroImageFile]);

  // ========================================
  // FORMAT CAFE DATA
  // ========================================

  const formatCafe = (cafe) => ({
    id: cafe._id,
    name: cafe.cafeName || "",
    location: cafe.address || "",
    image: cafe.imageUrl || DEFAULT_IMAGE,
    status: cafe.status === "Inactive" ? "Deactivated" : "Active",
    hero: {
      enabled: cafe.hero?.enabled === true,
      imageUrl: cafe.hero?.imageUrl || "",
      heading: cafe.hero?.heading || "",
      subtitle: cafe.hero?.subtitle || "",
      buttonText: cafe.hero?.buttonText || "Explore Menu",
    },
  });

  // ========================================
  // FETCH SHOPS
  // ========================================

  const fetchShops = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get(
        "/admin/cafes",
        getAuthConfig()
      );

      const cafes =
        response.data.cafes || response.data.data || [];

      setShops(cafes.map(formatCafe));
    } catch (err) {
      console.error("Fetch Shops Error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load shops. Please check your login and backend connection."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShops();
  }, []);

  // ========================================
  // SEARCH AND FILTER
  // ========================================

  const filteredShops = useMemo(() => {
    return shops.filter((shop) => {
      const search = searchTerm.trim().toLowerCase();

      const matchesSearch =
        shop.name.toLowerCase().includes(search) ||
        shop.id.toLowerCase().includes(search) ||
        shop.location.toLowerCase().includes(search);

      const matchesStatus =
        activeFilter === "All Shops" ||
        shop.status === activeFilter;

      return matchesSearch && matchesStatus;
    });
  }, [shops, searchTerm, activeFilter]);

  const activeCount = shops.filter(
    (shop) => shop.status === "Active"
  ).length;

  const inactiveCount = shops.filter(
    (shop) => shop.status === "Deactivated"
  ).length;

  const heroCount = shops.filter(
    (shop) => shop.hero.enabled
  ).length;

  // ========================================
  // RESET FORM
  // ========================================

  const resetForm = () => {
    setFormData({
      ...EMPTY_FORM,
      hero: { ...EMPTY_HERO },
    });

    setShopImageFile(null);
    setHeroImageFile(null);
  };

  // ========================================
  // MODAL MANAGEMENT
  // ========================================

  const openAddModal = () => {
    setEditingShopId(null);
    resetForm();
    setError("");
    setSuccessMessage("");
    setModalOpen(true);
  };

  const openEditModal = (shop) => {
    setEditingShopId(shop.id);

    setFormData({
      name: shop.name,
      location: shop.location,
      image: shop.image === DEFAULT_IMAGE ? "" : shop.image,
      hero: {
        ...EMPTY_HERO,
        ...shop.hero,
      },
    });

    setShopImageFile(null);
    setHeroImageFile(null);

    setError("");
    setSuccessMessage("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingShopId(null);
    resetForm();
    setError("");
  };

  // ========================================
  // FORM INPUT HANDLING
  // ========================================

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleHeroChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      hero: {
        ...previous.hero,
        [name]: value,
      },
    }));
  };

  const handleHeroToggle = () => {
    setFormData((previous) => ({
      ...previous,
      hero: {
        ...previous.hero,
        enabled: !previous.hero.enabled,
      },
    }));
  };

  // ========================================
  // IMAGE VALIDATION
  // ========================================

  const validateImageFile = (file) => {
    if (!file) return false;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      return false;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError("Image size must not exceed 5 MB.");
      return false;
    }

    return true;
  };

  const handleShopImageChange = (event) => {
    const file = event.target.files?.[0];

    setError("");

    if (!file) return;

    if (!validateImageFile(file)) {
      event.target.value = "";
      return;
    }

    setShopImageFile(file);
  };

  const handleHeroImageChange = (event) => {
    const file = event.target.files?.[0];

    setError("");

    if (!file) return;

    if (!validateImageFile(file)) {
      event.target.value = "";
      return;
    }

    setHeroImageFile(file);
  };

  // ========================================
  // REMOVE SELECTED IMAGES
  // ========================================

  const removeShopImage = () => {
    setShopImageFile(null);

    setFormData((previous) => ({
      ...previous,
      image: "",
    }));
  };

  const removeHeroImage = () => {
    setHeroImageFile(null);

    setFormData((previous) => ({
      ...previous,
      hero: {
        ...previous.hero,
        imageUrl: "",
      },
    }));
  };

  // ========================================
  // SAVE SHOP
  // ========================================

  const handleSaveShop = async (event) => {
    event.preventDefault();

    if (!formData.name.trim() || !formData.location.trim()) {
      setError("Shop name and location are required.");
      return;
    }

    if (
      formData.hero.enabled &&
      !formData.hero.heading.trim()
    ) {
      setError(
        "Please enter a hero heading before enabling the hero page."
      );
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccessMessage("");

      const cafeData = new FormData();

      cafeData.append("cafeName", formData.name.trim());
      cafeData.append("address", formData.location.trim());

      if (shopImageFile) {
        cafeData.append("image", shopImageFile);
      }

      if (heroImageFile) {
        cafeData.append("heroImage", heroImageFile);
      }

      cafeData.append(
        "hero",
        JSON.stringify({
          enabled: formData.hero.enabled,
          imageUrl: formData.hero.imageUrl || "",
          heading: formData.hero.heading.trim(),
          subtitle: formData.hero.subtitle.trim(),
          buttonText:
            formData.hero.buttonText.trim() || "Explore Menu",
        })
      );

      if (editingShopId) {
        await api.put(
          `/admin/cafes/${editingShopId}`,
          cafeData,
          getAuthConfig()
        );

        setSuccessMessage(
          "Shop and hero settings updated successfully."
        );
      } else {
        await api.post(
          "/admin/cafes",
          cafeData,
          getAuthConfig()
        );

        setSuccessMessage(
          "Shop created successfully with uploaded images."
        );
      }

      setModalOpen(false);
      setEditingShopId(null);
      resetForm();

      await fetchShops();
    } catch (err) {
      console.error("Save Shop Error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to save shop. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // ACTIVATE / DEACTIVATE SHOP
  // ========================================

  const toggleShopStatus = async (shop) => {
    const newStatus =
      shop.status === "Active" ? "Inactive" : "Active";

    const action =
      newStatus === "Inactive" ? "deactivate" : "activate";

    if (
      !window.confirm(
        `Are you sure you want to ${action} ${shop.name}?`
      )
    ) {
      return;
    }

    try {
      setUpdatingStatus(shop.id);
      setError("");
      setSuccessMessage("");

      await api.patch(
        `/admin/cafes/${shop.id}/status`,
        { status: newStatus },
        getAuthConfig()
      );

      setSuccessMessage(
        newStatus === "Active"
          ? "Shop activated successfully."
          : "Shop deactivated successfully."
      );

      await fetchShops();
    } catch (err) {
      console.error("Update Shop Status Error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to update shop status."
      );
    } finally {
      setUpdatingStatus(null);
    }
  };

  // ========================================
  // PREVIEW IMAGE SOURCES
  // ========================================

  const previewShopImage =
    shopImagePreview || formData.image || "";

  const previewHeroImage =
    heroImagePreview ||
    formData.hero.imageUrl ||
    DEFAULT_HERO_IMAGE;

  // ========================================
  // UI
  // ========================================

  return (
    <div className="min-h-screen bg-[#F4F6FB] text-slate-800">
      <AdminSidebar
        sidebarOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <main className="min-h-screen lg:ml-64">
        {/* HEADER */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl p-2 transition hover:bg-slate-100 lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu size={22} />
            </button>

            <div>
              <h2 className="text-base font-bold text-[#101C45] sm:text-lg">
                Shop Management
              </h2>
              <p className="hidden text-[11px] text-slate-400 sm:block">
                Manage shops and customer experiences
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-2 rounded-full border border-green-100 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700">
            <span className="h-2 w-2 rounded-full bg-green-500" />
            System Online
          </span>
        </header>

        <div className="p-4 sm:p-6 lg:p-7">
          {/* PAGE TITLE */}
          <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="mb-3 flex items-center gap-2">
                <span className="rounded-xl bg-orange-100 p-2.5 text-[#F46B0A]">
                  <Store size={20} />
                </span>

                <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#F46B0A]">
                  Administration
                </span>
              </div>

              <h1 className="text-2xl font-extrabold tracking-tight text-[#101C45] sm:text-3xl">
                Shop Management
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500">
                Manage registered cafes, shop information, availability,
                images and customer-facing hero pages.
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={fetchShops}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw
                  size={17}
                  className={loading ? "animate-spin" : ""}
                />
                Refresh
              </button>

              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F46B0A] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-orange-200 transition hover:bg-[#DD5D06]"
              >
                <Plus size={18} />
                Add Shop
              </button>
            </div>
          </div>

          {/* MESSAGES */}
          {error && !modalOpen && (
            <div className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <div className="flex items-center gap-2">
                <AlertCircle size={18} className="shrink-0" />
                {error}
              </div>

              <button
                type="button"
                onClick={() => setError("")}
                aria-label="Close error"
              >
                <X size={18} />
              </button>
            </div>
          )}

          {successMessage && (
            <div className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={18} className="shrink-0" />
                {successMessage}
              </div>

              <button
                type="button"
                onClick={() => setSuccessMessage("")}
                aria-label="Close success message"
              >
                <X size={18} />
              </button>
            </div>
          )}

          {/* SUMMARY */}
          <div className="mb-7 grid grid-cols-2 gap-3 xl:grid-cols-4">
            <StatCard
              label="Total Shops"
              value={shops.length}
              icon={Building2}
              color="text-blue-700"
              bg="bg-blue-50"
            />

            <StatCard
              label="Active Shops"
              value={activeCount}
              icon={CheckCircle2}
              color="text-green-700"
              bg="bg-green-50"
            />

            <StatCard
              label="Deactivated"
              value={inactiveCount}
              icon={Power}
              color="text-red-600"
              bg="bg-red-50"
            />

            <StatCard
              label="Hero Pages Enabled"
              value={heroCount}
              icon={Sparkles}
              color="text-orange-700"
              bg="bg-orange-50"
            />
          </div>

          {/* SHOP DIRECTORY */}
          <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-4 sm:p-5">
              <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-base font-extrabold text-[#101C45]">
                    Registered Shops
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    View and manage all shops registered on SeatSip.
                  </p>
                </div>

                <span className="w-fit rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                  {filteredShops.length} Results
                </span>
              </div>

              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="relative w-full md:max-w-md">
                  <Search
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="shop-search"
                    type="text"
                    placeholder="Search shop name, ID or location..."
                    value={searchTerm}
                    onChange={(event) =>
                      setSearchTerm(event.target.value)
                    }
                    className={`${inputClass} pl-10`}
                  />
                </div>

                <div className="flex w-fit max-w-full overflow-x-auto rounded-xl bg-slate-100 p-1">
                  {["All Shops", "Active", "Deactivated"].map(
                    (filter) => (
                      <button
                        key={filter}
                        type="button"
                        onClick={() => setActiveFilter(filter)}
                        className={`whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition sm:px-4 ${
                          activeFilter === filter
                            ? "bg-white text-[#101C45] shadow-sm"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        {filter}
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>

            {/* SHOP LIST */}
            <div className="space-y-3 p-4 sm:p-5">
              {loading ? (
                <div className="py-16 text-center">
                  <RefreshCw
                    size={28}
                    className="mx-auto animate-spin text-[#F46B0A]"
                  />
                  <p className="mt-3 text-sm font-semibold text-slate-500">
                    Loading shops...
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Fetching shop information from the server.
                  </p>
                </div>
              ) : filteredShops.length > 0 ? (
                filteredShops.map((shop) => (
                  <article
                    key={shop.id}
                    className="overflow-hidden rounded-2xl border border-slate-200 transition hover:border-orange-200 hover:shadow-md"
                  >
                    <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                      <div className="relative shrink-0">
                        <img
                          src={shop.image}
                          alt={shop.name}
                          onError={(event) => {
                            event.currentTarget.src = DEFAULT_IMAGE;
                          }}
                          className="h-32 w-full rounded-xl object-cover sm:h-24 sm:w-28"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-extrabold text-[#101C45] sm:text-lg">
                            {shop.name}
                          </h3>

                          <span
                            className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                              shop.status === "Active"
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            {shop.status}
                          </span>
                        </div>

                        <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-slate-500">
                          <MapPin
                            size={14}
                            className="mt-0.5 shrink-0 text-[#F46B0A]"
                          />
                          {shop.location}
                        </p>

                        <p className="mt-1 break-all text-[10px] text-slate-400">
                          ID: {shop.id}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                              shop.hero.enabled
                                ? "bg-orange-50 text-orange-700"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {shop.hero.enabled ? (
                              <Eye size={13} />
                            ) : (
                              <EyeOff size={13} />
                            )}
                            Hero {shop.hero.enabled ? "Enabled" : "Disabled"}
                          </span>

                          {shop.hero.heading && (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                              <Sparkles size={12} />
                              Customized Hero
                            </span>
                          )}
                        </div>
                      </div>

                      {/* ACTIONS */}
                      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                        <button
                          type="button"
                          onClick={() => toggleShopStatus(shop)}
                          disabled={updatingStatus === shop.id}
                          title={
                            shop.status === "Active"
                              ? "Deactivate shop"
                              : "Activate shop"
                          }
                          aria-label={`${
                            shop.status === "Active"
                              ? "Deactivate"
                              : "Activate"
                          } ${shop.name}`}
                          className={`relative h-7 w-12 shrink-0 rounded-full transition disabled:opacity-50 ${
                            shop.status === "Active"
                              ? "bg-[#101C45]"
                              : "bg-slate-300"
                          }`}
                        >
                          <span
                            className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${
                              shop.status === "Active"
                                ? "left-6"
                                : "left-1"
                            }`}
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => openEditModal(shop)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-[#101C45] transition hover:border-orange-200 hover:bg-orange-50"
                        >
                          <Pencil size={14} />
                          Edit Shop
                        </button>
                      </div>
                    </div>

                    {/* HERO SUMMARY */}
                    <div className="flex flex-col justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3 sm:flex-row sm:items-center sm:px-5">
                      <div className="flex items-start gap-2 text-xs text-slate-600">
                        <Layout
                          size={15}
                          className="mt-0.5 shrink-0 text-[#F46B0A]"
                        />

                        <div>
                          <span className="font-bold">
                            Customer Hero Page
                          </span>

                          <p className="mt-0.5 text-slate-500">
                            {shop.hero.enabled
                              ? shop.hero.heading || "Heading not set"
                              : "Customers go directly to the menu."}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openEditModal(shop)}
                        className="inline-flex items-center gap-1 self-start text-xs font-bold text-[#F46B0A] transition hover:text-orange-700 sm:self-center"
                      >
                        Customize Hero
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </article>
                ))
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-5 py-16 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-[#F46B0A]">
                    <Store size={27} />
                  </div>

                  <h3 className="mt-4 font-extrabold text-[#101C45]">
                    No shops found
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Try another search or add a new shop.
                  </p>

                  <button
                    type="button"
                    onClick={openAddModal}
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#F46B0A] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#DD5D06]"
                  >
                    <Plus size={16} />
                    Add Shop
                  </button>
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 px-4 py-3 sm:px-5">
              <p className="text-xs text-slate-400">
                Showing {filteredShops.length} of {shops.length} shops
              </p>
            </div>
          </section>
        </div>
      </main>

      {/* ========================================
          ADD / EDIT SHOP MODAL
      ======================================== */}

      {modalOpen && (
        <div className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-[#101C45]/65 p-3 backdrop-blur-sm sm:p-5">
          <div className="my-auto w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            {/* MODAL HEADER */}
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-7">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-xl bg-orange-100 p-2.5 text-[#F46B0A]">
                    <Store size={19} />
                  </span>

                  <h2 className="text-lg font-extrabold text-[#101C45] sm:text-xl">
                    {editingShopId ? "Edit Shop" : "Add New Shop"}
                  </h2>
                </div>

                <p className="mt-1 text-xs text-slate-500">
                  Manage shop information and customer-facing hero design.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
                aria-label="Close modal"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSaveShop}>
              <div className="grid grid-cols-1 lg:grid-cols-2">
                {/* LEFT: FORM */}
                <div className="space-y-7 p-5 sm:p-7">
                  {/* SHOP DETAILS */}
                  <section>
                    <div className="mb-4 flex items-center gap-2">
                      <Store size={18} className="text-[#F46B0A]" />
                      <h3 className="text-sm font-extrabold text-[#101C45]">
                        Shop Information
                      </h3>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="mb-1.5 block text-xs font-bold text-slate-700">
                          Shop Name *
                        </label>

                        <input
                          type="text"
                          name="name"
                          value={formData.name}
                          onChange={handleFormChange}
                          placeholder="Enter shop name"
                          required
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-bold text-slate-700">
                          Location *
                        </label>

                        <input
                          type="text"
                          name="location"
                          value={formData.location}
                          onChange={handleFormChange}
                          placeholder="Enter shop location"
                          required
                          className={inputClass}
                        />
                      </div>

                      {/* SHOP IMAGE */}
                      <div>
                        <label className="mb-1.5 block text-xs font-bold text-slate-700">
                          Shop Logo / Thumbnail
                        </label>

                        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-sm font-semibold text-slate-600 transition hover:border-orange-400 hover:bg-orange-50">
                          <Upload
                            size={18}
                            className="text-[#F46B0A]"
                          />

                          {shopImageFile
                            ? "Choose another image"
                            : "Upload shop image"}

                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleShopImageChange}
                            className="hidden"
                          />
                        </label>

                        <p className="mt-1 text-[10px] text-slate-400">
                          Supported image formats. Maximum size: 5 MB.
                        </p>

                        {previewShopImage && (
                          <div className="mt-3 flex items-center gap-3 rounded-xl border border-slate-200 p-3">
                            <img
                              src={previewShopImage}
                              alt="Shop image preview"
                              className="h-16 w-20 rounded-lg object-cover"
                              onError={(event) => {
                                event.currentTarget.src = DEFAULT_IMAGE;
                              }}
                            />

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-bold text-slate-700">
                                {shopImageFile
                                  ? shopImageFile.name
                                  : "Current shop image"}
                              </p>

                              <p className="mt-1 text-[10px] text-slate-400">
                                {shopImageFile
                                  ? `${(
                                      shopImageFile.size /
                                      1024 /
                                      1024
                                    ).toFixed(2)} MB`
                                  : "Stored image"}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={removeShopImage}
                              className="rounded-lg p-2 text-red-500 transition hover:bg-red-50"
                              aria-label="Remove shop image"
                            >
                              <X size={17} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </section>

                  <div className="border-t border-slate-100" />

                  {/* HERO SETTINGS */}
                  <section>
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <Sparkles
                          size={18}
                          className="text-[#F46B0A]"
                        />

                        <h3 className="text-sm font-extrabold text-[#101C45]">
                          Customer Hero Page
                        </h3>
                      </div>

                      <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[10px] font-bold text-orange-700">
                        Per Shop
                      </span>
                    </div>

                    {/* HERO TOGGLE */}
                    <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <div>
                        <p className="text-sm font-bold text-[#101C45]">
                          Display Hero Page
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {formData.hero.enabled
                            ? "Customers will see this page after scanning the QR code."
                            : "Customers will go directly to the menu."}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={handleHeroToggle}
                        role="switch"
                        aria-checked={formData.hero.enabled}
                        aria-label="Enable customer hero page"
                        className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                          formData.hero.enabled
                            ? "bg-[#F46B0A]"
                            : "bg-slate-300"
                        }`}
                      >
                        <span
                          className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${
                            formData.hero.enabled
                              ? "left-6"
                              : "left-1"
                          }`}
                        />
                      </button>
                    </div>

                    {formData.hero.enabled ? (
                      <div className="space-y-4">
                        {/* HERO IMAGE */}
                        <div>
                          <label className="mb-1.5 block text-xs font-bold text-slate-700">
                            Hero Banner Image
                          </label>

                          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-sm font-semibold text-slate-600 transition hover:border-orange-400 hover:bg-orange-50">
                            <ImagePlus
                              size={18}
                              className="text-[#F46B0A]"
                            />

                            {heroImageFile
                              ? "Choose another banner"
                              : "Upload hero banner"}

                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleHeroImageChange}
                              className="hidden"
                            />
                          </label>

                          <p className="mt-1 text-[10px] text-slate-400">
                            A wide landscape image is recommended. Maximum size: 5 MB.
                          </p>

                          <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
                            <img
                              src={previewHeroImage}
                              alt="Hero banner preview"
                              onError={(event) => {
                                event.currentTarget.src =
                                  DEFAULT_HERO_IMAGE;
                              }}
                              className="h-36 w-full object-cover"
                            />

                            <div className="flex items-center justify-between gap-2 p-3">
                              <div className="min-w-0">
                                <p className="truncate text-xs font-bold text-slate-700">
                                  {heroImageFile
                                    ? heroImageFile.name
                                    : formData.hero.imageUrl
                                      ? "Current hero banner"
                                      : "Default preview image"}
                                </p>

                                {heroImageFile && (
                                  <p className="mt-1 text-[10px] text-slate-400">
                                    {(
                                      heroImageFile.size /
                                      1024 /
                                      1024
                                    ).toFixed(2)}{" "}
                                    MB
                                  </p>
                                )}
                              </div>

                              {(heroImageFile ||
                                formData.hero.imageUrl) && (
                                <button
                                  type="button"
                                  onClick={removeHeroImage}
                                  className="shrink-0 rounded-lg p-2 text-red-500 transition hover:bg-red-50"
                                  aria-label="Remove hero image"
                                >
                                  <X size={17} />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* HERO HEADING */}
                        <div>
                          <label className="mb-1.5 block text-xs font-bold text-slate-700">
                            Hero Heading *
                          </label>

                          <input
                            type="text"
                            name="heading"
                            value={formData.hero.heading}
                            onChange={handleHeroChange}
                            placeholder="Example: Taste the Freshness"
                            required={formData.hero.enabled}
                            maxLength={100}
                            className={inputClass}
                          />
                        </div>

                        {/* HERO SUBTITLE */}
                        <div>
                          <label className="mb-1.5 block text-xs font-bold text-slate-700">
                            Hero Subtitle
                          </label>

                          <textarea
                            name="subtitle"
                            value={formData.hero.subtitle}
                            onChange={handleHeroChange}
                            placeholder="Write a short description about your cafe..."
                            rows={3}
                            maxLength={250}
                            className={`${inputClass} resize-none`}
                          />
                        </div>

                        {/* BUTTON TEXT */}
                        <div>
                          <label className="mb-1.5 block text-xs font-bold text-slate-700">
                            Hero Button Text
                          </label>

                          <input
                            type="text"
                            name="buttonText"
                            value={formData.hero.buttonText}
                            onChange={handleHeroChange}
                            placeholder="Explore Menu"
                            maxLength={30}
                            className={inputClass}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center">
                        <EyeOff
                          size={23}
                          className="mx-auto text-slate-400"
                        />

                        <p className="mt-2 text-xs font-bold text-slate-600">
                          Hero page is currently hidden
                        </p>

                        <p className="mt-1 text-[11px] text-slate-400">
                          Enable the switch to customize and display a hero page.
                        </p>
                      </div>
                    )}
                  </section>
                </div>

                {/* RIGHT: LIVE PREVIEW */}
                <div className="border-t border-slate-100 bg-[#F5F7FB] p-5 sm:p-7 lg:border-l lg:border-t-0">
                  <div className="mb-5 flex items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <Eye
                          size={17}
                          className="text-[#F46B0A]"
                        />

                        <h3 className="text-sm font-extrabold text-[#101C45]">
                          Live Hero Preview
                        </h3>
                      </div>

                      <p className="mt-1 text-xs text-slate-500">
                        Preview of the customer experience.
                      </p>
                    </div>

                    <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-slate-500 shadow-sm">
                      Customer View
                    </span>
                  </div>

                  {/* MOBILE PREVIEW */}
                  <div className="mx-auto max-w-sm overflow-hidden rounded-[28px] border-[6px] border-[#101C45] bg-white shadow-xl">
                    <div className="flex h-7 items-center justify-center bg-white">
                      <div className="h-1.5 w-16 rounded-full bg-slate-300" />
                    </div>

                    {/* SHOP HEADER */}
                    <div className="border-b border-slate-100 px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-orange-100">
                          {previewShopImage ? (
                            <img
                              src={previewShopImage}
                              alt="Shop logo"
                              className="h-full w-full object-cover"
                              onError={(event) => {
                                event.currentTarget.src = DEFAULT_IMAGE;
                              }}
                            />
                          ) : (
                            <Store
                              size={17}
                              className="text-[#F46B0A]"
                            />
                          )}
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-[#101C45]">
                            {formData.name || "Your Cafe Name"}
                          </p>

                          <p className="truncate text-[9px] text-slate-400">
                            {formData.location || "Your Cafe Location"}
                          </p>
                        </div>
                      </div>
                    </div>

                    {formData.hero.enabled ? (
                      <div className="relative min-h-[300px] overflow-hidden bg-[#101C45]">
                        <img
                          src={previewHeroImage}
                          alt="Hero preview"
                          onError={(event) => {
                            event.currentTarget.src =
                              DEFAULT_HERO_IMAGE;
                          }}
                          className="absolute inset-0 h-full w-full object-cover"
                        />

                        <div className="absolute inset-0 bg-gradient-to-t from-[#101C45]/95 via-[#101C45]/45 to-black/10" />

                        <div className="relative flex min-h-[300px] flex-col justify-end p-5 text-white">
                          <span className="mb-3 w-fit rounded-full border border-white/30 bg-white/15 px-3 py-1 text-[9px] font-bold uppercase tracking-widest backdrop-blur-sm">
                            Welcome
                          </span>

                          <h2 className="text-2xl font-extrabold leading-tight">
                            {formData.hero.heading ||
                              "Your Hero Heading"}
                          </h2>

                          <p className="mt-2 text-xs leading-relaxed text-white/85">
                            {formData.hero.subtitle ||
                              "Your cafe description will appear here. Add a short and welcoming message."}
                          </p>

                          <div className="mt-5 inline-flex w-fit items-center gap-2 rounded-xl bg-[#F46B0A] px-5 py-3 text-xs font-bold text-white shadow-lg">
                            {formData.hero.buttonText ||
                              "Explore Menu"}
                            <ExternalLink size={13} />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex min-h-[300px] flex-col items-center justify-center bg-slate-50 px-5 text-center">
                        <div className="rounded-2xl bg-orange-100 p-4 text-[#F46B0A]">
                          <EyeOff size={28} />
                        </div>

                        <h3 className="mt-4 text-sm font-extrabold text-[#101C45]">
                          Hero Page Disabled
                        </h3>

                        <p className="mt-2 max-w-[220px] text-xs leading-relaxed text-slate-500">
                          Customers will skip this page and go directly to the cafe menu.
                        </p>
                      </div>
                    )}

                    {/* MENU PREVIEW */}
                    <div className="border-t border-slate-100 bg-white p-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {formData.hero.enabled
                          ? "Menu Preview"
                          : "Customer Menu"}
                      </p>

                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <div className="h-16 rounded-lg bg-slate-100" />
                        <div className="h-16 rounded-lg bg-slate-100" />
                      </div>
                    </div>

                    <div className="flex h-6 items-center justify-center bg-white">
                      <div className="h-1 w-20 rounded-full bg-slate-300" />
                    </div>
                  </div>

                  {/* PREVIEW NOTE */}
                  <div className="mt-5 rounded-xl border border-orange-100 bg-orange-50 p-3">
                    <div className="flex items-start gap-2">
                      <Sparkles
                        size={16}
                        className="mt-0.5 shrink-0 text-[#F46B0A]"
                      />

                      <p className="text-[11px] leading-relaxed text-orange-900">
                        <strong>Live configuration preview:</strong>{" "}
                        After saving, these settings are stored for this shop
                        and displayed on its customer QR landing page.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* FORM ERROR */}
              {error && (
                <div className="mx-5 mb-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 sm:mx-7">
                  <AlertCircle
                    size={16}
                    className="shrink-0"
                  />
                  {error}
                </div>
              )}

              {/* MODAL FOOTER */}
              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F46B0A] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-orange-100 transition hover:bg-[#DD5D06] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <RefreshCw
                        size={16}
                        className="animate-spin"
                      />
                      Uploading & Saving...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={16} />
                      {editingShopId
                        ? "Save Changes"
                        : "Create Shop"}
                    </>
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
