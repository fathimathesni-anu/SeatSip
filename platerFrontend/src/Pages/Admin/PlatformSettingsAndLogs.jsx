
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Search,
  Menu,
  RefreshCw,
  Save,
  RotateCcw,
  ShieldCheck,
  Settings,
  Store,
  Wrench,
  Mail,
  AlertTriangle,
  CalendarDays,
  MessageSquare,
  Activity,
  Clock,
  User,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  XCircle,
  LoaderCircle,
  History,
  SlidersHorizontal,
  Bell,
  LockKeyhole,
  Globe,
  Zap,
  CircleCheck,
  ArrowUpRight,
  Eye,
  ShieldAlert,
  Sparkles,
  X,
  Server,
  Building2,
  FileClock,
} from "lucide-react";

import AdminSidebar from "../../Components/Admin/AdminSidebar";
import api from "../../services/api";

// ========================================
// DEFAULT PLATFORM SETTINGS
// ========================================

const DEFAULT_SETTINGS = {
  allPlatformsAccess: true,
  adminAccessControl: true,
  shopAutoApproval: false,
  systemMaintenanceMode: false,
  emailAlerts: true,
  systemWarnings: true,
  dailyPerformanceSummary: true,
  smsBroadcasts: false,
};

// ========================================
// SETTINGS CONFIGURATION
// ========================================

const SETTINGS_SECTIONS = [
  {
    title: "Platform Access",
    description: "Control administrator access and platform permissions.",
    icon: ShieldCheck,
    accent: "blue",
    settings: [
      {
        key: "allPlatformsAccess",
        label: "All Platforms Access",
        description: "Allow administrators to access all platform modules.",
        icon: Globe,
      },
      {
        key: "adminAccessControl",
        label: "Admin Access Control",
        description: "Enable additional administrator access-control policies.",
        icon: LockKeyhole,
      },
    ],
  },
  {
    title: "Shop Management",
    description: "Configure how new shops join the SeatSip network.",
    icon: Store,
    accent: "orange",
    settings: [
      {
        key: "shopAutoApproval",
        label: "Shop Auto Approval",
        description: "Automatically approve newly registered shops.",
        icon: Building2,
      },
    ],
  },
  {
    title: "System Controls",
    description: "Manage platform availability and maintenance operations.",
    icon: Wrench,
    accent: "purple",
    settings: [
      {
        key: "systemMaintenanceMode",
        label: "System Maintenance Mode",
        description: "Enable maintenance mode for the customer-facing platform.",
        icon: Server,
        warning: true,
      },
    ],
  },
  {
    title: "Notifications",
    description: "Choose which platform notifications should be enabled.",
    icon: Bell,
    accent: "green",
    settings: [
      {
        key: "emailAlerts",
        label: "Email Alerts",
        description: "Enable email notifications for important platform events.",
        icon: Mail,
      },
      {
        key: "systemWarnings",
        label: "System Warnings",
        description: "Enable notifications for system warnings and issues.",
        icon: AlertTriangle,
      },
      {
        key: "dailyPerformanceSummary",
        label: "Daily Performance Summary",
        description: "Enable daily platform performance summary notifications.",
        icon: CalendarDays,
      },
      {
        key: "smsBroadcasts",
        label: "SMS Broadcasts",
        description: "Enable SMS broadcast notifications.",
        icon: MessageSquare,
      },
    ],
  },
];

// ========================================
// LOG FILTERS
// ========================================

const LOG_FILTERS = [
  "All Logs",
  "System",
  "Security",
  "Activity",
];

// ========================================
// FORMAT HELPERS
// ========================================

const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "—";
  }

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const formatSettingName = (key) => {
  const setting = SETTINGS_SECTIONS
    .flatMap((section) => section.settings)
    .find((item) => item.key === key);

  if (setting) return setting.label;

  return String(key)
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (letter) => letter.toUpperCase());
};

const getAuthConfig = () => {
  const token = localStorage.getItem("adminToken");

  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
};

// ========================================
// ACTIVITY LOG HELPERS
// ========================================

const getLogChanges = (log) => {
  const changes = log?.changes || {};

  if (
    changes.changedSettings &&
    Object.keys(changes.changedSettings).length > 0
  ) {
    return Object.entries(changes.changedSettings).map(
      ([key, values]) => ({
        key,
        previousValue: values?.previousValue,
        newValue: values?.newValue,
      })
    );
  }

  if (changes.before && changes.after) {
    return Object.keys(changes.after)
      .filter(
        (key) => changes.before[key] !== changes.after[key]
      )
      .map((key) => ({
        key,
        previousValue: changes.before[key],
        newValue: changes.after[key],
      }));
  }

  return [];
};

const getValueLabel = (value) => {
  if (value === true) return "Enabled";
  if (value === false) return "Disabled";

  return value == null ? "—" : String(value);
};

const getCategoryStyle = (category) => {
  switch (category) {
    case "Security":
      return "border-red-100 bg-red-50 text-red-700";

    case "System":
      return "border-blue-100 bg-blue-50 text-blue-700";

    default:
      return "border-orange-100 bg-orange-50 text-orange-700";
  }
};

const getCategoryIcon = (category) => {
  switch (category) {
    case "Security":
      return ShieldAlert;

    case "System":
      return Server;

    default:
      return Activity;
  }
};

