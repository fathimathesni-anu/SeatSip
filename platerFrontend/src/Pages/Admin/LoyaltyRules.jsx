
import React, { useEffect, useMemo, useState } from "react";

import {
  Menu,
  Check,
  LoaderCircle,
  RefreshCw,
  Gift,
  Coins,
  TrendingUp,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  RotateCcw,
  Wallet,
  Clock,
  CircleHelp,
  Settings2,
  Award,
  Zap,
  X,
} from "lucide-react";

import AdminSidebar from "../../Components/Admin/AdminSidebar";
import api from "../../services/api";
import ManualLoyaltyAdjustment from "./ManualLoyaltyAdjustment";

// ========================================
// DEFAULT SETTINGS
// ========================================

const DEFAULT_RULES = {
  pointsPerSpend: 100,
  minOrderForEarning: 150,
  enableWelcomeBonus: true,
  welcomeBonusPoints: 50,
  pointConversionPoints: 1,
  pointConversionRupees: 1,
  minPointsToRedeem: 200,
  maxPointsPerOrder: 1000,
  validityDays: "365 Days",
};

const VALIDITY_OPTIONS = [
  "30 Days",
  "90 Days",
  "180 Days",
  "365 Days",
  "Never Expire",
];

// ========================================
// MAIN COMPONENT
// ========================================

