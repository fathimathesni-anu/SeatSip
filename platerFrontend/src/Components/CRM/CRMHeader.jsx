
import React from "react";
import { Menu, Bell } from "lucide-react";

export default function CRMHeader({
  account = {},
  onMenuClick,
  onNotificationClick,
}) {
  const initials = account.fullName
    ? account.fullName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase()
    : "CRM";

  return (
    <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-xl sm:px-7 lg:px-9">

      {/* LEFT: MENU + BRANDING */}
      <div className="flex items-center gap-3">

        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open menu"
          className="rounded-xl p-2 text-slate-700 transition hover:bg-slate-100 lg:hidden"
        >
          <Menu size={22} />
        </button>

        <div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-black tracking-tight text-[#101C45]">
              SEATSIP
            </span>

            <span className="text-sm font-semibold tracking-wide text-[#F47721]">
              PARTNER
            </span>
          </div>

          <p className="hidden text-[11px] font-medium text-slate-400 sm:block">
            Cafe Management Workspace
          </p>
        </div>

      </div>

      {/* RIGHT: NOTIFICATIONS + PROFILE */}
      <div className="flex items-center gap-3 sm:gap-5">

        <button
          type="button"
          aria-label="Notification settings"
          onClick={onNotificationClick}
          className="relative rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-100 hover:text-[#101C45]"
        >
          <Bell size={21} />

          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-orange-500 ring-2 ring-white" />
        </button>

        <div className="flex items-center gap-2.5 border-l border-slate-200 pl-3 sm:pl-5">

          <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-[#101C45] text-xs font-bold text-white">
            {account.profilePicture ? (
              <img
                src={account.profilePicture}
                alt={account.fullName || "Profile"}
                className="h-full w-full object-cover"
              />
            ) : (
              initials
            )}
          </div>

          <div className="hidden min-w-0 sm:block">
            <p className="max-w-[145px] truncate text-xs font-bold text-slate-800">
              {account.fullName || "CRM User"}
            </p>

            <p className="text-[10px] text-slate-500">
              {account.roleTitle || "CRM Staff"}
            </p>
          </div>

        </div>

      </div>
    </header>
  );
}
