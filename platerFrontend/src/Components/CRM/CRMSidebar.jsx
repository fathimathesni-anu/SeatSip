
import React from "react";
import { NavLink, useNavigate } from "react-router-dom";

import {
  LayoutDashboard,
  ClipboardList,
  Utensils,
  CalendarDays,
  Armchair,
  Users,
  BarChart3,
  Settings,
  X,
  LogOut,
  Coins,
  Coffee,
  Sparkles,
  ChevronRight,
} from "lucide-react";

// ========================================
// CRM NAVIGATION ITEMS
// ========================================

const NAV_ITEMS = [
  {
    label: "Dashboard",
    path: "/crm/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Orders",
    path: "/crm/orders",
    icon: ClipboardList,
  },
  {
    label: "Menu Management",
    path: "/crm/menu",
    icon: Utensils,
  },
  {
    label: "Meal Schedules",
    path: "/crm/schedules",
    icon: CalendarDays,
  },
  {
    label: "Table Management",
    path: "/crm/tables",
    icon: Armchair,
  },
  {
    label: "Customers",
    path: "/crm/customers",
    icon: Users,
  },
  {
    label: "Loyalty Management",
    path: "/crm/loyalty",
    icon: Coins,
    permission: "Loyalty",
  },
  {
    label: "Reports",
    path: "/crm/reports",
    icon: BarChart3,
    permission: "Reports",
  },
  {
    label: "Settings",
    path: "/crm/settings",
    icon: Settings,
  },
];

// ========================================
// CRM SIDEBAR
// ========================================

export default function CRMSidebar({
  isOpen = false,
  onClose = () => {},
}) {
  const navigate = useNavigate();

  // ========================================
  // CRM USER INFORMATION
  // ========================================

  let crmUser = {};
  let assignedCafes = [];

  try {
    crmUser = JSON.parse(
      sessionStorage.getItem("platerCRMUser") || "{}"
    );

    assignedCafes = JSON.parse(
      sessionStorage.getItem("platerCRMAssignedCafes") || "[]"
    );

    if (!Array.isArray(assignedCafes)) {
      assignedCafes = [];
    }
  } catch (error) {
    console.error("Unable to load CRM sidebar profile:", error);
  }

  const userName =
    crmUser?.name ||
    crmUser?.fullName ||
    "CRM User";

  const userRole = crmUser?.role || "Staff";

  const cafeName =
    assignedCafes[0]?.cafeName || "No assigned cafe";

  const userInitial = userName.charAt(0).toUpperCase();

  // ========================================
  // CRM PERMISSIONS
  // ========================================

  const userPermissions = crmUser?.permissions || {};

  const visibleNavItems = NAV_ITEMS.filter((item) => {
    if (!item.permission) {
      return true;
    }

    return (
      userPermissions.All === true ||
      userPermissions[item.permission] === true
    );
  });

  // ========================================
  // LOGOUT
  // ========================================

  const handleLogout = () => {
    sessionStorage.removeItem("platerCRMToken");
    sessionStorage.removeItem("platerCRMUser");
    sessionStorage.removeItem("platerCRMAssignedCafes");

    navigate("/crm/login", {
      replace: true,
    });
  };

  // ========================================
  // UI
  // ========================================

  return (
    <>
      {/* MOBILE BACKDROP */}

      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-[#03114C]/60 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* SIDEBAR */}

      <aside
        className={`
          fixed inset-y-0 left-0 z-50
          flex h-dvh w-64 shrink-0 flex-col
          overflow-hidden bg-[#03114C] text-white
          shadow-2xl shadow-blue-950/20
          transition-transform duration-300 ease-in-out

          lg:fixed lg:left-0 lg:top-0 lg:z-30
          lg:h-screen lg:translate-x-0 lg:shadow-none

          ${
            isOpen
              ? "translate-x-0"
              : "-translate-x-full lg:translate-x-0"
          }
        `}
      >

        {/* BRAND HEADER */}

        <div className="relative flex h-[78px] min-h-[78px] items-center justify-between border-b border-white/10 px-5">

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FB7500] text-white shadow-lg shadow-orange-950/20">
              <Coffee size={22} strokeWidth={2.2} />
            </div>

            <div>
              <h1 className="text-[19px] font-extrabold tracking-tight text-white">
                SeatSip
              </h1>

              <p className="-mt-0.5 text-[10px] font-bold uppercase tracking-[0.19em] text-[#FFAD70]">
                Partner workspace
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-lg p-2 text-slate-300 transition hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* WORKSPACE LABEL */}

        <div className="px-5 pb-2 pt-6">
          <div className="flex items-center gap-2">
            <Sparkles size={13} className="text-[#FB923C]" />

            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-slate-400">
              Workspace
            </p>
          </div>
        </div>

        {/* NAVIGATION */}

        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain px-3.5 py-3 [scrollbar-color:#334155_transparent] [scrollbar-width:thin]">

          {visibleNavItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/crm/dashboard"}
                onClick={onClose}
                className={({ isActive }) =>
                  `
                    group relative flex w-full items-center gap-3.5
                    overflow-hidden rounded-xl px-4 py-3
                    text-[13px] font-semibold
                    transition-all duration-200

                    ${
                      isActive
                        ? "bg-white text-[#03114C] shadow-lg shadow-black/10"
                        : "text-slate-300 hover:bg-white/[0.08] hover:text-white"
                    }
                  `
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-[#FB7500]" />
                    )}

                    <Icon
                      size={19}
                      strokeWidth={isActive ? 2.3 : 1.9}
                      className={`
                        shrink-0 transition-colors
                        ${
                          isActive
                            ? "text-[#FB7500]"
                            : "text-slate-400 group-hover:text-[#FFAD70]"
                        }
                      `}
                    />

                    <span className="min-w-0 flex-1 truncate">
                      {item.label}
                    </span>

                    {isActive && (
                      <ChevronRight
                        size={15}
                        className="shrink-0 text-[#FB7500]"
                      />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* CAFE INFORMATION */}

        <div className="mx-4 mb-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3.5">

          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FB7500]/15 text-[#FFAD70]">
              <Coffee size={16} />
            </div>

            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-slate-400">
                Assigned Cafe
              </p>

              <p className="mt-0.5 truncate text-xs font-bold text-white">
                {cafeName}
              </p>
            </div>
          </div>
        </div>

        {/* PROFILE AND LOGOUT */}

        <div className="shrink-0 border-t border-white/10 bg-[#020D35]/50 p-4">

          <div className="flex items-center gap-3 rounded-xl px-1 py-2">

            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FB7500] to-[#FFAD70] text-base font-extrabold text-white shadow-md ring-2 ring-white/10">
              {userInitial}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-white">
                {userName}
              </p>

              <p className="mt-0.5 truncate text-[11px] font-medium text-slate-400">
                {userRole}
              </p>
            </div>

            <span
              className="h-2 w-2 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]"
              title="CRM session active"
            />
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 flex w-full items-center gap-3 rounded-xl border border-red-400/10 px-4 py-3 text-[13px] font-semibold text-red-300 transition-all duration-200 hover:border-red-400/20 hover:bg-red-500/10 hover:text-red-200"
          >
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>

          <p className="mt-3 text-center text-[9px] font-medium tracking-wide text-slate-500">
            SEATSIP PARTNER · {new Date().getFullYear()}
          </p>
        </div>

      </aside>
    </>
  );
}
