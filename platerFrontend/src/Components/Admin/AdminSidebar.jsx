import React from "react";
import { NavLink, useNavigate } from "react-router-dom";

import {
  LayoutDashboard,
  Store,
  UserCheck,
  UserCog,
  Award,
  History,
  BarChart3,
  Settings,
  X,
  LogOut,
  QrCode,
  ShieldCheck,
  Coffee,
  ChevronRight,
} from "lucide-react";

// ========================================
// ADMIN NAVIGATION
// ========================================

const NAV_ITEMS = [
  {
    label: "Dashboard",
    path: "/admin/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "CRM Management",
    path: "/admin/crm",
    icon: UserCog,
  },
  {
    label: "Shop Management",
    path: "/admin/shops",
    icon: Store,
  },
  {
    label: "Tables & QR Codes",
    path: "/admin/tables",
    icon: QrCode,
  },
  {
    label: "Customer Approvals",
    path: "/admin/customer-approvals",
    icon: UserCheck,
  },
  {
    label: "Loyalty Rules",
    path: "/admin/loyalty-rules",
    icon: Award,
  },
  {
    label: "Loyalty Transactions",
    path: "/admin/loyalty-transactions",
    icon: History,
  },
  {
    label: "Reports",
    path: "/admin/reports",
    icon: BarChart3,
  },
  {
    label: "Settings",
    path: "/admin/settings",
    icon: Settings,
  },
];

// ========================================
// ADMIN SIDEBAR
// ========================================

export default function AdminSidebar({
  sidebarOpen,
  onClose,
}) {
  const navigate = useNavigate();

  // ========================================
  // LOGOUT
  // ========================================

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminInfo");

    if (onClose) onClose();

    navigate("/admin/login", {
      replace: true,
    });
  };

  return (
    <>
      {/* ========================================
          MOBILE OVERLAY
      ======================================== */}

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#07132E]/60 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* ========================================
          SIDEBAR
      ======================================== */}

      <aside
        className={`
          fixed left-0 top-0 z-50
          flex h-[100dvh] w-64 flex-col
          overflow-hidden
          border-r border-white/10
          bg-gradient-to-b
          from-[#101C45]
          via-[#0B1638]
          to-[#070F29]
          text-white
          shadow-[8px_0_35px_rgba(15,23,42,0.12)]
          transition-transform duration-300 ease-in-out
          ${
            sidebarOpen
              ? "translate-x-0"
              : "-translate-x-full"
          }
          lg:translate-x-0
        `}
      >
        {/* Decorative Background */}

        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-blue-500/10 blur-3xl" />

          <div className="absolute -bottom-20 -left-20 h-48 w-48 rounded-full bg-orange-500/5 blur-3xl" />
        </div>

        {/* ========================================
            BRAND HEADER
        ======================================== */}

        <div className="relative shrink-0 border-b border-white/10 px-5 pb-5 pt-6">
          <div className="flex items-center justify-between">
            {/* SeatSip Logo */}

            <div className="flex items-center gap-3">
              <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF9B38] to-[#F66A00] shadow-[0_6px_20px_rgba(249,115,22,0.3)]">
                <Coffee
                  size={27}
                  strokeWidth={2.2}
                  className="text-white"
                />
              </div>

              <div>
                <h1 className="text-[27px] font-extrabold leading-none tracking-tight text-white">
                  Seat
                  <span className="text-[#FF8A24]">
                    Sip
                  </span>
                </h1>

                <div className="mt-1.5 flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#FF8A24]" />

                  <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-blue-200">
                    Admin
                  </span>
                </div>
              </div>
            </div>

            {/* Mobile Close */}

            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-blue-100 transition hover:bg-white/15 lg:hidden"
              aria-label="Close sidebar"
            >
              <X size={19} />
            </button>
          </div>
        </div>

        {/* ========================================
            NAVIGATION
        ======================================== */}

        <div className="relative min-h-0 flex-1 overflow-y-auto px-3 py-5">
          <div className="mb-4 flex items-center gap-3 px-3">
            <p className="shrink-0 text-[10px] font-bold uppercase tracking-[0.2em] text-blue-300/70">
              Main Menu
            </p>

            <div className="h-px flex-1 bg-white/10" />
          </div>

          <nav className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === "/admin/dashboard"}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `
                      group relative
                      flex min-h-[46px] items-center gap-3
                      overflow-hidden rounded-xl
                      px-3.5 py-2.5
                      text-[13px] font-semibold
                      transition-all duration-200
                      ${
                        isActive
                          ? "bg-gradient-to-r from-[#FF8A24] to-[#F46B0A] text-white shadow-[0_4px_15px_rgba(249,115,22,0.24)]"
                          : "text-[#CBD5E8] hover:bg-white/[0.07] hover:text-white"
                      }
                    `
                  }
                >
                  {({ isActive }) => (
                    <>
                      {/* Navigation Icon */}

                      <span
                        className={`
                          flex h-8 w-8 shrink-0
                          items-center justify-center
                          rounded-lg transition-colors
                          ${
                            isActive
                              ? "bg-white/20 text-white"
                              : "bg-white/[0.06] text-[#A9B9D7] group-hover:bg-white/10 group-hover:text-white"
                          }
                        `}
                      >
                        <Icon
                          size={18}
                          strokeWidth={isActive ? 2.3 : 1.8}
                        />
                      </span>

                      {/* Navigation Label */}

                      <span className="min-w-0 flex-1">
                        {item.label}
                      </span>

                      {/* Active Indicator */}

                      {isActive && (
                        <ChevronRight
                          size={16}
                          className="shrink-0 text-white/90"
                        />
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* ========================================
            BOTTOM SECTION
        ======================================== */}

        <div className="relative shrink-0 border-t border-white/10 px-4 pb-5 pt-4">
          {/* Admin Workspace Card */}

          <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-3.5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-400/10 text-[#FF9A3D]">
                <ShieldCheck
                  size={22}
                  strokeWidth={1.8}
                />
              </div>

              <div className="min-w-0">
                <p className="text-sm font-bold text-white">
                  Admin Workspace
                </p>

                <p className="mt-0.5 text-[11px] text-blue-200/70">
                  Platform Management
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-200/60">
                SeatSip
              </span>

              <span className="rounded-md bg-white/[0.07] px-2 py-0.5 text-[10px] text-blue-200">
                v1.0.0
              </span>
            </div>
          </div>

          {/* Logout Button */}

          <button
            type="button"
            onClick={handleLogout}
            className="group mt-3 flex w-full items-center justify-center gap-2.5 rounded-xl border border-red-400/20 bg-red-500/[0.06] px-4 py-3 text-sm font-semibold text-red-300 transition-all duration-200 hover:border-red-400/40 hover:bg-red-500/15 hover:text-red-200"
          >
            <LogOut
              size={18}
              className="transition-transform group-hover:translate-x-0.5"
            />

            Logout
          </button>
        </div>
      </aside>
    </>
  );
}