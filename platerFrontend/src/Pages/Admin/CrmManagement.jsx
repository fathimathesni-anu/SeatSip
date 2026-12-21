
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import AdminSidebar from "../../Components/Admin/AdminSidebar";
import api from "../../services/api";

import {
  Menu,
  Search,
  Plus,
  Pencil,
  ShieldCheck,
  UserRound,
  X,
  Store,
  LoaderCircle,
  RefreshCw,
  Users,
  UserCheck,
  UserX,
  Mail,
  Building2,
  ChevronDown,
  Check,
  LockKeyhole,
  SlidersHorizontal,
  Shield,
  CircleAlert,
  BriefcaseBusiness,
  KeyRound,
  Activity,
  Sparkles,
  RotateCcw,
} from "lucide-react";

const ROLE_OPTIONS = ["Assignable", "Shop Manager", "Staff"];

const PERMISSION_OPTIONS = [
  "Orders",
  "Menu",
  "Tables",
  "Schedules",
  "Customers",
  "Reports",
  "Loyalty",
  "ActivityLogs",
  "All",
];

const PERMISSION_LABELS = {
  Loyalty: "Loyalty Management",
  ActivityLogs: "Activity Logs",
};

const getPermissionLabel = (permission) =>
  PERMISSION_LABELS[permission] || permission;

const EMPTY_PERMISSIONS = {
  Orders: false,
  Menu: false,
  Tables: false,
  Schedules: false,
  Customers: false,
  Reports: false,
  Loyalty: false,
  ActivityLogs: false,
  All: false,
};

const EMPTY_FORM = {
  name: "",
  email: "",
  password: "",
  role: "Staff",
  permissions: { ...EMPTY_PERMISSIONS },
  cafeIds: [],
  accountStatus: "Active",
};

const getToken = () => localStorage.getItem("adminToken");

const getAuthConfig = () => ({
  headers: {
    Authorization: `Bearer ${getToken()}`,
  },
});

const getAssignedCafeIds = (cafes = []) => {
  return cafes
    .map((item) => {
      if (typeof item === "string") return item;

      return (
        item.cafeId?._id ||
        item.cafeId ||
        item._id ||
        item.id ||
        ""
      );
    })
    .filter(Boolean)
    .map(String);
};

const normalizeAccount = (account) => {
  const assignedCafes = Array.isArray(account.cafes)
    ? account.cafes
    : [];

  const cafeNames = assignedCafes
    .map((item) => {
      if (typeof item === "string") return "";

      return (
        item.cafeId?.cafeName ||
        item.cafeName ||
        item.name ||
        ""
      );
    })
    .filter(Boolean);

  return {
    ...account,
    id: account._id,

    // CRM profile picture from CRMUser model.
    profilePicture: account.profilePicture || "",

    shop: cafeNames.length
      ? cafeNames.join(", ")
      : "No cafe assigned",

    cafeIds: getAssignedCafeIds(assignedCafes),

    status:
      account.accountStatus === "Active"
        ? "Active"
        : "Revoked",

    group:
      account.role === "Staff"
        ? "staff"
        : "managers",

    permissions: {
      ...EMPTY_PERMISSIONS,
      ...(account.permissions || {}),
    },
  };
};

const getInitials = (name = "") => {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("") || "CR";
};

const getRoleStyle = (role) => {
  if (role === "Shop Manager") {
    return "bg-violet-50 text-violet-700 border-violet-100";
  }

  if (role === "Assignable") {
    return "bg-orange-50 text-orange-700 border-orange-100";
  }

  return "bg-blue-50 text-blue-700 border-blue-100";
};

const getEnabledPermissions = (permissions = {}) => {
  if (permissions.All) return ["All Permissions"];

  return PERMISSION_OPTIONS
    .filter(
      (permission) =>
        permission !== "All" && permissions[permission]
    )
    .map(getPermissionLabel);
};

