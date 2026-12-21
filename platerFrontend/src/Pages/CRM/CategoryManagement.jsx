
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Tags,
  Menu,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  Power,
} from "lucide-react";

import CRMSidebar from "../../Components/CRM/CRMSidebar";
import api from "../../services/api";

const EMPTY_FORM = {
  name: "",
  description: "",
};

export default function CategoryManagement() {
  const [selectedCafe, setSelectedCafe] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);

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
        setLoading(false);
        return;
      }

      const cafe = storedCafes[0];

      const cafeId =
        typeof cafe.cafeId === "object"
          ? cafe.cafeId?._id
          : cafe.cafeId;

      if (!cafeId) {
        setError("Assigned cafe information is unavailable.");
        setLoading(false);
        return;
      }

      setSelectedCafe({
        cafeId,
        cafeName: cafe.cafeName || "Cafe",
      });
    } catch (err) {
      console.error("Assigned cafe error:", err);
      setError("Unable to load assigned cafe information.");
      setLoading(false);
    }
  }, []);

  // ========================================
  // FETCH CATEGORIES
  // ========================================

  const fetchCategories = useCallback(async () => {
    if (!selectedCafe?.cafeId) return;

    try {
      setLoading(true);
      setError("");

      const response = await api.get(
        `/crm/categories?cafeId=${selectedCafe.cafeId}`,
        getAuthConfig()
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Unable to load categories."
        );
      }

      setCategories(response.data.categories || []);
    } catch (err) {
      console.error("Fetch Categories Error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load categories."
      );
    } finally {
      setLoading(false);
    }
  }, [selectedCafe, getAuthConfig]);

  useEffect(() => {
    if (selectedCafe?.cafeId) {
      fetchCategories();
    }
  }, [selectedCafe, fetchCategories]);

  // ========================================
  // FORM HELPERS
  // ========================================

  const updateFormField = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const openAddModal = () => {
    setEditingId(null);
    setFormData(EMPTY_FORM);
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (category) => {
    setEditingId(category._id);

    setFormData({
      name: category.name || "",
      description: category.description || "",
    });

    setError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingId(null);
    setFormData(EMPTY_FORM);
  };

  // ========================================
  // CREATE / UPDATE CATEGORY
  // ========================================

  const handleSaveCategory = async (e) => {
    e.preventDefault();

    const name = formData.name.trim();
    const description = formData.description.trim();

    if (!name) {
      setError("Please enter a category name.");
      return;
    }

    if (!selectedCafe?.cafeId) {
      setError("Cafe information is unavailable.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccessMessage("");

      const payload = {
        name,
        description,
        ...(!editingId && {
          cafeId: selectedCafe.cafeId,
        }),
      };

      let response;

      if (editingId) {
        response = await api.put(
          `/crm/categories/${editingId}`,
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

      setSuccessMessage(
        editingId
          ? "Category updated successfully."
          : "Category created successfully."
      );

      setModalOpen(false);
      setEditingId(null);
      setFormData(EMPTY_FORM);

      await fetchCategories();
    } catch (err) {
      console.error("Save Category Error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to save category."
      );
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // ACTIVATE / DEACTIVATE CATEGORY
  // ========================================

  const toggleCategoryStatus = async (category) => {
    const newStatus = !category.isActive;

    try {
      setUpdatingId(category._id);
      setError("");
      setSuccessMessage("");

      const response = await api.patch(
        `/crm/categories/${category._id}/status`,
        {
          isActive: newStatus,
        },
        getAuthConfig()
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Unable to update category."
        );
      }

      setCategories((prev) =>
        prev.map((item) =>
          item._id === category._id
            ? { ...item, isActive: newStatus }
            : item
        )
      );

      setSuccessMessage(
        newStatus
          ? "Category activated successfully."
          : "Category deactivated successfully."
      );
    } catch (err) {
      console.error("Toggle Category Error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to update category status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // ========================================
  // DELETE CATEGORY
  // ========================================

  const handleDeleteCategory = async (category) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${category.name}"?`
    );

    if (!confirmed) return;

    try {
      setUpdatingId(category._id);
      setError("");
      setSuccessMessage("");

      const response = await api.delete(
        `/crm/categories/${category._id}`,
        getAuthConfig()
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Unable to delete category."
        );
      }

      setCategories((prev) =>
        prev.filter((item) => item._id !== category._id)
      );

      setSuccessMessage("Category deleted successfully.");
    } catch (err) {
      console.error("Delete Category Error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to delete category."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // ========================================
  // FILTER CATEGORIES
  // ========================================

  const filteredCategories = useMemo(() => {
    return categories.filter((category) => {
      const query = searchQuery.trim().toLowerCase();

      const matchesSearch =
        category.name?.toLowerCase().includes(query) ||
        category.description?.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "All" ||
        (statusFilter === "Active" && category.isActive) ||
        (statusFilter === "Inactive" && !category.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [categories, searchQuery, statusFilter]);

  const activeCount = categories.filter(
    (category) => category.isActive
  ).length;

  const inactiveCount = categories.length - activeCount;

  // ========================================
  // PAGE LAYOUT
  // ========================================

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F3F5FA] font-sans text-[#0F172A]">

      {/* FIXED CRM SIDEBAR */}

      <CRMSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* MAIN CONTENT AREA */}

      <div className="min-h-screen w-full min-w-0 lg:ml-64 lg:w-[calc(100%-16rem)]">

        {/* TOP BAR */}

        <header className="sticky top-0 z-30 flex h-[72px] w-full items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">

          <div className="flex min-w-0 flex-1 items-center gap-3">

            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="shrink-0 rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 lg:hidden"
            >
              <Menu size={20} />
            </button>

            <div className="relative w-full max-w-sm">

              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search categories..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-xs outline-none transition focus:border-[#EA580C] focus:bg-white"
              />

            </div>
          </div>

          <button
            type="button"
            onClick={fetchCategories}
            disabled={loading || !selectedCafe?.cafeId}
            aria-label="Refresh categories"
            className="ml-3 shrink-0 rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
          </button>

        </header>

        {/* PAGE CONTENT */}

        <main className="mx-auto w-full max-w-[1400px] min-w-0 px-4 py-6 sm:px-6 lg:px-8 xl:px-10">

          {/* PAGE HEADING */}

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

            <div className="min-w-0">

              <div className="flex items-center gap-2.5">

                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-[#EA580C]">
                  <Tags size={20} />
                </div>

                <div>
                  <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                    Category Management
                  </h1>

                  <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                    {selectedCafe?.cafeName || "Cafe"} · Manage your menu categories
                  </p>
                </div>

              </div>
            </div>

            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex w-fit shrink-0 items-center justify-center gap-2 rounded-xl bg-[#EA580C] px-5 py-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#DC4E04]"
            >
              <Plus size={16} />
              Add Category
            </button>

          </div>

          {/* SUCCESS MESSAGE */}

          {successMessage && (
            <div className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">

              <span className="flex items-center gap-2">
                <CheckCircle2 size={15} className="shrink-0" />
                {successMessage}
              </span>

              <button
                type="button"
                onClick={() => setSuccessMessage("")}
                aria-label="Dismiss success message"
              >
                <X size={15} />
              </button>

            </div>
          )}

          {/* ERROR MESSAGE */}

          {error && (
            <div className="mt-6 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">

              <div className="flex items-start gap-2">
                <AlertCircle size={16} className="shrink-0" />
                <span>{error}</span>
              </div>

              <button
                type="button"
                onClick={() => setError("")}
                aria-label="Dismiss error"
              >
                <X size={15} />
              </button>

            </div>
          )}

          {/* SUMMARY CARDS */}

          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-3">

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">
                  Total Categories
                </p>

                <Tags size={18} className="text-slate-400" />
              </div>

              <p className="mt-3 text-3xl font-bold text-slate-900">
                {categories.length}
              </p>

              <p className="mt-1 text-[11px] text-slate-400">
                All menu categories
              </p>

            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">
                  Active Categories
                </p>

                <CheckCircle2 size={18} className="text-emerald-500" />
              </div>

              <p className="mt-3 text-3xl font-bold text-emerald-600">
                {activeCount}
              </p>

              <p className="mt-1 text-[11px] text-slate-400">
                Currently available
              </p>

            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">
                  Inactive Categories
                </p>

                <Power size={18} className="text-slate-400" />
              </div>

              <p className="mt-3 text-3xl font-bold text-slate-500">
                {inactiveCount}
              </p>

              <p className="mt-1 text-[11px] text-slate-400">
                Currently unavailable
              </p>

            </div>

          </div>

          {/* CATEGORY FILTERS */}

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

            <h2 className="text-base font-bold text-slate-900">
              Menu Categories
            </h2>

            <div className="flex flex-wrap gap-2">

              {["All", "Active", "Inactive"].map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setStatusFilter(filter)}
                  className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
                    statusFilter === filter
                      ? "border-[#EA580C] bg-orange-50 text-[#EA580C]"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {filter}

                  {filter === "All" && ` (${categories.length})`}
                  {filter === "Active" && ` (${activeCount})`}
                  {filter === "Inactive" && ` (${inactiveCount})`}
                </button>
              ))}

            </div>
          </div>

          {/* CATEGORY LIST */}

          <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">

              <div>
                <h3 className="text-sm font-bold text-slate-800">
                  Category List
                </h3>

                <p className="mt-1 text-[11px] text-slate-400">
                  Manage your cafe menu categories
                </p>
              </div>

              <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                {filteredCategories.length} results
              </span>

            </div>

            {loading ? (
              <div className="flex justify-center py-16">
                <LoaderCircle
                  size={28}
                  className="animate-spin text-[#EA580C]"
                />
              </div>
            ) : filteredCategories.length === 0 ? (
              <div className="px-5 py-16 text-center">

                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-[#EA580C]">
                  <Tags size={25} />
                </div>

                <p className="mt-4 text-sm font-bold text-slate-700">
                  No categories found
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {categories.length === 0
                    ? "Add your first menu category."
                    : "Try changing your search or status filter."}
                </p>

              </div>
            ) : (
              <div className="divide-y divide-slate-100">

                {filteredCategories.map((category) => {
                  const isUpdating = updatingId === category._id;

                  return (
                    <div
                      key={category._id}
                      className="flex flex-col gap-4 px-5 py-5 transition hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between"
                    >

                      <div className="flex min-w-0 items-start gap-3">

                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-[#EA580C]">
                          <Tags size={19} />
                        </div>

                        <div className="min-w-0 flex-1">

                          <div className="flex flex-wrap items-center gap-2">

                            <h3 className="break-words text-sm font-bold text-slate-900">
                              {category.name}
                            </h3>

                            <span
                              className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                                category.isActive
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              {category.isActive ? "Active" : "Inactive"}
                            </span>

                          </div>

                          <p className="mt-1 break-words text-xs leading-5 text-slate-500">
                            {category.description || "No description added"}
                          </p>

                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">

                        <button
                          type="button"
                          onClick={() => openEditModal(category)}
                          disabled={isUpdating}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
                        >
                          <Pencil size={14} />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleCategoryStatus(category)}
                          disabled={isUpdating}
                          title={
                            category.isActive
                              ? "Deactivate category"
                              : "Activate category"
                          }
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2.5 text-xs font-semibold transition disabled:opacity-50 ${
                            category.isActive
                              ? "border-amber-200 text-amber-700 hover:bg-amber-50"
                              : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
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

                          {category.isActive ? "Deactivate" : "Activate"}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(category)}
                          disabled={isUpdating}
                          aria-label={`Delete ${category.name}`}
                          className="rounded-lg border border-red-100 p-2.5 text-red-500 transition hover:bg-red-50 disabled:opacity-50"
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

          {/* FOOTER */}

          <div className="mt-6 pb-4 text-center text-[11px] text-slate-400">
            Plater CRM · Category Management
          </div>

        </main>
      </div>

      {/* ADD / EDIT MODAL */}

      {modalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">

          <div className="my-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">

            <div className="flex items-center justify-between">

              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingId ? "Edit Category" : "Add Category"}
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Enter the category information.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close modal"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 disabled:opacity-50"
              >
                <X size={18} />
              </button>

            </div>

            <form
              onSubmit={handleSaveCategory}
              className="mt-5 space-y-4"
            >

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Category Name
                </label>

                <input
                  type="text"
                  required
                  maxLength={60}
                  autoFocus
                  value={formData.name}
                  onChange={(e) =>
                    updateFormField("name", e.target.value)
                  }
                  placeholder="e.g. Beverages"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-[#EA580C]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Description
                </label>

                <textarea
                  rows={3}
                  maxLength={250}
                  value={formData.description}
                  onChange={(e) =>
                    updateFormField("description", e.target.value)
                  }
                  placeholder="Describe this category..."
                  className="w-full resize-none rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-[#EA580C]"
                />
              </div>

              <div className="flex flex-col-reverse justify-end gap-2 border-t border-slate-100 pt-4 sm:flex-row">

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || !formData.name.trim()}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#EA580C] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#DC4E04] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving && (
                    <LoaderCircle
                      size={14}
                      className="animate-spin"
                    />
                  )}

                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Category"
                      : "Save Category"}
                </button>

              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
