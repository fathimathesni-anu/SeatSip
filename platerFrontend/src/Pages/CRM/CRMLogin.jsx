
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  User,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Coffee,
  LoaderCircle,
  Store,
  ClipboardList,
  UsersRound,
} from "lucide-react";

import api from "../../services/api";

// ========================================
// SEATSIP PARTNER LOGO
// ========================================

function SeatSipLogo({ light = false }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FB7500] shadow-lg">
        <Coffee size={32} className="text-white" strokeWidth={2} />
      </div>

      <div className="leading-none">
        <h1
          className={`text-3xl font-black tracking-tight ${
            light ? "text-white" : "text-[#03114C]"
          }`}
        >
          Seat<span className="text-[#FB7500]">Sip</span>
        </h1>

        <p
          className={`mt-1 text-[11px] font-bold uppercase tracking-[0.32em] ${
            light ? "text-white/70" : "text-[#475569]"
          }`}
        >
          Partner
        </p>
      </div>
    </div>
  );
}

// ========================================
// CRM LOGIN
// ========================================

export default function CRMLogin() {
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  // ========================================
  // LOGIN HANDLER
  // ========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setInfo("");

    const cleanIdentifier = identifier.trim().toLowerCase();

    if (!cleanIdentifier) {
      setError("Please enter your email address.");
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/crm/auth/login", {
        identifier: cleanIdentifier,
        password,
      });

      const result = response.data;

      if (!result.success || !result.token) {
        setError(result.message || "Unable to login.");
        return;
      }

      sessionStorage.setItem("platerCRMToken", result.token);

      sessionStorage.setItem(
        "platerCRMUser",
        JSON.stringify(result.crmUser)
      );

      sessionStorage.setItem(
        "platerCRMAssignedCafes",
        JSON.stringify(result.assignedCafes || [])
      );

      navigate("/crm/dashboard", { replace: true });

    } catch (err) {
      console.error("CRM Login Error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to connect to the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // FORGOT PASSWORD
  // ========================================

  const handleForgotPassword = () => {
    setError("");

    setInfo(
      "Please contact your SeatSip administrator to reset your CRM password."
    );
  };

  // ========================================
  // PAGE UI
  // ========================================

  return (
    <div className="min-h-screen bg-[#EDF2FA] font-sans">

      <div className="flex min-h-screen">

        {/* LEFT BRANDING PANEL */}

        <aside className="relative hidden w-[48%] flex-col justify-between overflow-hidden bg-[#03114C] p-10 text-white lg:flex xl:p-14">

          {/* Background decorations */}

          <div className="pointer-events-none absolute -right-28 -top-28 h-80 w-80 rounded-full bg-[#FB7500]/20 blur-[100px]" />

          <div className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-blue-500/20 blur-[100px]" />

          <div className="pointer-events-none absolute right-[-100px] top-[30%] h-80 w-80 rounded-full border border-white/10" />

          <div className="pointer-events-none absolute right-[-140px] top-[25%] h-[420px] w-[420px] rounded-full border border-white/5" />

          {/* Logo */}

          <div className="relative z-10">
            <SeatSipLogo light />
          </div>

          {/* Branding content */}

          <div className="relative z-10 my-12 max-w-lg">

            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2">
              <Coffee size={16} className="text-[#FB7500]" />

              <span className="text-xs font-semibold tracking-wide text-white/90">
                Partner Management Portal
              </span>
            </div>

            <h2 className="text-4xl font-black leading-[1.12] tracking-tight xl:text-5xl">
              Manage your cafe

              <span className="mt-2 block text-[#FB7500]">
                smarter.
              </span>
            </h2>

            <p className="mt-5 max-w-md text-base leading-relaxed text-white/70">
              Manage orders, menus, tables and customers
              from one powerful partner dashboard.
            </p>

            {/* Feature cards */}

            <div className="mt-8 grid grid-cols-1 gap-3 xl:grid-cols-3">

              {[
                { icon: ClipboardList, label: "Orders" },
                { icon: Store, label: "Cafe Management" },
                { icon: UsersRound, label: "Customers" },
              ].map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm xl:flex-col xl:items-start"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FB7500]/15 text-[#FB7500]">
                    <Icon size={21} />
                  </div>

                  <span className="text-sm font-semibold text-white/90">
                    {label}
                  </span>
                </div>
              ))}

            </div>

          </div>

          {/* Branding footer */}

          <div className="relative z-10">
            <div className="mb-5 h-px bg-white/15" />

            <p className="text-sm font-medium tracking-[0.22em] text-white/70">
              Sit · Sip · Enjoy
            </p>
          </div>

        </aside>

        {/* RIGHT LOGIN PANEL */}

        <main className="relative flex min-h-screen flex-1 items-center justify-center overflow-hidden px-4 py-8 sm:px-8">

          {/* Background decorations */}

          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#FB7500]/10 blur-3xl" />

          <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-[#03114C]/10 blur-3xl" />

          <div className="relative z-10 w-full max-w-[440px]">

            {/* Mobile logo */}

            <div className="mb-8 flex justify-center lg:hidden">
              <SeatSipLogo />
            </div>

            {/* Login card */}

            <div className="rounded-[30px] border border-white/80 bg-white/95 p-6 shadow-[0_20px_70px_rgba(3,17,76,0.10)] backdrop-blur-xl sm:p-9">

              {/* Security icon */}

              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFECD8] text-[#FB7500]">
                <ShieldCheck size={29} strokeWidth={1.8} />
              </div>

              {/* Heading */}

              <h2 className="text-3xl font-black leading-tight tracking-tight text-[#03114C]">
                Partner Login
              </h2>

              <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                Welcome back! Sign in to access your
                SeatSip Partner dashboard.
              </p>

              <div className="my-6 h-px bg-[#E2E8F0]" />

              {/* Error */}

              {error && (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3"
                >
                  <AlertCircle
                    size={18}
                    className="shrink-0 text-rose-600"
                  />

                  <p className="text-sm text-rose-700">
                    {error}
                  </p>
                </div>
              )}

              {/* Information */}

              {info && (
                <div
                  role="status"
                  className="mb-5 rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800"
                >
                  {info}
                </div>
              )}

              {/* Login form */}

              <form onSubmit={handleSubmit} className="space-y-5">

                {/* Email */}

                <div>
                  <label
                    htmlFor="crm-identifier"
                    className="mb-2 block text-sm font-bold text-[#03114C]"
                  >
                    Email Address
                  </label>

                  <div className="relative">

                    <User
                      size={19}
                      className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#64748B]"
                    />

                    <input
                      id="crm-identifier"
                      type="email"
                      value={identifier}
                      onChange={(e) => {
                        setIdentifier(e.target.value);
                        setError("");
                        setInfo("");
                      }}
                      placeholder="Enter your email"
                      autoComplete="username"
                      required
                      disabled={loading}
                      className="w-full rounded-2xl border border-[#DCE4F0] bg-[#F4F7FC] py-4 pl-12 pr-4 text-sm font-medium text-[#03114C] outline-none transition placeholder:text-[#94A3B8] focus:border-[#03114C] focus:bg-white focus:ring-4 focus:ring-[#03114C]/10"
                    />

                  </div>
                </div>

                {/* Password */}

                <div>
                  <label
                    htmlFor="crm-password"
                    className="mb-2 block text-sm font-bold text-[#03114C]"
                  >
                    Password
                  </label>

                  <div className="relative">

                    <Lock
                      size={19}
                      className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#64748B]"
                    />

                    <input
                      id="crm-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setError("");
                        setInfo("");
                      }}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      required
                      disabled={loading}
                      className="w-full rounded-2xl border border-[#DCE4F0] bg-[#F4F7FC] py-4 pl-12 pr-12 text-sm font-medium text-[#03114C] outline-none transition placeholder:text-[#94A3B8] focus:border-[#03114C] focus:bg-white focus:ring-4 focus:ring-[#03114C]/10"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-[#64748B] transition hover:text-[#03114C]"
                    >
                      {showPassword ? (
                        <EyeOff size={19} />
                      ) : (
                        <Eye size={19} />
                      )}
                    </button>

                  </div>
                </div>

                {/* Forgot password */}

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-sm font-semibold text-[#03114C] transition hover:text-[#FB7500]"
                  >
                    Forgot Password?
                  </button>
                </div>

                {/* Login button */}

                <button
                  type="submit"
                  disabled={loading}
                  className="group flex w-full items-center justify-center gap-3 rounded-2xl bg-[#03114C] py-4 text-sm font-bold text-white shadow-[0_8px_20px_rgba(3,17,76,0.20)] transition hover:bg-[#10265F] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <LoaderCircle size={20} className="animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign In to Partner Portal

                      <ArrowRight
                        size={19}
                        className="transition-transform group-hover:translate-x-1"
                      />
                    </>
                  )}
                </button>

              </form>

              {/* Security footer */}

              <div className="mt-6 flex items-center justify-center gap-2 text-xs font-medium text-[#64748B]">
                <ShieldCheck size={15} className="text-[#FB7500]" />
                Authorized partner access only
              </div>

            </div>

            {/* Page footer */}

            <p className="mt-6 text-center text-xs font-medium text-[#64748B]">
              © {new Date().getFullYear()} SeatSip Partner
              <span className="mx-2 text-[#FB7500]">•</span>
              Sit · Sip · Enjoy
            </p>

          </div>

        </main>

      </div>
    </div>
  );
}