export default function CrmManagement() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [accounts, setAccounts] = useState([]);
  const [cafes, setCafes] = useState([]);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const [pageError, setPageError] = useState("");
  const [modalError, setModalError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);

  const [form, setForm] = useState({ ...EMPTY_FORM });

  // Load CRM accounts and cafes.
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setPageError("");

      const config = getAuthConfig();

      const [crmResponse, cafeResponse] = await Promise.all([
        api.get("/admin/crm-users", config),
        api.get("/admin/cafes", config),
      ]);

      const crmData = crmResponse.data?.data || [];

      const cafeData =
        cafeResponse.data?.cafes ||
        cafeResponse.data?.data ||
        [];

      setAccounts(
        Array.isArray(crmData)
          ? crmData.map(normalizeAccount)
          : []
      );

      setCafes(
        Array.isArray(cafeData)
          ? cafeData
          : []
      );
    } catch (error) {
      console.error("CRM loading error:", error);

      setPageError(
        error.response?.data?.message ||
          "Unable to load CRM accounts and shops. Please check your backend connection."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Search and filter accounts.
  const filteredAccounts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return accounts.filter((account) => {
      const matchesGroup =
        activeFilter === "all" ||
        account.group === activeFilter;

      const matchesSearch =
        !query ||
        account.name?.toLowerCase().includes(query) ||
        account.email?.toLowerCase().includes(query) ||
        account.id?.toLowerCase().includes(query) ||
        account.shop?.toLowerCase().includes(query) ||
        account.role?.toLowerCase().includes(query);

      return matchesGroup && matchesSearch;
    });
  }, [accounts, activeFilter, searchQuery]);

  const activeCount = accounts.filter(
    (account) => account.status === "Active"
  ).length;

  const revokedCount = accounts.length - activeCount;

  const managerCount = accounts.filter(
    (account) => account.group === "managers"
  ).length;

  // Open create modal.
  const openCreateModal = () => {
    setEditingAccount(null);

    setForm({
      ...EMPTY_FORM,
      permissions: { ...EMPTY_PERMISSIONS },
      cafeIds: [],
    });

    setModalError("");
    setModalOpen(true);
  };

  // Open edit modal.
  const openEditModal = (account) => {
    setEditingAccount(account);

    setForm({
      name: account.name || "",
      email: account.email || "",
      password: "",
      role: account.role || "Staff",

      permissions: {
        ...EMPTY_PERMISSIONS,
        ...(account.permissions || {}),
      },

      cafeIds: account.cafeIds || [],

      accountStatus:
        account.status === "Active"
          ? "Active"
          : "Inactive",
    });

    setModalError("");
    setModalOpen(true);
  };

  // Close modal.
  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingAccount(null);
    setModalError("");
  };

  // Update form values.
  const handleFormChange = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // Toggle permissions.
  const handleFormPermission = (permission) => {
    setForm((previous) => ({
      ...previous,

      permissions: {
        ...previous.permissions,
        [permission]: !previous.permissions[permission],
      },
    }));
  };

  // Toggle cafe assignments.
  const handleCafeToggle = (cafeId) => {
    setForm((previous) => {
      const alreadyAssigned =
        previous.cafeIds.includes(cafeId);

      return {
        ...previous,

        cafeIds: alreadyAssigned
          ? previous.cafeIds.filter(
              (id) => id !== cafeId
            )
          : [...previous.cafeIds, cafeId],
      };
    });
  };

  // Create or update CRM account.
  const handleSaveAccount = async (event) => {
    event.preventDefault();

    setModalError("");

    if (!form.name.trim() || !form.email.trim()) {
      setModalError(
        "Please enter the CRM user's name and email."
      );
      return;
    }

    if (!editingAccount && !form.password.trim()) {
      setModalError(
        "Please enter a password for the new CRM account."
      );
      return;
    }

    if (form.password && form.password.length < 8) {
      setModalError(
        "Password must contain at least 8 characters."
      );
      return;
    }

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      role: form.role,
      permissions: form.permissions,
      accountStatus: form.accountStatus,
      cafeIds: form.cafeIds,
    };

    if (form.password.trim()) {
      payload.password = form.password;
    }

    try {
      setSaving(true);

      const config = getAuthConfig();

      if (editingAccount) {
        await api.put(
          `/admin/crm-users/${editingAccount.id}`,
          payload,
          config
        );
      } else {
        await api.post(
          "/admin/crm-users",
          payload,
          config
        );
      }

      setModalOpen(false);
      setEditingAccount(null);

      await loadData();
    } catch (error) {
      console.error("CRM save error:", error);

      setModalError(
        error.response?.data?.message ||
          "Unable to save CRM account. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // Update account details.
  const updateAccountDetails = async (account, changes) => {
    const payload = {
      name: account.name,
      email: account.email,
      role: account.role,
      permissions: account.permissions,

      accountStatus:
        account.status === "Active"
          ? "Active"
          : "Inactive",

      cafeIds: account.cafeIds || [],

      ...changes,
    };

    try {
      setPageError("");
      setUpdatingId(account.id);

      await api.put(
        `/admin/crm-users/${account.id}`,
        payload,
        getAuthConfig()
      );

      await loadData();
    } catch (error) {
      console.error("CRM update error:", error);

      setPageError(
        error.response?.data?.message ||
          "Unable to update CRM account."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // Change role.
  const handleRoleChange = (account, newRole) => {
    updateAccountDetails(account, {
      role: newRole,
    });
  };

  // Toggle account permission.
  const handlePermissionToggle = (account, permission) => {
    updateAccountDetails(account, {
      permissions: {
        ...account.permissions,
        [permission]: !account.permissions[permission],
      },
    });
  };

  // Activate or revoke account.
  const handleRevokeToggle = async (account) => {
    const newStatus =
      account.status === "Active"
        ? "Inactive"
        : "Active";

    const actionLabel =
      newStatus === "Inactive"
        ? "revoke"
        : "restore";

    if (
      !window.confirm(
        `Are you sure you want to ${actionLabel} ${account.name}'s account?`
      )
    ) {
      return;
    }

    try {
      setPageError("");
      setUpdatingId(account.id);

      await api.patch(
        `/admin/crm-users/${account.id}/status`,
        { accountStatus: newStatus },
        getAuthConfig()
      );

      await loadData();
    } catch (error) {
      console.error("CRM status update error:", error);

      setPageError(
        error.response?.data?.message ||
          "Unable to update CRM account status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6FB] text-slate-800">

      <AdminSidebar
        sidebarOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <main className="min-h-screen lg:ml-64">

        {/* Top navigation */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-xl sm:px-6">

          <div className="flex items-center gap-3">

            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu size={22} />
            </button>

            <div>
              <p className="text-sm font-bold tracking-tight text-[#101C45]">
                CRM Management
              </p>
              <p className="hidden text-[11px] text-slate-400 sm:block">
                Admin / CRM Accounts
              </p>
            </div>

          </div>

          <div className="flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            <span className="text-xs font-semibold text-emerald-700">
              System Online
            </span>
          </div>

        </header>

        <div className="space-y-7 p-4 sm:p-6 lg:p-8">

          {/* Page heading */}
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#101C45] via-[#172C60] to-[#243F79] p-6 text-white shadow-xl shadow-blue-950/10 sm:p-8">

            <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/5" />
            <div className="pointer-events-none absolute -bottom-32 right-36 h-64 w-64 rounded-full bg-orange-400/10 blur-3xl" />

            <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">

              <div className="max-w-xl">

                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-blue-100">
                  <Sparkles size={14} className="text-orange-300" />
                  SeatSip Administration
                </div>

                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  CRM Account Management
                </h1>

                <p className="mt-2 max-w-lg text-sm leading-6 text-blue-100/75">
                  Manage your team, assign shops, configure permissions
                  and control access across your SeatSip platform.
                </p>

              </div>

              <div className="flex flex-wrap gap-3">

                <button
                  type="button"
                  onClick={loadData}
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/20 disabled:opacity-50"
                >
                  <RefreshCw
                    size={17}
                    className={loading ? "animate-spin" : ""}
                  />
                  Refresh
                </button>

                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F46B0A] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-orange-950/20 transition hover:bg-[#df5d05] active:scale-[0.98]"
                >
                  <Plus size={19} />
                  Create CRM Account
                </button>

              </div>

            </div>
          </section>

          {/* Error message */}
          {pageError && (
            <div className="flex items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <div className="flex items-start gap-2">
                <CircleAlert size={18} className="mt-0.5 shrink-0" />
                <p>{pageError}</p>
              </div>

              <button
                type="button"
                onClick={() => setPageError("")}
                aria-label="Close error"
                className="rounded-lg p-1 hover:bg-red-100"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {/* Statistics */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <div className="group rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-200/60">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                  <Users size={22} />
                </div>
                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-blue-700">
                  Overall
                </span>
              </div>

              <p className="mt-5 text-sm font-medium text-slate-500">
                Total CRM Accounts
              </p>

              <h3 className="mt-1 text-3xl font-bold tracking-tight text-[#101C45]">
                {accounts.length}
              </h3>

              <p className="mt-2 text-xs text-slate-400">
                Registered team accounts
              </p>
            </div>

            <div className="group rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-200/60">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <UserCheck size={22} />
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                  Enabled
                </span>
              </div>

              <p className="mt-5 text-sm font-medium text-slate-500">
                Active Accounts
              </p>

              <h3 className="mt-1 text-3xl font-bold tracking-tight text-emerald-700">
                {activeCount}
              </h3>

              <p className="mt-2 text-xs text-slate-400">
                Accounts with active access
              </p>
            </div>

            <div className="group rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-200/60">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
                  <UserX size={22} />
                </div>
                <span className="rounded-full bg-red-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-red-600">
                  Restricted
                </span>
              </div>

              <p className="mt-5 text-sm font-medium text-slate-500">
                Revoked Accounts
              </p>

              <h3 className="mt-1 text-3xl font-bold tracking-tight text-red-600">
                {revokedCount}
              </h3>

              <p className="mt-2 text-xs text-slate-400">
                Accounts without active access
              </p>
            </div>

            <div className="group rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-200/60">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                  <BriefcaseBusiness size={22} />
                </div>
                <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-violet-700">
                  Team
                </span>
              </div>

              <p className="mt-5 text-sm font-medium text-slate-500">
                Managers & Admin Roles
              </p>

              <h3 className="mt-1 text-3xl font-bold tracking-tight text-violet-700">
                {managerCount}
              </h3>

              <p className="mt-2 text-xs text-slate-400">
                Non-staff CRM accounts
              </p>
            </div>

          </section>

          {/* Search and filters */}
          <section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5">

            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">

              <div className="relative w-full xl:max-w-md">
                <Search
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="text"
                  value={searchQuery}
                  onChange={(event) =>
                    setSearchQuery(event.target.value)
                  }
                  placeholder="Search by name, email, role or shop..."
                  className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-[#F46B0A] focus:bg-white focus:ring-4 focus:ring-orange-100/70"
                />

                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                    aria-label="Clear search"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">

                <div className="mr-1 flex items-center gap-2 text-xs font-semibold text-slate-400">
                  <SlidersHorizontal size={15} />
                  FILTER
                </div>

                {[
                  { key: "all", label: "All Accounts" },
                  { key: "managers", label: "Managers" },
                  { key: "staff", label: "Staff" },
                ].map((filter) => (
                  <button
                    key={filter.key}
                    type="button"
                    onClick={() => setActiveFilter(filter.key)}
                    className={`rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                      activeFilter === filter.key
                        ? "bg-[#101C45] text-white shadow-md shadow-blue-950/15"
                        : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {filter.label}
                  </button>
                ))}

              </div>

            </div>
          </section>

          {/* CRM account list */}
          <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">

            <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center">

              <div>
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-[#F46B0A]">
                    <Users size={18} />
                  </div>

                  <div>
                    <h3 className="font-bold text-[#101C45]">
                      CRM Team Directory
                    </h3>

                    <p className="mt-0.5 text-xs text-slate-400">
                      Manage team members and their access permissions.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 self-start rounded-xl border border-blue-100 bg-blue-50 px-3 py-2 sm:self-center">
                <Activity size={15} className="text-blue-600" />
                <span className="text-xs font-bold text-blue-700">
                  {filteredAccounts.length} Accounts Found
                </span>
              </div>

            </div>

            {loading ? (
              <div className="flex min-h-64 flex-col items-center justify-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50">
                  <LoaderCircle
                    size={25}
                    className="animate-spin text-[#101C45]"
                  />
                </div>

                <p className="text-sm font-semibold text-slate-600">
                  Loading CRM accounts...
                </p>

                <p className="text-xs text-slate-400">
                  Fetching your team information
                </p>
              </div>
            ) : filteredAccounts.length === 0 ? (
              <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center">

                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <Users size={30} />
                </div>

                <h4 className="mt-4 font-bold text-[#101C45]">
                  No CRM accounts found
                </h4>

                <p className="mt-1 max-w-sm text-sm text-slate-400">
                  {searchQuery
                    ? "Try another search term or change your filters."
                    : "Create your first CRM account to start managing your team."}
                </p>

                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setActiveFilter("all");
                    }}
                    className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
                  >
                    <RotateCcw size={15} />
                    Clear Filters
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#F46B0A] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-orange-600"
                  >
                    <Plus size={16} />
                    Create CRM Account
                  </button>
                )}

              </div>
            ) : (
              <div className="overflow-x-auto">

                <table className="w-full min-w-[1050px] text-left">

                  <thead className="bg-slate-50/80">
                    <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="px-5 py-4">
                        Team Member
                      </th>

                      <th className="px-5 py-4">
                        Role
                      </th>

                      <th className="px-5 py-4">
                        Access Permissions
                      </th>

                      <th className="px-5 py-4">
                        Account Status
                      </th>

                      <th className="px-5 py-4 text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">

                    {filteredAccounts.map((account) => {
                      const permissions =
                        getEnabledPermissions(account.permissions);

                      const isUpdating =
                        updatingId === account.id;

                      return (
                        <tr
                          key={account.id}
                          className="group transition-colors hover:bg-slate-50/80"
                        >

                          {/* Account information */}
                          <td className="px-5 py-5">
                            <div className="flex items-center gap-3">

                              {/* CRM profile picture with initials fallback */}
                              <div className="relative h-11 w-11 shrink-0">

                                {account.profilePicture ? (
                                  <img
                                    src={account.profilePicture}
                                    alt={`${account.name}'s profile`}
                                    className="h-11 w-11 rounded-2xl object-cover ring-1 ring-slate-200"
                                    onError={(event) => {
                                      event.currentTarget.style.display =
                                        "none";

                                      const fallback =
                                        event.currentTarget.nextElementSibling;

                                      if (fallback) {
                                        fallback.style.display = "flex";
                                      }
                                    }}
                                  />
                                ) : null}

                                <div
                                  className={`${
                                    account.profilePicture
                                      ? "hidden"
                                      : "flex"
                                  } h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#172C60] to-[#34518D] text-sm font-bold text-white shadow-sm`}
                                >
                                  {getInitials(account.name)}
                                </div>

                                <span
                                  className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white ${
                                    account.status === "Active"
                                      ? "bg-emerald-500"
                                      : "bg-red-500"
                                  }`}
                                />

                              </div>

                              <div className="min-w-0">
                                <p className="font-bold text-[#101C45]">
                                  {account.name}
                                </p>

                                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                                  <Mail size={12} />
                                  {account.email}
                                </p>

                                <p className="mt-1 flex max-w-[260px] items-center gap-1.5 truncate text-xs text-slate-400">
                                  <Store size={12} className="shrink-0" />
                                  {account.shop}
                                </p>
                              </div>

                            </div>
                          </td>

                          {/* Role */}
                          <td className="px-5 py-5">
                            <div className="flex flex-col items-start gap-2">

                              <span
                                className={`inline-flex items-center rounded-lg border px-2.5 py-1.5 text-[11px] font-bold ${getRoleStyle(account.role)}`}
                              >
                                {account.role}
                              </span>

                              <div className="relative">
                                <select
                                  value={account.role}
                                  disabled={isUpdating}
                                  onChange={(event) =>
                                    handleRoleChange(
                                      account,
                                      event.target.value
                                    )
                                  }
                                  className="w-32 appearance-none rounded-lg border border-slate-200 bg-white py-1.5 pl-2.5 pr-7 text-[10px] font-semibold text-slate-600 outline-none transition focus:border-[#F46B0A] disabled:opacity-50"
                                >
                                  {ROLE_OPTIONS.map((role) => (
                                    <option key={role} value={role}>
                                      {role}
                                    </option>
                                  ))}
                                </select>

                                <ChevronDown
                                  size={13}
                                  className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-slate-400"
                                />
                              </div>

                            </div>
                          </td>

                          {/* Permissions */}
                          <td className="px-5 py-5">
                            <div className="max-w-[260px]">

                              {permissions.length === 0 ? (
                                <span className="text-xs text-slate-400">
                                  No permissions assigned
                                </span>
                              ) : (
                                <div className="flex flex-wrap gap-1.5">
                                  {permissions.slice(0, 3).map((permission) => (
                                    <span
                                      key={permission}
                                      className="rounded-md border border-slate-100 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-600"
                                    >
                                      {permission}
                                    </span>
                                  ))}

                                  {permissions.length > 3 && (
                                    <span className="rounded-md bg-orange-50 px-2 py-1 text-[10px] font-bold text-orange-700">
                                      +{permissions.length - 3} more
                                    </span>
                                  )}
                                </div>
                              )}

                              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-2">
                                {PERMISSION_OPTIONS.map((permission) => (
                                  <label
                                    key={permission}
                                    className="flex cursor-pointer items-center gap-1.5 text-[10px] text-slate-500"
                                    title={`Toggle ${getPermissionLabel(permission)}`}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={Boolean(
                                        account.permissions?.[permission]
                                      )}
                                      disabled={isUpdating}
                                      onChange={() =>
                                        handlePermissionToggle(
                                          account,
                                          permission
                                        )
                                      }
                                      className="h-3.5 w-3.5 rounded accent-[#F46B0A] disabled:opacity-50"
                                    />

                                    {permission === "All"
                                      ? "All"
                                      : getPermissionLabel(permission)}
                                  </label>
                                ))}
                              </div>

                            </div>
                          </td>

                          {/* Status */}
                          <td className="px-5 py-5">
                            <span
                              className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-bold ${
                                account.status === "Active"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-red-50 text-red-700"
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  account.status === "Active"
                                    ? "bg-emerald-500"
                                    : "bg-red-500"
                                }`}
                              />
                              {account.status}
                            </span>
                          </td>

                          {/* Actions */}
                          <td className="px-5 py-5 text-right">
                            <div className="inline-flex items-center gap-2">

                              <button
                                type="button"
                                onClick={() => openEditModal(account)}
                                disabled={isUpdating}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50"
                              >
                                <Pencil size={13} />
                                Edit
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  handleRevokeToggle(account)
                                }
                                disabled={isUpdating}
                                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition disabled:opacity-50 ${
                                  account.status === "Active"
                                    ? "bg-red-50 text-red-600 hover:bg-red-100"
                                    : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                }`}
                              >
                                {isUpdating ? (
                                  <LoaderCircle
                                    size={13}
                                    className="animate-spin"
                                  />
                                ) : account.status === "Active" ? (
                                  <LockKeyhole size={13} />
                                ) : (
                                  <ShieldCheck size={13} />
                                )}

                                {account.status === "Active"
                                  ? "Revoke"
                                  : "Restore"}
                              </button>

                            </div>
                          </td>

                        </tr>
                      );
                    })}

                  </tbody>
                </table>

              </div>
            )}

            {!loading && filteredAccounts.length > 0 && (
              <div className="flex flex-col justify-between gap-2 border-t border-slate-100 bg-slate-50/50 px-5 py-3 sm:flex-row sm:items-center">
                <p className="text-xs text-slate-400">
                  Showing{" "}
                  <span className="font-bold text-slate-600">
                    {filteredAccounts.length}
                  </span>{" "}
                  of{" "}
                  <span className="font-bold text-slate-600">
                    {accounts.length}
                  </span>{" "}
                  CRM accounts
                </p>

                <p className="flex items-center gap-1.5 text-xs text-slate-400">
                  <ShieldCheck size={13} className="text-emerald-600" />
                  Account information synced with database
                </p>
              </div>
            )}

          </section>

          {/* Footer note */}
          <div className="flex items-center justify-center gap-2 pb-2 text-center text-xs text-slate-400">
            <ShieldCheck size={14} />
            <span>SeatSip Admin Portal · Secure CRM Access Management</span>
          </div>

        </div>
      </main>

      {/* Create / Edit CRM Account Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#08132F]/65 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >

          <div className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">

            {/* Modal header */}
            <div className="relative shrink-0 overflow-hidden bg-gradient-to-r from-[#101C45] to-[#263F78] px-5 py-6 text-white sm:px-7">

              <div className="pointer-events-none absolute -right-8 -top-20 h-48 w-48 rounded-full border-[25px] border-white/5" />

              <div className="relative z-10 flex items-center justify-between">

                <div className="flex items-center gap-3">

                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-orange-300">
                    {editingAccount ? (
                      <Pencil size={23} />
                    ) : (
                      <UserRound size={24} />
                    )}
                  </div>

                  <div>
                    <h2 className="text-lg font-bold sm:text-xl">
                      {editingAccount
                        ? "Edit CRM Account"
                        : "Create CRM Account"}
                    </h2>

                    <p className="mt-1 text-xs text-blue-100/75">
                      {editingAccount
                        ? "Update account information and access settings."
                        : "Add a new team member to your SeatSip platform."}
                    </p>
                  </div>

                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl bg-white/10 p-2.5 text-white transition hover:bg-white/20 disabled:opacity-50"
                  aria-label="Close modal"
                >
                  <X size={20} />
                </button>

              </div>

            </div>

            {/* Modal form */}
            <form
              onSubmit={handleSaveAccount}
              className="flex min-h-0 flex-1 flex-col"
            >

              <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-7">

                {/* Personal information */}
                <section>

                  <div className="mb-4 flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                      <UserRound size={16} />
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-[#101C45]">
                        Personal Information
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Basic CRM account details
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                    <div>
                      <label className="mb-2 block text-xs font-bold text-slate-600">
                        Full Name <span className="text-red-500">*</span>
                      </label>

                      <input
                        type="text"
                        required
                        value={form.name}
                        onChange={(event) =>
                          handleFormChange("name", event.target.value)
                        }
                        placeholder="Enter full name"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-[#F46B0A] focus:bg-white focus:ring-4 focus:ring-orange-100/70"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-bold text-slate-600">
                        Email Address <span className="text-red-500">*</span>
                      </label>

                      <input
                        type="email"
                        required
                        value={form.email}
                        onChange={(event) =>
                          handleFormChange("email", event.target.value)
                        }
                        placeholder="example@seatsip.com"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-[#F46B0A] focus:bg-white focus:ring-4 focus:ring-orange-100/70"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-2 block text-xs font-bold text-slate-600">
                        Password{" "}
                        {!editingAccount && (
                          <span className="text-red-500">*</span>
                        )}
                      </label>

                      <div className="relative">
                        <KeyRound
                          size={17}
                          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                        />

                        <input
                          type="password"
                          required={!editingAccount}
                          minLength={8}
                          value={form.password}
                          onChange={(event) =>
                            handleFormChange(
                              "password",
                              event.target.value
                            )
                          }
                          placeholder={
                            editingAccount
                              ? "Leave blank to keep current password"
                              : "Enter a password (minimum 8 characters)"
                          }
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-[#F46B0A] focus:bg-white focus:ring-4 focus:ring-orange-100/70"
                        />
                      </div>

                      {editingAccount && (
                        <p className="mt-1.5 text-[11px] text-slate-400">
                          Leave this field empty if you do not want to change the password.
                        </p>
                      )}
                    </div>

                  </div>
                </section>

                <div className="border-t border-slate-100" />

                {/* Role and cafe assignments */}
                <section>

                  <div className="mb-4 flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-700">
                      <BriefcaseBusiness size={16} />
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-[#101C45]">
                        Role & Shop Assignment
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Configure the user's responsibilities
                      </p>
                    </div>
                  </div>

                  <div className="mb-5">
                    <label className="mb-2 block text-xs font-bold text-slate-600">
                      CRM Role
                    </label>

                    <select
                      value={form.role}
                      onChange={(event) =>
                        handleFormChange("role", event.target.value)
                      }
                      className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm outline-none transition focus:border-[#F46B0A] focus:bg-white focus:ring-4 focus:ring-orange-100/70"
                    >
                      {ROLE_OPTIONS.map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="rounded-2xl border border-slate-200 p-4">

                    <div className="mb-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Store size={17} className="text-[#F46B0A]" />
                        <span className="text-xs font-bold text-slate-700">
                          Assign Shops
                        </span>
                      </div>

                      <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[10px] font-bold text-orange-700">
                        {form.cafeIds.length} Selected
                      </span>
                    </div>

                    <div className="max-h-48 space-y-2 overflow-y-auto">

                      {cafes.length === 0 ? (
                        <div className="rounded-xl bg-slate-50 px-3 py-5 text-center">
                          <Building2
                            size={24}
                            className="mx-auto text-slate-300"
                          />
                          <p className="mt-2 text-xs text-slate-500">
                            No shops found.
                          </p>
                          <p className="mt-1 text-[11px] text-slate-400">
                            Add a shop in Shop Management first.
                          </p>
                        </div>
                      ) : (
                        cafes.map((cafe) => {
                          const selected =
                            form.cafeIds.includes(cafe._id);

                          return (
                            <label
                              key={cafe._id}
                              className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 transition ${
                                selected
                                  ? "border-orange-200 bg-orange-50/60"
                                  : "border-slate-100 bg-slate-50/50 hover:border-slate-200"
                              }`}
                            >
                              <div className="flex min-w-0 items-center gap-3">

                                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                                  selected
                                    ? "bg-orange-100 text-orange-700"
                                    : "bg-white text-slate-400"
                                }`}>
                                  <Store size={17} />
                                </div>

                                <div className="min-w-0">
                                  <p className="truncate text-xs font-bold text-slate-700">
                                    {cafe.cafeName}
                                  </p>
                                  <p className="mt-0.5 text-[10px] text-slate-400">
                                    {cafe.address || "Shop location"}
                                  </p>
                                </div>

                              </div>

                              <input
                                type="checkbox"
                                checked={selected}
                                onChange={() =>
                                  handleCafeToggle(cafe._id)
                                }
                                className="h-4 w-4 shrink-0 accent-[#F46B0A]"
                              />
                            </label>
                          );
                        })
                      )}

                    </div>

                    <p className="mt-3 text-[11px] text-slate-400">
                      Select the cafes this CRM user is allowed to manage.
                    </p>

                  </div>
                </section>

                <div className="border-t border-slate-100" />

                {/* Permissions */}
                <section>

                  <div className="mb-4 flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                      <ShieldCheck size={17} />
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-[#101C45]">
                        Access Permissions
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Choose which CRM modules this user can access
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">

                    {PERMISSION_OPTIONS.map((permission) => {
                      const selected =
                        Boolean(form.permissions[permission]);

                      return (
                        <label
                          key={permission}
                          className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${
                            selected
                              ? "border-emerald-200 bg-emerald-50/60"
                              : "border-slate-200 bg-white hover:bg-slate-50"
                          }`}
                        >

                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() =>
                              handleFormPermission(permission)
                            }
                            className="sr-only"
                          />

                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                              selected
                                ? "border-emerald-600 bg-emerald-600 text-white"
                                : "border-slate-300 bg-white text-transparent"
                            }`}
                          >
                            <Check size={13} strokeWidth={3} />
                          </span>

                          <span className="min-w-0 flex-1">
                            <span className="block text-xs font-bold text-slate-700">
                              {getPermissionLabel(permission)}
                            </span>
                            <span className="mt-0.5 block text-[10px] text-slate-400">
                              {permission === "All"
                                ? "Access to all available modules"
                                : `Manage ${getPermissionLabel(permission).toLowerCase()}`}
                            </span>
                          </span>

                        </label>
                      );
                    })}

                  </div>

                </section>

                <div className="border-t border-slate-100" />

                {/* Account status */}
                <section>

                  <div className="mb-3 flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                      <Shield size={16} />
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-[#101C45]">
                        Account Status
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Control CRM login availability
                      </p>
                    </div>
                  </div>

                  <select
                    value={form.accountStatus}
                    onChange={(event) =>
                      handleFormChange(
                        "accountStatus",
                        event.target.value
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm outline-none transition focus:border-[#F46B0A] focus:bg-white focus:ring-4 focus:ring-orange-100/70"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>

                </section>

                {/* Error */}
                {modalError && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    <CircleAlert
                      size={17}
                      className="mt-0.5 shrink-0"
                    />
                    {modalError}
                  </div>
                )}

              </div>

              {/* Modal footer */}
              <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/80 px-5 py-4 sm:flex-row sm:justify-end sm:px-7">

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F46B0A] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-orange-900/10 transition hover:bg-[#df5d05] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <LoaderCircle
                        size={17}
                        className="animate-spin"
                      />
                      Saving...
                    </>
                  ) : (
                    <>
                      {editingAccount ? (
                        <Check size={17} />
                      ) : (
                        <Plus size={18} />
                      )}

                      {editingAccount
                        ? "Save Changes"
                        : "Create Account"}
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
