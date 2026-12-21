
import React, { useEffect, useMemo, useState } from "react";
import CRMSidebar from "../../Components/CRM/CRMSidebar";
import api from "../../services/api";

import {
  Menu,
  Clock,
  Sunrise,
  Sun,
  Moon,
  Coffee,
  Save,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Power,
  CalendarClock,
  Store,
  Sparkles,
  ArrowRight,
  Timer,
  ShieldCheck,
} from "lucide-react";

// ========================================
// DEFAULT MEAL SCHEDULES
// ========================================

const DEFAULT_SCHEDULES = [
  {
    id: "Breakfast",
    mealType: "Breakfast",
    startTime: "07:00",
    endTime: "11:00",
    isActive: true,
    isSaved: false,
    description: "Start the day with a delicious breakfast.",
    icon: Sunrise,
    theme: "orange",
    gradient: "from-orange-500 to-amber-400",
  },
  {
    id: "Lunch",
    mealType: "Lunch",
    startTime: "12:00",
    endTime: "15:30",
    isActive: true,
    isSaved: false,
    description: "Serve your lunch menu during midday.",
    icon: Sun,
    theme: "blue",
    gradient: "from-blue-600 to-cyan-400",
  },
  {
    id: "Dinner",
    mealType: "Dinner",
    startTime: "18:00",
    endTime: "22:00",
    isActive: true,
    isSaved: false,
    description: "Offer your dinner menu in the evening.",
    icon: Moon,
    theme: "purple",
    gradient: "from-violet-600 to-indigo-400",
  },
];

// ========================================
// HELPERS
// ========================================

const getToken = () =>
  sessionStorage.getItem("platerCRMToken");

const getHeaders = () => ({
  Authorization: `Bearer ${getToken()}`,
});

const formatTime = (time) => {
  if (!time) return "";

  const [hours, minutes] = time.split(":");
  const hour = Number(hours);
  const suffix = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;

  return `${displayHour}:${minutes} ${suffix}`;
};

const getAssignedCafes = () => {
  try {
    const stored = sessionStorage.getItem(
      "platerCRMAssignedCafes"
    );

    const parsed = stored ? JSON.parse(stored) : [];

    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Unable to read assigned cafes:", error);
    return [];
  }
};

// ========================================
// MEAL CARD
// ========================================

