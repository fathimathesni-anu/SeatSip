
import React from "react";
import { Coffee, Wrench, RefreshCw } from "lucide-react";

export default function MaintenanceScreen() {
  const handleRefresh = () => {
    window.location.reload();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#EDF2FA] px-5 py-10">
      <div className="w-full max-w-md rounded-3xl border border-slate-100 bg-white p-8 text-center shadow-xl sm:p-10">

        {/* Plater Logo */}
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-[#03114C]">
          <Coffee size={38} className="text-white" />
        </div>

        <h1 className="mt-6 text-3xl font-extrabold tracking-wide text-[#03114C]">
          PLATER
        </h1>

        <p className="mt-2 text-sm font-medium tracking-widest text-[#FB7500]">
          YOUR FOOD, YOUR WAY
        </p>

        {/* Maintenance Icon */}
        <div className="mx-auto mt-9 flex h-20 w-20 items-center justify-center rounded-full bg-orange-50">
          <Wrench size={38} className="text-[#FB7500]" />
        </div>

        <h2 className="mt-6 text-2xl font-bold text-[#03114C]">
          We'll Be Back Soon!
        </h2>

        <p className="mt-4 text-sm leading-7 text-slate-600">
          Plater is temporarily unavailable due to scheduled maintenance.
          We're working to improve your experience.
        </p>

        <p className="mt-3 text-sm font-medium text-slate-500">
          Thank you for your patience!
        </p>

        <button
          onClick={handleRefresh}
          className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-[#FB7500] px-5 py-3.5 font-semibold text-white transition hover:bg-orange-600"
        >
          <RefreshCw size={18} />
          Check Again
        </button>

        <p className="mt-6 text-xs text-slate-400">
          © {new Date().getFullYear()} Plater. All rights reserved.
        </p>
      </div>
    </div>
  );
}