export default function LoyaltyRules() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [rules, setRules] = useState(DEFAULT_RULES);
  const [savedSnapshot, setSavedSnapshot] = useState(DEFAULT_RULES);

  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // ========================================
  // AUTH HEADERS
  // ========================================

  const getAuthHeaders = () => {
    const token = localStorage.getItem("adminToken");

    if (!token) {
      throw new Error("Admin login required. Please log in again.");
    }

    return {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    };
  };

  // ========================================
  // LOAD LOYALTY RULES
  // ========================================

  useEffect(() => {
    const fetchLoyaltyRules = async () => {
      try {
        setLoading(true);
        setErrorMessage("");

        const response = await api.get(
          "/admin/settings/loyalty-rules",
          getAuthHeaders()
        );

        const fetchedRules = {
          ...DEFAULT_RULES,
          ...response.data.data,
        };

        setRules(fetchedRules);
        setSavedSnapshot(fetchedRules);
      } catch (error) {
        console.error("Fetch Loyalty Rules Error:", error);

        setErrorMessage(
          error.response?.data?.message ||
            error.message ||
            "Unable to load loyalty settings. Please refresh."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchLoyaltyRules();
  }, []);

  // ========================================
  // TOAST
  // ========================================

  const showToast = (message, type = "success") => {
    setToastType(type);
    setToastMessage(message);

    setTimeout(() => {
      setToastMessage((prev) =>
        prev === message ? "" : prev
      );
    }, 3500);
  };

  // ========================================
  // NUMBER INPUT HANDLER
  // ========================================

  const handleNumberChange = (
    field,
    rawValue,
    min = 0,
    max = 100000
  ) => {
    if (rawValue === "") {
      setRules((prev) => ({
        ...prev,
        [field]: "",
      }));

      return;
    }

    const parsed = Number(rawValue);

    if (Number.isNaN(parsed)) return;

    const clamped = Math.max(
      min,
      Math.min(max, parsed)
    );

    setRules((prev) => ({
      ...prev,
      [field]: clamped,
    }));
  };

  // ========================================
  // LIVE REWARD PREVIEW
  // ========================================

  const preview = useMemo(() => {
    const pointsPerSpend = Math.max(
      1,
      Number(rules.pointsPerSpend) || 1
    );

    const minimumOrder = Math.max(
      0,
      Number(rules.minOrderForEarning) || 0
    );

    const conversionPoints = Math.max(
      1,
      Number(rules.pointConversionPoints) || 1
    );

    const conversionValue = Math.max(
      0,
      Number(rules.pointConversionRupees) || 0
    );

    const sampleOrder = 500;

    const earnedPoints =
      sampleOrder >= minimumOrder
        ? Math.floor(sampleOrder / pointsPerSpend)
        : 0;

    const redemptionValue =
      (Number(rules.maxPointsPerOrder) || 0) /
      conversionPoints *
      conversionValue;

    return {
      sampleOrder,
      earnedPoints,
      redemptionValue,
      minimumOrder,
    };
  }, [rules]);

  // ========================================
  // UNSAVED CHANGES
  // ========================================

  const hasChanges = useMemo(() => {
    return (
      JSON.stringify(rules) !==
      JSON.stringify(savedSnapshot)
    );
  }, [rules, savedSnapshot]);

  // ========================================
  // SAVE RULES
  // ========================================

  const handleSave = async (e) => {
    e.preventDefault();

    const normalized = {
      ...rules,
      pointsPerSpend: Number(rules.pointsPerSpend),
      minOrderForEarning: Number(rules.minOrderForEarning),
      welcomeBonusPoints: Number(rules.welcomeBonusPoints),
      pointConversionPoints: Number(rules.pointConversionPoints),
      pointConversionRupees: Number(rules.pointConversionRupees),
      minPointsToRedeem: Number(rules.minPointsToRedeem),
      maxPointsPerOrder: Number(rules.maxPointsPerOrder),
    };

    const numericFields = [
      "pointsPerSpend",
      "minOrderForEarning",
      "welcomeBonusPoints",
      "pointConversionPoints",
      "pointConversionRupees",
      "minPointsToRedeem",
      "maxPointsPerOrder",
    ];

    if (
      numericFields.some(
        (field) =>
          !Number.isFinite(normalized[field]) ||
          normalized[field] < 0
      ) ||
      normalized.pointsPerSpend < 1 ||
      normalized.pointConversionPoints < 1 ||
      normalized.pointConversionRupees <= 0
    ) {
      showToast(
        "Please enter valid loyalty values.",
        "error"
      );
      return;
    }

    if (!VALIDITY_OPTIONS.includes(normalized.validityDays)) {
      showToast(
        "Please select a valid points validity option.",
        "error"
      );
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");

      const response = await api.put(
        "/admin/settings/loyalty-rules",
        normalized,
        getAuthHeaders()
      );

      const savedRules = {
        ...DEFAULT_RULES,
        ...response.data.data,
      };

      setRules(savedRules);
      setSavedSnapshot(savedRules);

      showToast(
        "Loyalty rules saved successfully across all shops."
      );
    } catch (error) {
      console.error("Save Loyalty Rules Error:", error);

      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to save loyalty settings. Please try again."
      );

      showToast(
        "Unable to save loyalty settings.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // CANCEL CHANGES
  // ========================================

  const handleCancel = () => {
    setRules({ ...savedSnapshot });
    setErrorMessage("");

    showToast("Unsaved changes have been reverted.");
  };

  // ========================================
  // REFRESH
  // ========================================

  const handleRefresh = async () => {
    try {
      setLoading(true);
      setErrorMessage("");

      const response = await api.get(
        "/admin/settings/loyalty-rules",
        getAuthHeaders()
      );

      const fetchedRules = {
        ...DEFAULT_RULES,
        ...response.data.data,
      };

      setRules(fetchedRules);
      setSavedSnapshot(fetchedRules);

      showToast("Loyalty settings refreshed.");
    } catch (error) {
      console.error("Refresh Loyalty Rules Error:", error);

      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Unable to refresh loyalty settings."
      );
    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // PAGE UI
  // ========================================

  return (
    <div className="min-h-screen w-full bg-[#F4F6FA] text-slate-800">

      <AdminSidebar
        sidebarOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="lg:pl-64 min-h-screen flex flex-col">

        {/* HEADER */}

        <header className="h-[72px] bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 sm:px-7 flex items-center justify-between sticky top-0 z-30">

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden w-10 h-10 rounded-xl flex items-center justify-center text-slate-600 hover:bg-slate-100"
              aria-label="Open navigation"
            >
              <Menu size={21} />
            </button>

            <div>
              <h1 className="text-sm sm:text-base font-extrabold text-[#101C45]">
                Loyalty Rules
              </h1>

              <p className="text-[11px] text-slate-400 mt-0.5 hidden sm:block">
                Rewards and loyalty configuration
              </p>
            </div>

            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-700 text-[10px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              LIVE
            </span>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading || saving}
            className="h-10 px-3 sm:px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold flex items-center gap-2 transition disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={loading ? "animate-spin" : ""}
            />

            <span className="hidden sm:inline">Refresh</span>
          </button>

        </header>

        {/* MAIN */}

        <main className="max-w-[1500px] w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6 flex-1">

          {/* PAGE INTRO */}

          <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">

            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-8 h-1 rounded-full bg-[#F46B0A]" />

                <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#F46B0A]">
                  Rewards Management
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-[#101C45]">
                Loyalty Rules
              </h2>

              <p className="text-sm text-slate-500 mt-2 max-w-xl">
                Design how customers earn, redeem, and enjoy
                loyalty rewards throughout the SeatSip network.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="px-4 py-3 rounded-xl bg-white border border-slate-200 shadow-sm">
                <p className="text-[10px] uppercase tracking-wider font-bold text-slate-400">
                  Configuration scope
                </p>

                <p className="text-xs font-extrabold text-[#101C45] mt-1 flex items-center gap-1.5">
                  <ShieldCheck
                    size={14}
                    className="text-emerald-500"
                  />
                  All Shops
                </p>
              </div>
            </div>

          </section>

          {/* TOAST */}

          {toastMessage && (
            <div
              role="status"
              className={`flex items-center gap-3 p-4 rounded-2xl border ${
                toastType === "error"
                  ? "bg-rose-50 border-rose-200 text-rose-800"
                  : "bg-emerald-50 border-emerald-200 text-emerald-800"
              }`}
            >
              {toastType === "error" ? (
                <X size={18} />
              ) : (
                <Check size={18} />
              )}

              <p className="flex-1 text-sm font-semibold">
                {toastMessage}
              </p>

              <button
                type="button"
                onClick={() => setToastMessage("")}
                aria-label="Dismiss message"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* ERROR */}

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-3 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800"
            >
              <X size={18} className="shrink-0 mt-0.5" />

              <div className="flex-1">
                <p className="text-sm font-bold">
                  Unable to complete request
                </p>

                <p className="text-xs mt-1">
                  {errorMessage}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setErrorMessage("")}
                aria-label="Dismiss error"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-16 flex flex-col items-center justify-center">
              <div className="w-14 h-14 rounded-2xl bg-[#101C45]/5 flex items-center justify-center">
                <LoaderCircle
                  size={28}
                  className="animate-spin text-[#101C45]"
                />
              </div>

              <p className="text-sm font-bold text-[#101C45] mt-4">
                Loading loyalty configuration
              </p>

              <p className="text-xs text-slate-400 mt-1">
                Retrieving your saved reward settings...
              </p>
            </div>
          ) : (
            <>

              {/* HERO PREVIEW */}

              <section className="relative overflow-hidden rounded-3xl bg-[#101C45] text-white shadow-xl shadow-[#101C45]/10">

                <div className="absolute -right-20 -top-32 w-80 h-80 rounded-full border-[45px] border-white/[0.04]" />
                <div className="absolute right-32 -bottom-40 w-80 h-80 rounded-full bg-[#F46B0A]/10 blur-3xl" />

                <div className="relative grid grid-cols-1 lg:grid-cols-[1.3fr_0.7fr] gap-8 p-6 sm:p-8 lg:p-10">

                  <div className="flex flex-col justify-center">
                    <div className="inline-flex items-center gap-2 text-[#FFB47E] text-[10px] font-extrabold uppercase tracking-[0.18em]">
                      <Sparkles size={14} />
                      SeatSip Rewards Engine
                    </div>

                    <h3 className="text-2xl sm:text-3xl font-black leading-tight mt-4 max-w-lg">
                      Turn every order into a rewarding experience.
                    </h3>

                    <p className="text-sm text-slate-300 mt-3 max-w-lg leading-relaxed">
                      Configure your platform-wide earning and
                      redemption strategy. Changes apply across
                      all participating shops.
                    </p>

                    <div className="flex flex-wrap items-center gap-3 mt-7">
                      <div className="flex items-center gap-2 bg-white/10 border border-white/10 rounded-xl px-3 py-2">
                        <ShieldCheck
                          size={15}
                          className="text-emerald-400"
                        />
                        <span className="text-[11px] font-bold">
                          Centralized rules
                        </span>
                      </div>

                      <div className="flex items-center gap-2 bg-white/10 border border-white/10 rounded-xl px-3 py-2">
                        <Zap
                          size={15}
                          className="text-[#FFB47E]"
                        />
                        <span className="text-[11px] font-bold">
                          Live preview
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* REWARD PREVIEW CARD */}

                  <div className="bg-white rounded-2xl p-5 sm:p-6 text-[#101C45] shadow-2xl max-w-md w-full ml-auto">

                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-[10px] uppercase tracking-wider font-extrabold text-slate-400">
                          Reward calculator
                        </p>

                        <h4 className="text-sm font-black mt-1">
                          Example customer order
                        </h4>
                      </div>

                      <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#F46B0A] flex items-center justify-center">
                        <Gift size={20} />
                      </div>
                    </div>

                    <div className="mt-5 p-4 rounded-xl bg-[#F7F8FC] border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Sample order value
                      </p>

                      <p className="text-2xl font-black mt-1">
                        {preview.sampleOrder}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3 mt-4">
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase">
                          Points earned
                        </p>

                        <p className="text-2xl font-black text-emerald-600 mt-1">
                          {preview.earnedPoints}
                        </p>
                      </div>

                      <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                        <Coins size={21} />
                      </div>
                    </div>

                    <div className="h-px bg-slate-100 my-4" />

                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase">
                          Maximum redemption value
                        </p>

                        <p className="text-lg font-black text-[#F46B0A] mt-1">
                          {preview.redemptionValue.toFixed(2)}
                        </p>
                      </div>

                      <Wallet
                        size={20}
                        className="text-[#F46B0A]"
                      />
                    </div>

                    <p className="text-[9px] text-slate-400 mt-4 leading-relaxed">
                      Illustrative calculation based on your current
                      settings. Actual earning depends on order eligibility.
                    </p>

                  </div>
                </div>
              </section>

              {/* QUICK OVERVIEW */}

              <section className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">

                <OverviewCard
                  title="Earning Rate"
                  value={rules.pointsPerSpend || 0}
                  detail="Spend for 1 point"
                  icon={TrendingUp}
                  color="text-blue-600"
                  bg="bg-blue-50"
                />

                <OverviewCard
                  title="Welcome Bonus"
                  value={
                    rules.enableWelcomeBonus
                      ? `${rules.welcomeBonusPoints || 0}`
                      : "OFF"
                  }
                  detail="New customer reward"
                  icon={Gift}
                  color="text-orange-600"
                  bg="bg-orange-50"
                />

                <OverviewCard
                  title="Minimum Redeem"
                  value={`${rules.minPointsToRedeem || 0}`}
                  detail="Required points"
                  icon={Coins}
                  color="text-violet-600"
                  bg="bg-violet-50"
                />

                <OverviewCard
                  title="Points Validity"
                  value={
                    rules.validityDays === "Never Expire"
                      ? "Never"
                      : rules.validityDays.replace(" Days", "d")
                  }
                  detail="Expiration period"
                  icon={Clock}
                  color="text-emerald-600"
                  bg="bg-emerald-50"
                />

              </section>

              {/* CONFIGURATION FORM */}

              <form onSubmit={handleSave} className="space-y-6">

                {/* EARNING RULES */}

                <section className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_4px_24px_rgba(16,28,69,0.035)] overflow-hidden">

                  <SectionHeader
                    icon={TrendingUp}
                    title="Loyalty Earning Rules"
                    description="Control how customers collect loyalty points."
                    number="01"
                    color="bg-blue-50 text-blue-600"
                  />

                  <div className="p-5 sm:p-7 space-y-7">

                    <NumberRule
                      title="Points per Spend Amount"
                      description="Customers earn 1 point for every specified amount spent."
                      field="pointsPerSpend"
                      value={rules.pointsPerSpend}
                      onChange={handleNumberChange}
                      min={1}
                      max={10000}
                      sliderMin={10}
                      sliderMax={1000}
                      sliderStep={10}
                      suffix="Amount"
                      hint={`${rules.pointsPerSpend || 0} spent = 1 point`}
                    />

                    <div className="h-px bg-slate-100" />

                    <NumberRule
                      title="Minimum Order for Earning"
                      description="Orders below this amount will not qualify for earning points."
                      field="minOrderForEarning"
                      value={rules.minOrderForEarning}
                      onChange={handleNumberChange}
                      min={0}
                      max={50000}
                      sliderMin={0}
                      sliderMax={2000}
                      sliderStep={25}
                      suffix="Amount"
                      hint={`Minimum eligible order: ${rules.minOrderForEarning || 0}`}
                    />

                    <div className="h-px bg-slate-100" />

                    {/* WELCOME BONUS */}

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#F46B0A] flex items-center justify-center shrink-0">
                          <Gift size={19} />
                        </div>

                        <div>
                          <h4 className="text-sm font-extrabold text-[#101C45]">
                            Welcome Bonus
                          </h4>

                          <p className="text-xs text-slate-400 mt-1 max-w-md">
                            Give new customers bonus points when
                            they join the loyalty programme.
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={rules.enableWelcomeBonus}
                        aria-label="Enable Welcome Bonus"
                        onClick={() =>
                          setRules((prev) => ({
                            ...prev,
                            enableWelcomeBonus:
                              !prev.enableWelcomeBonus,
                          }))
                        }
                        className={`relative inline-flex h-7 w-12 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ${
                          rules.enableWelcomeBonus
                            ? "bg-[#F46B0A]"
                            : "bg-slate-300"
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-6 w-6 rounded-full bg-white shadow-md transform transition-transform duration-200 ${
                            rules.enableWelcomeBonus
                              ? "translate-x-5"
                              : "translate-x-0"
                          }`}
                        />
                      </button>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl bg-[#F8FAFC] border border-slate-100 p-4">
                      <div>
                        <label
                          htmlFor="welcomeBonusInput"
                          className="text-xs font-bold text-slate-700"
                        >
                          Welcome Bonus Points
                        </label>

                        <p className="text-[10px] text-slate-400 mt-1">
                          Points awarded to eligible new signups.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          id="welcomeBonusInput"
                          type="number"
                          min={0}
                          max={100000}
                          value={rules.welcomeBonusPoints}
                          disabled={!rules.enableWelcomeBonus}
                          onChange={(e) =>
                            handleNumberChange(
                              "welcomeBonusPoints",
                              e.target.value,
                              0,
                              100000
                            )
                          }
                          className="w-28 h-11 px-3 rounded-xl border border-slate-200 bg-white text-sm font-extrabold text-[#101C45] text-center outline-none focus:border-[#F46B0A] disabled:bg-slate-100 disabled:text-slate-400"
                        />

                        <span className="text-xs font-bold text-slate-500">
                          Points
                        </span>
                      </div>
                    </div>

                  </div>
                </section>

                {/* REDEMPTION RULES */}

                <section className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_4px_24px_rgba(16,28,69,0.035)] overflow-hidden">

                  <SectionHeader
                    icon={Wallet}
                    title="Loyalty Redemption Rules"
                    description="Set how customers can use their accumulated points."
                    number="02"
                    color="bg-violet-50 text-violet-600"
                  />

                  <div className="p-5 sm:p-7 space-y-7">

                    {/* CONVERSION RATE */}

                    <div className="space-y-4">
                      <div>
                        <h4 className="text-sm font-extrabold text-[#101C45]">
                          Point Conversion Rate
                        </h4>

                        <p className="text-xs text-slate-400 mt-1">
                          Define the monetary value of loyalty points.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-center">
                        <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-100">
                          <label
                            htmlFor="conversionPoints"
                            className="block text-[10px] uppercase tracking-wider font-bold text-slate-400"
                          >
                            Loyalty Points
                          </label>

                          <input
                            id="conversionPoints"
                            type="number"
                            min={1}
                            max={1000}
                            value={rules.pointConversionPoints}
                            onChange={(e) =>
                              handleNumberChange(
                                "pointConversionPoints",
                                e.target.value,
                                1,
                                1000
                              )
                            }
                            className="w-full mt-2 bg-transparent text-2xl font-black text-[#101C45] outline-none"
                          />
                        </div>

                        <div className="hidden sm:flex items-center justify-center w-10 h-10 rounded-full bg-orange-50 text-[#F46B0A]">
                          <ArrowRight size={18} />
                        </div>

                        <div className="p-4 rounded-xl bg-orange-50/60 border border-orange-100">
                          <label
                            htmlFor="conversionRupees"
                            className="block text-[10px] uppercase tracking-wider font-bold text-orange-600"
                          >
                            Currency Value
                          </label>

                          <input
                            id="conversionRupees"
                            type="number"
                            min={0.1}
                            max={1000}
                            step="0.5"
                            value={rules.pointConversionRupees}
                            onChange={(e) =>
                              handleNumberChange(
                                "pointConversionRupees",
                                e.target.value,
                                0.1,
                                1000
                              )
                            }
                            className="w-full mt-2 bg-transparent text-2xl font-black text-[#101C45] outline-none"
                          />
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-400">
                        Current conversion:{" "}
                        <strong className="text-[#101C45]">
                          {rules.pointConversionPoints || 1} points =
                          {" "}{Number(
                            rules.pointConversionRupees || 0
                          ).toFixed(2)}
                        </strong>
                      </p>
                    </div>

                    <div className="h-px bg-slate-100" />

                    <NumberRule
                      title="Minimum Points to Redeem"
                      description="Minimum points a customer must have before using rewards."
                      field="minPointsToRedeem"
                      value={rules.minPointsToRedeem}
                      onChange={handleNumberChange}
                      min={0}
                      max={100000}
                      sliderMin={0}
                      sliderMax={2000}
                      sliderStep={50}
                      suffix="Points"
                      hint={`Minimum balance: ${rules.minPointsToRedeem || 0} points`}
                    />

                    <div className="h-px bg-slate-100" />

                    <NumberRule
                      title="Maximum Points per Order"
                      description="Limit the number of points that can be redeemed in one order."
                      field="maxPointsPerOrder"
                      value={rules.maxPointsPerOrder}
                      onChange={handleNumberChange}
                      min={0}
                      max={100000}
                      sliderMin={0}
                      sliderMax={5000}
                      sliderStep={100}
                      suffix="Points"
                      hint={`Maximum per order: ${rules.maxPointsPerOrder || 0} points`}
                    />

                  </div>
                </section>

                {/* VALIDITY */}

                <section className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_4px_24px_rgba(16,28,69,0.035)] overflow-hidden">

                  <SectionHeader
                    icon={Clock}
                    title="Points Validity"
                    description="Control how long earned loyalty points remain available."
                    number="03"
                    color="bg-emerald-50 text-emerald-600"
                  />

                  <div className="p-5 sm:p-7">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">

                      <div className="flex items-start gap-3">
                        <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                          <Award size={21} />
                        </div>

                        <div>
                          <label
                            htmlFor="validitySelect"
                            className="text-sm font-extrabold text-[#101C45]"
                          >
                            Points Expiration Period
                          </label>

                          <p className="text-xs text-slate-400 mt-1 max-w-md">
                            Choose when customer loyalty points
                            expire after being credited.
                          </p>
                        </div>
                      </div>

                      <select
                        id="validitySelect"
                        value={rules.validityDays}
                        onChange={(e) =>
                          setRules((prev) => ({
                            ...prev,
                            validityDays: e.target.value,
                          }))
                        }
                        className="w-full lg:w-56 h-12 px-4 rounded-xl border border-slate-200 bg-[#F8FAFC] text-sm font-bold text-[#101C45] outline-none focus:border-[#101C45] cursor-pointer"
                      >
                        {VALIDITY_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>

                    </div>

                    <div className="mt-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-blue-50 border border-blue-100 text-blue-800">
                      <CircleHelp
                        size={16}
                        className="shrink-0 mt-0.5"
                      />

                      <p className="text-[11px] leading-relaxed">
                        {rules.validityDays === "Never Expire"
                          ? "Customer points will not expire under the selected validity setting."
                          : `Customer points will follow the ${rules.validityDays} validity setting.`}
                        {" "}Make sure this setting matches your loyalty programme policy.
                      </p>
                    </div>

                  </div>
                </section>

                {/* SAVE BAR */}

                <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">

                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#101C45]/5 text-[#101C45] flex items-center justify-center shrink-0">
                        <Settings2 size={19} />
                      </div>

                      <div>
                        <p className="text-sm font-extrabold text-[#101C45]">
                          Configuration Settings
                        </p>

                        <p className="text-[11px] text-slate-400 mt-1">
                          {hasChanges
                            ? "You have unsaved changes."
                            : "Your current configuration is saved."}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row gap-2">
                      <button
                        type="button"
                        onClick={handleCancel}
                        disabled={saving || !hasChanges}
                        className="h-11 px-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold flex items-center justify-center gap-2 transition disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <RotateCcw size={15} />
                        Discard Changes
                      </button>

                      <button
                        type="submit"
                        disabled={saving || !hasChanges}
                        className="h-11 px-6 rounded-xl bg-[#101C45] hover:bg-[#1b3068] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-[#101C45]/10 transition disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {saving ? (
                          <LoaderCircle
                            size={16}
                            className="animate-spin"
                          />
                        ) : (
                          <Check size={16} />
                        )}

                        {saving
                          ? "Saving Settings..."
                          : "Save Changes"}
                      </button>
                    </div>

                  </div>
                </section>

              </form>
            </>
          )}

          {/* MANUAL LOYALTY ADJUSTMENT */}

          <section className="pt-5 border-t border-slate-200 space-y-5">

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-7 h-1 rounded-full bg-[#F46B0A]" />

                  <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#F46B0A]">
                    Individual Rewards
                  </span>
                </div>

                <h2 className="text-xl sm:text-2xl font-black text-[#101C45]">
                  Manual Loyalty Management
                </h2>

                <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-xl">
                  Manage individual customer loyalty balances
                  and review manual adjustment history.
                </p>
              </div>

              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-500">
                <Wallet
                  size={15}
                  className="text-[#F46B0A]"
                />
                Customer Wallets
              </div>
            </div>

            <ManualLoyaltyAdjustment />

          </section>

          {/* FOOTER NOTE */}

          <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#101C45] text-white relative overflow-hidden">
            <div className="absolute -right-8 -top-12 w-40 h-40 rounded-full bg-white/[0.04]" />

            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
              <ShieldCheck
                size={18}
                className="text-[#FFB47E]"
              />
            </div>

            <div className="relative">
              <p className="text-xs font-extrabold">
                Platform-wide loyalty configuration
              </p>

              <p className="text-[11px] text-slate-300 mt-1 leading-relaxed max-w-3xl">
                These settings control the central loyalty programme
                across all participating shops. Review your values
                carefully before saving changes.
              </p>
            </div>
          </div>

        </main>
      </div>
    </div>
  );
}

// ========================================
// OVERVIEW CARD
// ========================================

function OverviewCard({
  title,
  value,
  detail,
  icon: Icon,
  color,
  bg,
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-[0_4px_20px_rgba(16,28,69,0.035)] hover:-translate-y-1 hover:shadow-lg transition-all duration-300">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] sm:text-xs font-bold text-slate-400">
            {title}
          </p>

          <p className="text-xl sm:text-2xl font-black text-[#101C45] mt-3 truncate">
            {value}
          </p>

          <p className="text-[10px] text-slate-400 mt-1">
            {detail}
          </p>
        </div>

        <div
          className={`w-10 h-10 rounded-xl ${bg} ${color} flex items-center justify-center shrink-0`}
        >
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

// ========================================
// SECTION HEADER
// ========================================

function SectionHeader({
  icon: Icon,
  title,
  description,
  number,
  color,
}) {
  return (
    <div className="px-5 sm:px-7 py-5 border-b border-slate-100 flex items-center gap-3">
      <div
        className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${color}`}
      >
        <Icon size={21} />
      </div>

      <div className="flex-1 min-w-0">
        <h3 className="text-sm sm:text-base font-extrabold text-[#101C45]">
          {title}
        </h3>

        <p className="text-[11px] text-slate-400 mt-1">
          {description}
        </p>
      </div>

      <span className="text-xs font-black text-slate-200">
        {number}
      </span>
    </div>
  );
}

// ========================================
// REUSABLE NUMBER RULE
// ========================================

function NumberRule({
  title,
  description,
  field,
  value,
  onChange,
  min,
  max,
  sliderMin,
  sliderMax,
  sliderStep,
  suffix,
  hint,
}) {
  const numericValue = Number(value);

  const sliderValue = Math.max(
    sliderMin,
    Math.min(
      sliderMax,
      Number.isFinite(numericValue) ? numericValue : sliderMin
    )
  );

  return (
    <div className="space-y-4">

      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <label
            htmlFor={`${field}Input`}
            className="text-sm font-extrabold text-[#101C45]"
          >
            {title}
          </label>

          <p className="text-xs text-slate-400 mt-1 max-w-md">
            {description}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <input
            id={`${field}Input`}
            type="number"
            min={min}
            max={max}
            step="1"
            value={value}
            onChange={(e) =>
              onChange(field, e.target.value, min, max)
            }
            className="w-28 h-11 px-3 rounded-xl border border-slate-200 bg-[#F8FAFC] text-sm font-extrabold text-[#101C45] text-center outline-none focus:border-[#F46B0A] focus:ring-4 focus:ring-[#F46B0A]/5 transition"
          />

          <span className="text-[10px] font-bold text-slate-400 w-12">
            {suffix}
          </span>
        </div>
      </div>

      <input
        type="range"
        min={sliderMin}
        max={sliderMax}
        step={sliderStep}
        value={sliderValue}
        onChange={(e) =>
          onChange(field, e.target.value, min, max)
        }
        aria-label={title}
        className="w-full h-2 rounded-full accent-[#F46B0A] cursor-pointer"
      />

      <div className="flex items-center justify-between gap-2">
        <span className="text-[9px] font-semibold text-slate-400">
          {sliderMin.toLocaleString("en-IN")}
        </span>

        <span className="text-[10px] font-bold text-[#F46B0A] text-center">
          {hint}
        </span>

        <span className="text-[9px] font-semibold text-slate-400">
          {sliderMax.toLocaleString("en-IN")}
        </span>
      </div>

    </div>
  );
}