function MealCard({
  schedule,
  updateSchedule,
  saveSchedule,
  toggleSchedule,
  savingId,
}) {
  const Icon = schedule.icon;
  const isSaving = savingId === schedule.mealType;

  const themeStyles = {
    orange: {
      icon: "bg-orange-50 text-orange-600",
      accent: "bg-orange-500",
      ring: "focus:border-orange-400 focus:ring-orange-100",
      soft: "bg-orange-50 text-orange-700",
    },
    blue: {
      icon: "bg-blue-50 text-blue-600",
      accent: "bg-blue-500",
      ring: "focus:border-blue-400 focus:ring-blue-100",
      soft: "bg-blue-50 text-blue-700",
    },
    purple: {
      icon: "bg-violet-50 text-violet-600",
      accent: "bg-violet-500",
      ring: "focus:border-violet-400 focus:ring-violet-100",
      soft: "bg-violet-50 text-violet-700",
    },
  };

  const colors = themeStyles[schedule.theme];

  return (
    <article className="group relative overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-200/60">

      {/* TOP ACCENT */}

      <div className={`h-1.5 w-full bg-gradient-to-r ${schedule.gradient}`} />

      <div className="p-5 sm:p-6">

        {/* CARD HEADER */}

        <div className="flex items-start justify-between gap-3">

          <div className="flex items-center gap-3">

            <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${colors.icon}`}>
              <Icon size={27} strokeWidth={1.8} />
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.15em] text-slate-400">
                Meal session
              </p>

              <h3 className="mt-1 text-xl font-extrabold tracking-tight text-[#03114C]">
                {schedule.mealType}
              </h3>
            </div>

          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-extrabold tracking-wider ${
              schedule.isActive
                ? "bg-emerald-50 text-emerald-700"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                schedule.isActive
                  ? "bg-emerald-500"
                  : "bg-slate-400"
              }`}
            />
            {schedule.isActive ? "ACTIVE" : "INACTIVE"}
          </span>

        </div>

        <p className="mt-4 min-h-10 text-sm leading-relaxed text-slate-500">
          {schedule.description}
        </p>

        {/* TIME INPUTS */}

        <div className="mt-6 grid grid-cols-2 gap-3">

          <div>
            <label
              htmlFor={`${schedule.mealType}-start`}
              className="mb-2 block text-xs font-bold text-slate-500"
            >
              START TIME
            </label>

            <div className="relative">
              <Clock
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id={`${schedule.mealType}-start`}
                type="time"
                value={schedule.startTime}
                onChange={(e) =>
                  updateSchedule(
                    schedule.mealType,
                    "startTime",
                    e.target.value
                  )
                }
                className={`w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-9 pr-2 text-sm font-bold text-[#03114C] outline-none transition focus:bg-white focus:ring-4 ${colors.ring}`}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor={`${schedule.mealType}-end`}
              className="mb-2 block text-xs font-bold text-slate-500"
            >
              END TIME
            </label>

            <div className="relative">
              <Clock
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id={`${schedule.mealType}-end`}
                type="time"
                value={schedule.endTime}
                onChange={(e) =>
                  updateSchedule(
                    schedule.mealType,
                    "endTime",
                    e.target.value
                  )
                }
                className={`w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-9 pr-2 text-sm font-bold text-[#03114C] outline-none transition focus:bg-white focus:ring-4 ${colors.ring}`}
              />
            </div>
          </div>

        </div>

        {/* LIVE TIME PREVIEW */}

        <div className="mt-4 flex items-center justify-between rounded-2xl bg-[#F5F7FC] p-4">

          <div className="flex items-center gap-2">
            <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${colors.icon}`}>
              <Timer size={18} />
            </div>

            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Serving hours
              </p>

              <p className="mt-0.5 text-sm font-extrabold text-[#03114C]">
                {formatTime(schedule.startTime)}
                {" – "}
                {formatTime(schedule.endTime)}
              </p>
            </div>
          </div>

          <ArrowRight size={17} className="text-slate-300" />

        </div>

        {/* ACTION BUTTONS */}

        <div className="mt-5 space-y-3">

          <button
            type="button"
            onClick={() => saveSchedule(schedule)}
            disabled={isSaving}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#03114C] py-3.5 text-sm font-bold text-white shadow-lg shadow-[#03114C]/10 transition hover:bg-[#10265D] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? (
              <>
                <RefreshCw size={17} className="animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save size={17} />
                Save Schedule
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => toggleSchedule(schedule)}
            disabled={isSaving}
            className={`flex w-full items-center justify-center gap-2 rounded-xl border py-3 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
              schedule.isActive
                ? "border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
                : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
            }`}
          >
            <Power size={16} />

            {isSaving
              ? "Updating..."
              : schedule.isActive
                ? "Deactivate Schedule"
                : "Activate Schedule"}
          </button>

        </div>

        {/* DATABASE STATUS */}

        <div className="mt-4 flex items-center justify-center gap-2 border-t border-slate-100 pt-4">

          {schedule.isSaved ? (
            <>
              <ShieldCheck size={14} className="text-emerald-500" />
              <span className="text-[11px] font-semibold text-emerald-600">
                Saved in database
              </span>
            </>
          ) : (
            <>
              <Clock size={14} className="text-slate-400" />
              <span className="text-[11px] font-medium text-slate-400">
                Default timing – not saved yet
              </span>
            </>
          )}

        </div>

      </div>
    </article>
  );
}

// ========================================
// MAIN COMPONENT
// ========================================

export default function MealSchedules() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant",
    });
  }, []);

  // ASSIGNED CAFES

  const [cafes] = useState(getAssignedCafes);

  const [selectedCafeId, setSelectedCafeId] = useState(() => {
    const assignedCafes = getAssignedCafes();

    return assignedCafes[0]?.cafeId
      ? String(assignedCafes[0].cafeId)
      : "";
  });

  const selectedCafe = useMemo(
    () =>
      cafes.find(
        (cafe) =>
          String(cafe.cafeId) === String(selectedCafeId)
      ),
    [cafes, selectedCafeId]
  );

  // SCHEDULE STATE

  const [schedules, setSchedules] = useState(DEFAULT_SCHEDULES);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [autoSchedule, setAutoSchedule] = useState(false);

  // LOAD FROM MONGODB

  const loadSchedules = async () => {
    if (!selectedCafeId) {
      setSchedules(DEFAULT_SCHEDULES);
      return;
    }

    const token = getToken();

    if (!token) {
      setError("Your CRM session has expired. Please log in again.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const response = await api.get("/crm/meal-schedules", {
        params: {
          cafeId: selectedCafeId,
        },
        headers: getHeaders(),
      });

      const savedSchedules = response.data?.data || [];

      const updatedSchedules = DEFAULT_SCHEDULES.map(
        (defaultSchedule) => {
          const savedSchedule = savedSchedules.find(
            (item) =>
              item.mealType === defaultSchedule.mealType
          );

          if (!savedSchedule) {
            return {
              ...defaultSchedule,
              isSaved: false,
            };
          }

          return {
            ...defaultSchedule,
            id: savedSchedule._id || defaultSchedule.mealType,
            startTime: savedSchedule.startTime,
            endTime: savedSchedule.endTime,
            isActive: savedSchedule.isActive,
            isSaved: true,
          };
        }
      );

      setSchedules(updatedSchedules);
    } catch (err) {
      console.error("Load Meal Schedules Error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load meal schedules. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSchedules();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCafeId]);

  // UPDATE LOCAL VALUES

  const updateSchedule = (mealType, field, value) => {
    setSchedules((previous) =>
      previous.map((schedule) =>
        schedule.mealType === mealType
          ? {
              ...schedule,
              [field]: value,
            }
          : schedule
      )
    );

    setError("");
    setSuccess("");
  };

  // SAVE TO MONGODB

  const saveSchedule = async (schedule, overrideActive) => {
    if (!selectedCafeId) {
      setError("Please select a cafe first.");
      return;
    }

    const token = getToken();

    if (!token) {
      setError("Your CRM session has expired. Please log in again.");
      return;
    }

    const activeValue =
      typeof overrideActive === "boolean"
        ? overrideActive
        : schedule.isActive;

    if (!schedule.startTime || !schedule.endTime) {
      setError("Please select both start and end times.");
      return;
    }

    if (schedule.startTime >= schedule.endTime) {
      setError(
        `${schedule.mealType}: End time must be later than start time.`
      );
      return;
    }

    try {
      setSavingId(schedule.mealType);
      setError("");
      setSuccess("");

      const payload = {
        cafeId: selectedCafeId,
        mealType: schedule.mealType,
        startTime: schedule.startTime,
        endTime: schedule.endTime,
        isActive: activeValue,
      };

      const response = await api.put(
        "/crm/meal-schedules",
        payload,
        {
          headers: getHeaders(),
        }
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Unable to save schedule."
        );
      }

      setSchedules((previous) =>
        previous.map((item) =>
          item.mealType === schedule.mealType
            ? {
                ...item,
                isActive: activeValue,
                isSaved: true,
                id: response.data?.data?._id || item.id,
              }
            : item
        )
      );

      setSuccess(
        `${schedule.mealType} schedule saved successfully.`
      );
    } catch (err) {
      console.error("Save Meal Schedule Error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to save schedule. Please try again."
      );
    } finally {
      setSavingId("");
    }
  };

  // ACTIVATE / DEACTIVATE

  const toggleSchedule = async (schedule) => {
    await saveSchedule(schedule, !schedule.isActive);
  };

  // SUMMARY

  const activeCount = schedules.filter(
    (item) => item.isActive
  ).length;

  const savedCount = schedules.filter(
    (item) => item.isSaved
  ).length;

  // ========================================
  // UI
  // ========================================

  return (
    <div className="min-h-screen bg-[#F4F6FB]">

      <CRMSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="min-h-screen w-full lg:ml-64 lg:w-[calc(100%-16rem)]">

        {/* HEADER */}

        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">

          <div className="flex items-center gap-3">

            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl p-2 text-[#03114C] transition hover:bg-slate-100 lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu size={23} />
            </button>

            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-[#03114C] sm:text-xl">
                Meal Schedules
              </h1>

              <p className="hidden text-xs text-slate-500 sm:block">
                Manage your cafe's serving hours
              </p>
            </div>

          </div>

          <button
            type="button"
            onClick={loadSchedules}
            disabled={loading || !selectedCafeId}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-[#03114C] shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />

            <span className="hidden sm:inline">Refresh</span>
          </button>

        </header>

        <main className="mx-auto max-w-[1250px] space-y-7 p-4 sm:p-6 lg:p-8">

          {/* HERO */}

          <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#03114C] via-[#10265D] to-[#1D3C7C] p-6 text-white shadow-xl shadow-[#03114C]/10 sm:p-8 lg:p-9">

            <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border-[35px] border-white/5" />
            <div className="pointer-events-none absolute -bottom-24 right-32 h-64 w-64 rounded-full bg-orange-400/10 blur-3xl" />

            <div className="relative z-10 flex flex-col justify-between gap-7 lg:flex-row lg:items-center">

              <div className="max-w-xl">

                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-orange-200 backdrop-blur-md">
                  <Sparkles size={14} />
                  SEATSIP PARTNER
                </div>

                <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                  Manage Your
                  <span className="block text-orange-400">
                    Meal Timings.
                  </span>
                </h2>

                <p className="mt-3 max-w-lg text-sm leading-relaxed text-blue-100/80 sm:text-base">
                  Organise your breakfast, lunch and dinner
                  serving hours. Keep your menu schedule
                  consistent and easy to manage.
                </p>

                {selectedCafe && (
                  <div className="mt-6 inline-flex max-w-full items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-semibold backdrop-blur-md">
                    <Store size={17} className="shrink-0 text-orange-300" />
                    <span className="truncate">
                      {selectedCafe.cafeName}
                    </span>
                  </div>
                )}

              </div>

              <div className="grid grid-cols-2 gap-3 sm:min-w-[280px]">

                <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-md">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300">
                    <CheckCircle2 size={19} />
                  </div>

                  <p className="mt-4 text-3xl font-extrabold">
                    {activeCount}
                  </p>

                  <p className="mt-1 text-xs font-medium text-blue-100/70">
                    Active schedules
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-md">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-400/15 text-orange-300">
                    <CalendarClock size={19} />
                  </div>

                  <p className="mt-4 text-3xl font-extrabold">
                    {savedCount}
                  </p>

                  <p className="mt-1 text-xs font-medium text-blue-100/70">
                    Saved schedules
                  </p>
                </div>

              </div>

            </div>
          </section>

          {/* CAFE SELECTOR */}

          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">

            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

              <div className="flex items-center gap-3">

                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EDF2FA] text-[#03114C]">
                  <Store size={22} />
                </div>

                <div>
                  <h3 className="font-extrabold text-[#03114C]">
                    Cafe Selection
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    Choose an assigned cafe to manage its schedules.
                  </p>
                </div>

              </div>

              {cafes.length > 0 ? (
                <select
                  value={selectedCafeId}
                  onChange={(e) =>
                    setSelectedCafeId(e.target.value)
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-[#03114C] outline-none transition focus:border-[#03114C] focus:bg-white sm:max-w-[320px]"
                >
                  {cafes.map((cafe) => (
                    <option
                      key={cafe.cafeId}
                      value={cafe.cafeId}
                    >
                      {cafe.cafeName}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-sm font-semibold text-rose-600">
                  No assigned cafes found.
                </span>
              )}

            </div>

            {selectedCafe?.address && (
              <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
                {selectedCafe.address}
              </div>
            )}

          </section>

          {/* ERROR */}

          {error && (
            <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4">
              <AlertCircle
                size={19}
                className="mt-0.5 shrink-0 text-rose-600"
              />

              <p className="text-sm font-semibold text-rose-700">
                {error}
              </p>
            </div>
          )}

          {/* SUCCESS */}

          {success && (
            <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
              <CheckCircle2
                size={19}
                className="mt-0.5 shrink-0 text-emerald-600"
              />

              <p className="text-sm font-semibold text-emerald-700">
                {success}
              </p>
            </div>
          )}

          {/* SECTION HEADING */}

          <section className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">

            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#FB7500]">
                Your serving timetable
              </p>

              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#03114C]">
                Daily Meal Sessions
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Set the opening and closing times for each meal.
              </p>
            </div>

            <span className="text-xs font-semibold text-slate-400">
              {schedules.length} meal categories
            </span>

          </section>

          {/* LOADING */}

          {loading && (
            <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-14 text-sm font-semibold text-slate-500">
              <RefreshCw size={20} className="animate-spin text-[#FB7500]" />
              Loading your meal schedules...
            </div>
          )}

          {/* NO CAFE */}

          {!loading && cafes.length === 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white px-5 py-14 text-center shadow-sm">

              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <Store size={30} />
              </div>

              <h3 className="mt-4 font-extrabold text-[#03114C]">
                No Assigned Cafes
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
                Please contact your administrator to assign a cafe
                to your CRM account.
              </p>

            </div>
          )}

          {/* MEAL CARDS */}

          {!loading && selectedCafeId && (
            <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">

              {schedules.map((schedule) => (
                <MealCard
                  key={schedule.mealType}
                  schedule={schedule}
                  updateSchedule={updateSchedule}
                  saveSchedule={saveSchedule}
                  toggleSchedule={toggleSchedule}
                  savingId={savingId}
                />
              ))}

            </section>
          )}

          {/* AUTO SCHEDULE */}

          {selectedCafeId && (
            <section className="relative overflow-hidden rounded-[24px] border border-orange-100 bg-gradient-to-r from-white to-orange-50/70 p-5 shadow-sm sm:p-6">

              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">

                <div className="flex items-start gap-4">

                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-[#FB7500]">
                    <Coffee size={23} />
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-extrabold text-[#03114C]">
                        Auto Schedule
                      </h3>

                      <span className="rounded-full bg-orange-100 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider text-orange-700">
                        UI Preview
                      </span>
                    </div>

                    <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-500">
                      This is currently a local UI preference only.
                      Automatic menu availability based on meal
                      timings is not connected yet.
                    </p>
                  </div>

                </div>

                <button
                  type="button"
                  onClick={() =>
                    setAutoSchedule((previous) => !previous)
                  }
                  aria-pressed={autoSchedule}
                  className={`relative h-8 w-14 shrink-0 rounded-full transition-colors duration-300 ${
                    autoSchedule
                      ? "bg-emerald-500"
                      : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow-md transition-all duration-300 ${
                      autoSchedule ? "left-7" : "left-1"
                    }`}
                  />
                </button>

              </div>

            </section>
          )}

          {/* FOOTER NOTE */}

          <div className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-4">

            <ShieldCheck
              size={19}
              className="mt-0.5 shrink-0 text-blue-600"
            />

            <p className="text-xs leading-relaxed text-blue-800">
              <strong>Schedule management:</strong> Your meal
              timings and activation status are saved through the
              CRM schedule API. Changes to serving hours will be
              reflected here after reloading the schedules.
            </p>

          </div>

        </main>
      </div>
    </div>
  );
}