// ========================================
// MAIN COMPONENT
// ========================================

export default function PlatformSettingsAndLogs() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Settings
  const [settings, setSettings] = useState({
    ...DEFAULT_SETTINGS,
  });

  const [savedSettings, setSavedSettings] = useState({
    ...DEFAULT_SETTINGS,
  });

  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [settingsError, setSettingsError] = useState("");
  const [saving, setSaving] = useState(false);

  // Activity logs
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(true);
  const [logsError, setLogsError] = useState("");

  // Filters
  const [activeFilter, setActiveFilter] = useState("All Logs");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedLog, setExpandedLog] = useState(null);

  // Toast
  const [toast, setToast] = useState({
    type: "",
    message: "",
  });

  // ========================================
  // AUTH CONFIGURATION
  // ========================================

  const getRequestConfig = useCallback(() => {
    return getAuthConfig();
  }, []);

  // ========================================
  // FETCH PLATFORM SETTINGS
  // ========================================

  const fetchPlatformSettings = useCallback(async () => {
    setSettingsLoading(true);
    setSettingsError("");
    setSettingsLoaded(false);

    try {
      const response = await api.get(
        "/admin/settings/platform",
        getRequestConfig()
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message ||
            "Unable to load platform settings."
        );
      }

      const backendSettings = response.data.data;

      if (
        !backendSettings ||
        typeof backendSettings !== "object" ||
        Array.isArray(backendSettings)
      ) {
        throw new Error("Invalid platform settings response.");
      }

      const validatedSettings = {};

      Object.keys(DEFAULT_SETTINGS).forEach((key) => {
        const value = backendSettings[key];

        if (typeof value !== "boolean") {
          throw new Error(
            `Invalid value received for ${formatSettingName(key)}.`
          );
        }

        validatedSettings[key] = value;
      });

      setSettings(validatedSettings);
      setSavedSettings(validatedSettings);
      setSettingsLoaded(true);
      setSettingsError("");

      return true;
    } catch (error) {
      console.error("FETCH PLATFORM SETTINGS ERROR:", error);

      setSettingsError(
        error.response?.data?.message ||
          error.message ||
          "Failed to load platform settings."
      );

      setSettingsLoaded(false);

      return false;
    } finally {
      setSettingsLoading(false);
    }
  }, [getRequestConfig]);

  // ========================================
  // FETCH ACTIVITY LOGS
  // ========================================

  const fetchActivityLogs = useCallback(async () => {
    setLogsLoading(true);
    setLogsError("");

    try {
      const response = await api.get(
        "/admin/activity-logs?limit=100",
        getRequestConfig()
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message ||
            "Unable to load activity logs."
        );
      }

      const activityLogs = response.data.data;

      setLogs(
        Array.isArray(activityLogs) ? activityLogs : []
      );

      setLogsError("");

      return true;
    } catch (error) {
      console.error("FETCH ACTIVITY LOGS ERROR:", error);

      setLogsError(
        error.response?.data?.message ||
          error.message ||
          "Failed to load activity logs."
      );

      return false;
    } finally {
      setLogsLoading(false);
    }
  }, [getRequestConfig]);

  // ========================================
  // INITIAL DATA LOAD
  // ========================================

  useEffect(() => {
    fetchPlatformSettings();
    fetchActivityLogs();
  }, [fetchPlatformSettings, fetchActivityLogs]);

  // ========================================
  // TOAST
  // ========================================

  const showToast = (type, message) => {
    setToast({ type, message });
  };

  // ========================================
  // HANDLE SETTING CHANGE
  // ========================================

  const handleSettingChange = (key) => {
    setSettings((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
  };

  // ========================================
  // RESET SETTINGS
  // ========================================

  const handleResetSettings = () => {
    if (!settingsLoaded || saving) return;

    setSettings({ ...DEFAULT_SETTINGS });

    showToast(
      "success",
      "Default values restored. Click Save Settings to apply them."
    );
  };

  // ========================================
  // SAVE PLATFORM SETTINGS
  // ========================================

  const handleSaveSettings = async () => {
    if (!settingsLoaded || saving || settingsError) return;

    setSaving(true);
    setToast({ type: "", message: "" });

    try {
      const payload = {};

      Object.keys(DEFAULT_SETTINGS).forEach((key) => {
        payload[key] = settings[key];
      });

      const response = await api.put(
        "/admin/settings/platform",
        payload,
        getRequestConfig()
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message ||
            "Unable to save platform settings."
        );
      }

      const savedData = response.data.data;

      if (
        !savedData ||
        typeof savedData !== "object" ||
        Array.isArray(savedData)
      ) {
        throw new Error("Invalid settings response received after saving.");
      }

      const validatedSettings = {};

      Object.keys(DEFAULT_SETTINGS).forEach((key) => {
        if (typeof savedData[key] !== "boolean") {
          throw new Error(
            `Invalid saved value for ${formatSettingName(key)}.`
          );
        }

        validatedSettings[key] = savedData[key];
      });

      setSettings(validatedSettings);
      setSavedSettings(validatedSettings);

      showToast(
        "success",
        response.data.message ||
          "Platform settings saved successfully."
      );

      const logsRefreshed = await fetchActivityLogs();

      if (!logsRefreshed) {
        showToast(
          "success",
          "Settings saved successfully, but activity logs could not be refreshed."
        );
      }
    } catch (error) {
      console.error("SAVE PLATFORM SETTINGS ERROR:", error);

      showToast(
        "error",
        error.response?.data?.message ||
          error.message ||
          "Failed to save platform settings."
      );
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // REFRESH ALL DATA
  // ========================================

  const handleRefresh = async () => {
    if (settingsLoading || logsLoading) return;

    const results = await Promise.all([
      fetchPlatformSettings(),
      fetchActivityLogs(),
    ]);

    if (results.every(Boolean)) {
      showToast("success", "Platform data refreshed successfully.");
    } else {
      showToast(
        "error",
        "Some platform data could not be refreshed. Check the error messages."
      );
    }
  };

  // ========================================
  // UNSAVED CHANGES
  // ========================================

  const hasUnsavedChanges = useMemo(() => {
    if (!settingsLoaded) return false;

    return Object.keys(DEFAULT_SETTINGS).some(
      (key) => settings[key] !== savedSettings[key]
    );
  }, [settings, savedSettings, settingsLoaded]);

  // ========================================
  // FILTER ACTIVITY LOGS
  // ========================================

  const filteredLogs = useMemo(() => {
    const search = searchQuery.trim().toLowerCase();

    return logs.filter((log) => {
      const category = log.category || "Activity";

      const matchesCategory =
        activeFilter === "All Logs" ||
        category === activeFilter;

      const searchableText = [
        log.title,
        log.description,
        log.tag,
        log.category,
        log.actorName,
        log.actorEmail,
        log.actorRole,
        log.cafeName,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !search || searchableText.includes(search);

      return matchesCategory && matchesSearch;
    });
  }, [logs, activeFilter, searchQuery]);

  // ========================================
  // SUMMARY VALUES
  // ========================================

  const enabledSettingsCount = useMemo(() => {
    return Object.values(settings).filter(
      (value) => value === true
    ).length;
  }, [settings]);

  const disabledSettingsCount = Object.keys(settings).length -
    enabledSettingsCount;

  const maintenanceEnabled = settings.systemMaintenanceMode;

  const totalSettings = Object.keys(DEFAULT_SETTINGS).length;

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="min-h-screen bg-[#F4F6FB] text-slate-800">

      <AdminSidebar
        sidebarOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <main className="min-h-screen min-w-0 w-full lg:ml-64 lg:w-[calc(100%-16rem)]">

        {/* ========================================
            TOP HEADER
        ======================================== */}

        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 px-4 py-4 backdrop-blur-xl md:px-8">
          <div className="flex items-center justify-between gap-4">

            <div className="flex min-w-0 items-center gap-3">

              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="rounded-xl p-2 text-[#101C45] transition hover:bg-slate-100 lg:hidden"
                aria-label="Open sidebar"
              >
                <Menu size={22} />
              </button>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate text-lg font-extrabold tracking-tight text-[#101C45] md:text-xl">
                    Platform Settings
                  </h1>

                  <span className="hidden rounded-full border border-orange-100 bg-orange-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#F46B0A] sm:inline-flex">
                    Super Admin
                  </span>
                </div>

                <p className="mt-1 hidden text-xs text-slate-500 sm:block">
                  Platform configuration and system audit center
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">

              <button
                type="button"
                onClick={handleRefresh}
                disabled={settingsLoading || logsLoading}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-[#101C45] shadow-sm transition hover:border-orange-200 hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-50 sm:px-4 sm:text-sm"
              >
                <RefreshCw
                  size={16}
                  className={
                    settingsLoading || logsLoading
                      ? "animate-spin"
                      : ""
                  }
                />
                <span className="hidden sm:inline">Refresh Data</span>
              </button>

              <div className="hidden h-10 w-10 items-center justify-center rounded-xl bg-[#101C45] text-white shadow-lg shadow-blue-950/10 sm:flex">
                <ShieldCheck size={20} />
              </div>
            </div>
          </div>
        </header>

        <div className="mx-auto w-full max-w-[1500px] space-y-7 p-4 md:p-7 xl:p-9">

          {/* ========================================
              HERO SECTION
          ======================================== */}

          <section className="relative isolate overflow-hidden rounded-[28px] bg-[#101C45] p-6 text-white shadow-xl shadow-blue-950/10 md:p-9">

            <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full border-[45px] border-white/[0.04]" />
            <div className="pointer-events-none absolute -bottom-36 right-32 h-80 w-80 rounded-full bg-[#F46B0A]/10 blur-3xl" />
            <div className="pointer-events-none absolute right-10 top-10 h-24 w-24 rounded-full border border-white/10" />

            <div className="relative z-10 flex flex-col justify-between gap-7 lg:flex-row lg:items-center">

              <div className="max-w-2xl">

                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.08] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-orange-200">
                  <Sparkles size={13} />
                  SeatSip Control Center
                </div>

                <h2 className="text-2xl font-black leading-tight tracking-tight md:text-4xl">
                  One platform.
                  <span className="block text-orange-400">
                    Complete control.
                  </span>
                </h2>

                <p className="mt-4 max-w-xl text-sm leading-6 text-blue-100/75 md:text-base">
                  Manage global platform preferences, control system behaviour,
                  and monitor every important administrative activity from one place.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">

                  <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.08] px-3 py-2 text-xs font-semibold text-white/90">
                    <ShieldCheck size={15} className="text-emerald-400" />
                    Administrator controls
                  </div>

                  <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.08] px-3 py-2 text-xs font-semibold text-white/90">
                    <History size={15} className="text-orange-300" />
                    Audit tracking
                  </div>
                </div>
              </div>

              <div className="grid w-full grid-cols-2 gap-3 lg:max-w-[330px]">

                <div className="rounded-2xl border border-white/10 bg-white/[0.08] p-4 backdrop-blur-sm">
                  <div className="flex items-center justify-between">
                    <Settings size={19} className="text-orange-300" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-100/60">
                      Total
                    </span>
                  </div>

                  <p className="mt-4 text-3xl font-black tabular-nums">
                    {totalSettings}
                  </p>

                  <p className="mt-1 text-xs text-blue-100/65">
                    Platform settings
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/[0.08] p-4 backdrop-blur-sm">
                  <div className="flex items-center justify-between">
                    <CircleCheck size={19} className="text-emerald-400" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-100/60">
                      Active
                    </span>
                  </div>

                  <p className="mt-4 text-3xl font-black tabular-nums">
                    {enabledSettingsCount}
                  </p>

                  <p className="mt-1 text-xs text-blue-100/65">
                    Enabled controls
                  </p>
                </div>

                <div className="col-span-2 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.08] p-4">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                      maintenanceEnabled
                        ? "bg-orange-400/20 text-orange-300"
                        : "bg-emerald-400/15 text-emerald-300"
                    }`}>
                      {maintenanceEnabled ? (
                        <Wrench size={19} />
                      ) : (
                        <Zap size={19} />
                      )}
                    </div>

                    <div>
                      <p className="text-xs font-bold text-white">
                        Platform availability
                      </p>
                      <p className="mt-1 text-[11px] text-blue-100/65">
                        {maintenanceEnabled
                          ? "Maintenance mode enabled"
                          : "Normal operation"}
                      </p>
                    </div>
                  </div>

                  <span className={`rounded-full px-3 py-1.5 text-[10px] font-bold ${
                    maintenanceEnabled
                      ? "bg-orange-400/15 text-orange-200"
                      : "bg-emerald-400/15 text-emerald-300"
                  }`}>
                    {maintenanceEnabled ? "MAINTENANCE" : "OPERATIONAL"}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* ========================================
              TOAST NOTIFICATION
          ======================================== */}

          {toast.message && (
            <div
              role="status"
              className={`flex items-start gap-3 rounded-2xl border p-4 shadow-sm ${
                toast.type === "error"
                  ? "border-red-200 bg-red-50 text-red-700"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
              }`}
            >
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                toast.type === "error"
                  ? "bg-red-100"
                  : "bg-emerald-100"
              }`}>
                {toast.type === "error" ? (
                  <XCircle size={19} />
                ) : (
                  <CheckCircle2 size={19} />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold">
                  {toast.type === "error" ? "Something went wrong" : "All set!"}
                </p>
                <p className="mt-1 text-sm leading-5">
                  {toast.message}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setToast({ type: "", message: "" })}
                className="rounded-lg p-1.5 transition hover:bg-black/5"
                aria-label="Dismiss notification"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {/* ========================================
              QUICK SUMMARY
          ======================================== */}

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <div className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-200/60">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                  <SlidersHorizontal size={21} />
                </div>
                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-700">
                  CONFIGURATION
                </span>
              </div>

              <p className="mt-5 text-3xl font-black tracking-tight text-[#101C45]">
                {totalSettings}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-700">
                Total Settings
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Available platform controls
              </p>
            </div>

            <div className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-200/60">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                  <CheckCircle2 size={21} />
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                  ENABLED
                </span>
              </div>

              <p className="mt-5 text-3xl font-black tracking-tight text-emerald-600">
                {enabledSettingsCount}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-700">
                Enabled Settings
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Currently active controls
              </p>
            </div>

            <div className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-200/60">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
                  <XCircle size={21} />
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">
                  DISABLED
                </span>
              </div>

              <p className="mt-5 text-3xl font-black tracking-tight text-[#101C45]">
                {disabledSettingsCount}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-700">
                Disabled Settings
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Currently inactive controls
              </p>
            </div>

            <div className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-200/60">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-[#F46B0A]">
                  <FileClock size={21} />
                </div>
                <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[10px] font-bold text-orange-700">
                  AUDIT
                </span>
              </div>

              <p className="mt-5 text-3xl font-black tracking-tight text-[#101C45]">
                {logs.length}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-700">
                Activity Records
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Records currently loaded
              </p>
            </div>
          </section>

          {/* ========================================
              PLATFORM SETTINGS
          ======================================== */}

          <section className="overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-sm">

            {/* SECTION HEADER */}

            <div className="relative overflow-hidden border-b border-slate-100 px-5 py-6 md:px-7">

              <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-orange-50/80 blur-2xl" />

              <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#101C45] text-white shadow-lg shadow-blue-950/10">
                    <Settings size={23} />
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-extrabold tracking-tight text-[#101C45] md:text-xl">
                        Platform Configuration
                      </h2>

                      {settingsLoaded && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Loaded
                        </span>
                      )}
                    </div>

                    <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500 md:text-sm">
                      Fine-tune how SeatSip operates across all shops and platform modules.
                    </p>
                  </div>
                </div>

                {hasUnsavedChanges && (
                  <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-orange-500" />
                    Unsaved changes
                  </div>
                )}
              </div>

              {settingsLoaded && (
                <div className="relative mt-6">
                  <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-slate-500">
                    <span>Active configuration</span>
                    <span>
                      {enabledSettingsCount} of {totalSettings} enabled
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#101C45] to-[#F46B0A] transition-all duration-500"
                      style={{
                        width: `${(enabledSettingsCount / totalSettings) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* SETTINGS ERROR */}

            {settingsError && (
              <div className="m-5 flex flex-col gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center sm:justify-between">

                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
                    <AlertTriangle size={20} />
                  </div>

                  <div>
                    <p className="text-sm font-bold text-red-800">
                      Unable to load platform settings
                    </p>
                    <p className="mt-1 text-sm leading-5 text-red-700">
                      {settingsError}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={fetchPlatformSettings}
                  disabled={settingsLoading}
                  className="rounded-xl border border-red-200 bg-white px-4 py-2.5 text-xs font-bold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                >
                  Try Again
                </button>
              </div>
            )}

            {/* SETTINGS LOADING */}

            {settingsLoading ? (
              <div className="flex min-h-[300px] flex-col items-center justify-center gap-4 p-10">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-[#F46B0A]">
                  <LoaderCircle size={27} className="animate-spin" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-bold text-[#101C45]">
                    Loading platform configuration
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Fetching your latest settings...
                  </p>
                </div>
              </div>
            ) : settingsLoaded ? (

              <div className="space-y-0">

                {SETTINGS_SECTIONS.map((section, sectionIndex) => {
                  const SectionIcon = section.icon;

                  const accentStyles = {
                    blue: "bg-blue-50 text-blue-700",
                    orange: "bg-orange-50 text-orange-700",
                    purple: "bg-purple-50 text-purple-700",
                    green: "bg-emerald-50 text-emerald-700",
                  };

                  const sectionEnabled = section.settings.filter(
                    (item) => settings[item.key]
                  ).length;

                  return (
                    <div
                      key={section.title}
                      className={`px-5 py-7 md:px-7 ${
                        sectionIndex !== SETTINGS_SECTIONS.length - 1
                          ? "border-b border-slate-100"
                          : ""
                      }`}
                    >

                      {/* CATEGORY TITLE */}

                      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

                        <div className="flex items-center gap-3">
                          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                            accentStyles[section.accent]
                          }`}>
                            <SectionIcon size={21} />
                          </div>

                          <div>
                            <h3 className="text-sm font-extrabold text-[#101C45] md:text-base">
                              {section.title}
                            </h3>
                            <p className="mt-1 text-xs text-slate-500">
                              {section.description}
                            </p>
                          </div>
                        </div>

                        <span className="w-fit rounded-full bg-slate-100 px-3 py-1.5 text-[10px] font-bold text-slate-500">
                          {sectionEnabled}/{section.settings.length} ACTIVE
                        </span>
                      </div>

                      {/* SETTING CARDS */}

                      <div className="grid gap-3 xl:grid-cols-2">

                        {section.settings.map((item) => {
                          const ItemIcon = item.icon;
                          const isEnabled = settings[item.key];

                          return (
                            <div
                              key={item.key}
                              className={`group relative flex flex-col justify-between gap-5 overflow-hidden rounded-2xl border p-4 transition-all duration-300 sm:flex-row sm:items-center sm:p-5 ${
                                item.warning && isEnabled
                                  ? "border-orange-200 bg-orange-50/70 shadow-sm shadow-orange-100"
                                  : isEnabled
                                    ? "border-emerald-100 bg-emerald-50/30 hover:border-emerald-200 hover:bg-emerald-50/60"
                                    : "border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-white"
                              }`}
                            >

                              {isEnabled && (
                                <div className={`absolute bottom-0 left-0 top-0 w-1 ${
                                  item.warning
                                    ? "bg-orange-400"
                                    : "bg-emerald-400"
                                }`} />
                              )}

                              <div className="flex min-w-0 items-start gap-3">

                                <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm transition ${
                                  isEnabled
                                    ? item.warning
                                      ? "bg-white text-orange-600"
                                      : "bg-white text-emerald-700"
                                    : "bg-white text-slate-500"
                                }`}>
                                  <ItemIcon size={19} />
                                </div>

                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <p className="text-sm font-bold text-[#101C45]">
                                      {item.label}
                                    </p>

                                    {isEnabled && (
                                      <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
                                        item.warning
                                          ? "bg-orange-100 text-orange-700"
                                          : "bg-emerald-100 text-emerald-700"
                                      }`}>
                                        Active
                                      </span>
                                    )}
                                  </div>

                                  <p className="mt-1.5 max-w-xl text-xs leading-5 text-slate-500">
                                    {item.description}
                                  </p>

                                  {item.warning && isEnabled && (
                                    <p className="mt-2 flex items-center gap-1.5 text-[11px] font-bold text-orange-700">
                                      <AlertTriangle size={13} />
                                      Customer-facing maintenance mode is enabled.
                                    </p>
                                  )}
                                </div>
                              </div>

                              {/* SWITCH */}

                              <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end">

                                <span className={`text-[10px] font-extrabold uppercase tracking-wider ${
                                  isEnabled
                                    ? item.warning
                                      ? "text-orange-700"
                                      : "text-emerald-700"
                                    : "text-slate-400"
                                }`}>
                                  {isEnabled ? "Enabled" : "Disabled"}
                                </span>

                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={isEnabled}
                                  aria-label={item.label}
                                  onClick={() => handleSettingChange(item.key)}
                                  disabled={saving}
                                  className={`relative inline-flex h-7 w-[50px] shrink-0 items-center rounded-full transition-all duration-300 focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:opacity-50 ${
                                    isEnabled
                                      ? item.warning
                                        ? "bg-orange-500 focus:ring-orange-100"
                                        : "bg-emerald-500 focus:ring-emerald-100"
                                      : "bg-slate-300 focus:ring-slate-100"
                                  }`}
                                >
                                  <span
                                    className={`absolute left-1 h-5 w-5 rounded-full bg-white shadow-md transition-transform duration-300 ${
                                      isEnabled ? "translate-x-6" : "translate-x-0"
                                    }`}
                                  />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

            ) : (
              <div className="p-12 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <Settings size={25} />
                </div>
                <h3 className="font-bold text-[#101C45]">
                  Settings unavailable
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Retry loading platform settings before making changes.
                </p>
              </div>
            )}

            {/* ========================================
                SETTINGS ACTION BAR
            ======================================== */}

            <div className="border-t border-slate-100 bg-[#F8F9FC] px-5 py-5 md:px-7">

              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                <div>
                  <p className="text-sm font-bold text-[#101C45]">
                    Configuration changes
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {hasUnsavedChanges
                      ? "You have changes waiting to be saved."
                      : "Your current configuration is synchronized."}
                  </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">

                  <button
                    type="button"
                    onClick={handleResetSettings}
                    disabled={!settingsLoaded || saving || settingsLoading}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-xs font-bold text-slate-600 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <RotateCcw size={16} />
                    Reset Defaults
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveSettings}
                    disabled={
                      !settingsLoaded ||
                      saving ||
                      settingsLoading ||
                      !hasUnsavedChanges
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F46B0A] px-6 py-3 text-xs font-extrabold text-white shadow-lg shadow-orange-500/20 transition hover:-translate-y-0.5 hover:bg-orange-600 hover:shadow-orange-500/30 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                  >
                    {saving ? (
                      <>
                        <LoaderCircle size={17} className="animate-spin" />
                        Saving Changes...
                      </>
                    ) : (
                      <>
                        <Save size={17} />
                        Save Settings
                        <ArrowUpRight size={15} />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* ========================================
              MAINTENANCE MODE NOTICE
          ======================================== */}

          {maintenanceEnabled && (
            <section className="overflow-hidden rounded-2xl border border-orange-200 bg-gradient-to-r from-orange-50 to-amber-50 p-5 shadow-sm md:p-6">

              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-orange-700">
                  <AlertTriangle size={24} />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-extrabold text-orange-900">
                    Maintenance mode is currently enabled
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-orange-800/80">
                    The customer-facing platform may display its maintenance screen.
                    Review this setting carefully before saving your configuration.
                  </p>
                </div>

                <span className="w-fit rounded-full border border-orange-200 bg-white/70 px-3 py-2 text-[10px] font-extrabold tracking-wider text-orange-700">
                  SYSTEM NOTICE
                </span>
              </div>
            </section>
          )}

          {/* ========================================
              ACTIVITY LOGS
          ======================================== */}

          <section className="overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-sm">

            {/* LOG HEADER */}

            <div className="border-b border-slate-100 p-5 md:p-7">

              <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">

                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#101C45] text-white shadow-lg shadow-blue-950/10">
                    <Activity size={23} />
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-extrabold tracking-tight text-[#101C45] md:text-xl">
                        System Activity & Audit Logs
                      </h2>

                      <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-700">
                        AUDIT TRAIL
                      </span>
                    </div>

                    <p className="mt-1 text-xs leading-5 text-slate-500 md:text-sm">
                      Monitor administrative actions and review platform configuration changes.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={fetchActivityLogs}
                  disabled={logsLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-[#101C45] shadow-sm transition hover:border-orange-200 hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RefreshCw
                    size={16}
                    className={logsLoading ? "animate-spin" : ""}
                  />
                  Refresh Logs
                </button>
              </div>

              {/* LOG SUMMARY STRIP */}

              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">

                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Total Loaded
                  </p>
                  <p className="mt-1 text-xl font-black text-[#101C45]">
                    {logs.length}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Matching Records
                  </p>
                  <p className="mt-1 text-xl font-black text-[#F46B0A]">
                    {filteredLogs.length}
                  </p>
                </div>

                <div className="col-span-2 rounded-xl bg-slate-50 p-3 sm:col-span-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Current Filter
                  </p>
                  <p className="mt-1 truncate text-sm font-extrabold text-[#101C45]">
                    {activeFilter}
                  </p>
                </div>
              </div>

              {/* SEARCH */}

              <div className="relative mt-6">
                <Search
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="text"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search action, administrator, email or shop..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-3.5 pl-11 pr-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-orange-300 focus:bg-white focus:ring-4 focus:ring-orange-50"
                />
              </div>

              {/* FILTERS */}

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="mr-1 flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  <SlidersHorizontal size={13} />
                  Filter
                </span>

                {LOG_FILTERS.map((filter) => {
                  const isActive = activeFilter === filter;

                  return (
                    <button
                      type="button"
                      key={filter}
                      onClick={() => setActiveFilter(filter)}
                      className={`rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
                        isActive
                          ? "bg-[#101C45] text-white shadow-md shadow-blue-950/15"
                          : "border border-slate-200 bg-white text-slate-600 hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
                      }`}
                    >
                      {filter}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* LOG ERROR */}

            {logsError && (
              <div className="m-5 flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">

                <div className="flex items-start gap-3 text-sm text-red-700">
                  <AlertTriangle size={19} className="mt-0.5 shrink-0" />
                  <div>
                    <p className="font-bold">Unable to load activity logs</p>
                    <p className="mt-1 text-xs leading-5">{logsError}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={fetchActivityLogs}
                  disabled={logsLoading}
                  className="shrink-0 rounded-lg border border-red-200 bg-white px-4 py-2 text-xs font-bold text-red-700 transition hover:bg-red-100"
                >
                  Retry
                </button>
              </div>
            )}

            {/* LOG LOADING */}

            {logsLoading ? (
              <div className="flex min-h-[280px] flex-col items-center justify-center gap-4 p-10">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-[#F46B0A]">
                  <LoaderCircle size={27} className="animate-spin" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-bold text-[#101C45]">
                    Loading activity history
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Retrieving the latest audit records...
                  </p>
                </div>
              </div>
            ) : (

              <div className="divide-y divide-slate-100">

                {/* EMPTY STATE */}

                {filteredLogs.length === 0 ? (
                  <div className="px-5 py-16 text-center">

                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                      <History size={27} />
                    </div>

                    <h3 className="text-base font-extrabold text-[#101C45]">
                      No activity logs found
                    </h3>

                    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                      No records match your current search or category.
                      Try changing the filter or search term.
                    </p>

                    {(searchQuery || activeFilter !== "All Logs") && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery("");
                          setActiveFilter("All Logs");
                        }}
                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#101C45] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#1B2B60]"
                      >
                        <RotateCcw size={14} />
                        Clear Filters
                      </button>
                    )}
                  </div>
                ) : (

                  filteredLogs.map((log, index) => {
                    const logId = log.id ?? log._id ?? index;
                    const isExpanded = expandedLog === logId;
                    const logChanges = getLogChanges(log);
                    const CategoryIcon = getCategoryIcon(log.category);

                    return (
                      <div
                        key={logId}
                        className="group px-5 py-6 transition-colors hover:bg-slate-50/70 md:px-7"
                      >

                        {/* LOG SUMMARY */}

                        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">

                          <div className="flex min-w-0 gap-4">

                            <div className="relative flex shrink-0 flex-col items-center">
                              <div className={`flex h-11 w-11 items-center justify-center rounded-2xl border ${
                                log.category === "Security"
                                  ? "border-red-100 bg-red-50 text-red-600"
                                  : log.category === "System"
                                    ? "border-blue-100 bg-blue-50 text-blue-700"
                                    : "border-orange-100 bg-orange-50 text-orange-600"
                              }`}>
                                <CategoryIcon size={19} />
                              </div>
                            </div>

                            <div className="min-w-0 flex-1">

                              <div className="flex flex-wrap items-center gap-2">

                                <h3 className="text-sm font-extrabold text-[#101C45]">
                                  {log.title || "Activity"}
                                </h3>

                                <span
                                  className={`rounded-full border px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wide ${getCategoryStyle(
                                    log.category
                                  )}`}
                                >
                                  {log.category || "Activity"}
                                </span>

                                {log.tag && (
                                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[9px] font-bold text-slate-600">
                                    {log.tag}
                                  </span>
                                )}
                              </div>

                              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
                                {log.description || "No description available."}
                              </p>

                              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">

                                <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                                  <User size={14} className="text-slate-400" />
                                  {log.actorName || "Unknown Admin"}
                                </span>

                                <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                                  <Clock size={14} className="text-slate-400" />
                                  {formatDate(log.timestamp)}
                                </span>

                                <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                                  <Store size={14} className="text-slate-400" />
                                  {log.cafeName || "Platform"}
                                </span>
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedLog(isExpanded ? null : logId)
                            }
                            className={`inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl border px-4 py-2.5 text-xs font-bold transition ${
                              isExpanded
                                ? "border-[#101C45] bg-[#101C45] text-white"
                                : "border-slate-200 bg-white text-[#101C45] hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
                            }`}
                          >
                            <Eye size={14} />
                            {isExpanded ? "Hide Details" : "View Details"}

                            {isExpanded ? (
                              <ChevronUp size={15} />
                            ) : (
                              <ChevronDown size={15} />
                            )}
                          </button>
                        </div>

                        {/* EXPANDED LOG DETAILS */}

                        {isExpanded && (
                          <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

                            <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-5 py-4">
                              <FileClock size={17} className="text-[#F46B0A]" />
                              <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#101C45]">
                                Activity Details
                              </h4>
                            </div>

                            <div className="p-5">

                              {/* ADMIN INFORMATION */}

                              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                                <div className="rounded-xl bg-slate-50 p-4">
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    Administrator
                                  </p>
                                  <p className="mt-2 break-words text-sm font-bold text-[#101C45]">
                                    {log.actorName || "—"}
                                  </p>
                                </div>

                                <div className="rounded-xl bg-slate-50 p-4">
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    Email Address
                                  </p>
                                  <p className="mt-2 break-all text-sm font-semibold text-[#101C45]">
                                    {log.actorEmail || "—"}
                                  </p>
                                </div>

                                <div className="rounded-xl bg-slate-50 p-4">
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    Administrator Role
                                  </p>
                                  <p className="mt-2 text-sm font-semibold text-[#101C45]">
                                    {log.actorRole || "—"}
                                  </p>
                                </div>

                                <div className="rounded-xl bg-slate-50 p-4">
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    Shop / Scope
                                  </p>
                                  <p className="mt-2 text-sm font-semibold text-[#101C45]">
                                    {log.cafeName || "Platform"}
                                  </p>
                                </div>
                              </div>

                              {/* CONFIGURATION CHANGES */}

                              <div className="mt-6">

                                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#101C45]">
                                    Configuration Changes
                                  </h4>

                                  {logChanges.length > 0 && (
                                    <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[10px] font-bold text-orange-700">
                                      {logChanges.length} change{logChanges.length === 1 ? "" : "s"}
                                    </span>
                                  )}
                                </div>

                                {logChanges.length > 0 ? (
                                  <div className="overflow-hidden rounded-xl border border-slate-200">

                                    <div className="overflow-x-auto">
                                      <table className="w-full min-w-[480px] text-left text-xs">

                                        <thead className="bg-slate-50 text-slate-500">
                                          <tr>
                                            <th className="px-5 py-4 font-bold">
                                              Setting
                                            </th>
                                            <th className="px-5 py-4 font-bold">
                                              Previous Value
                                            </th>
                                            <th className="px-5 py-4 font-bold">
                                              New Value
                                            </th>
                                          </tr>
                                        </thead>

                                        <tbody className="divide-y divide-slate-100">

                                          {logChanges.map((change) => (
                                            <tr
                                              key={change.key}
                                              className="transition hover:bg-slate-50"
                                            >
                                              <td className="px-5 py-4 font-bold text-[#101C45]">
                                                {formatSettingName(change.key)}
                                              </td>

                                              <td className="px-5 py-4">
                                                <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${
                                                  change.previousValue === true
                                                    ? "bg-emerald-50 text-emerald-700"
                                                    : change.previousValue === false
                                                      ? "bg-slate-100 text-slate-600"
                                                      : "bg-slate-50 text-slate-600"
                                                }`}>
                                                  {getValueLabel(change.previousValue)}
                                                </span>
                                              </td>

                                              <td className="px-5 py-4">
                                                <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${
                                                  change.newValue === true
                                                    ? "bg-emerald-50 text-emerald-700"
                                                    : change.newValue === false
                                                      ? "bg-slate-100 text-slate-600"
                                                      : "bg-orange-50 text-orange-700"
                                                }`}>
                                                  {getValueLabel(change.newValue)}
                                                </span>
                                              </td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-slate-400">
                                      <Info size={17} />
                                    </div>
                                    <p className="pt-1 text-xs leading-5 text-slate-500">
                                      No individual setting changes were recorded for this activity.
                                    </p>
                                  </div>
                                )}
                              </div>

                              {/* RECORD TIMESTAMP */}

                              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                                <span className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                                  <Clock size={13} />
                                  Recorded: {formatDate(log.timestamp)}
                                </span>

                                <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                                  <ShieldCheck size={13} />
                                  Audit record
                                </span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* LOG FOOTER */}

            {!logsLoading && !logsError && (
              <div className="flex flex-col gap-2 border-t border-slate-100 bg-[#F8F9FC] px-5 py-4 sm:flex-row sm:items-center sm:justify-between md:px-7">
                <p className="text-xs text-slate-500">
                  Showing{" "}
                  <span className="font-bold text-[#101C45]">
                    {filteredLogs.length}
                  </span>{" "}
                  of{" "}
                  <span className="font-bold text-[#101C45]">
                    {logs.length}
                  </span>{" "}
                  loaded activity records.
                </p>

                <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <ShieldCheck size={13} />
                  Secure activity monitoring
                </span>
              </div>
            )}
          </section>

          {/* FOOTER */}

          <footer className="flex flex-col items-center justify-between gap-2 pb-3 text-center sm:flex-row sm:text-left">
            <p className="text-[11px] font-medium text-slate-400">
              SeatSip Administration · Platform Control Center
            </p>

            <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
              <ShieldCheck size={13} />
              Restricted to authorized administrators
            </p>
          </footer>

        </div>
      </main>
    </div>
  );
}
