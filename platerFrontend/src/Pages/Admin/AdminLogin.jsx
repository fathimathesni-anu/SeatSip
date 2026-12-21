import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Coffee,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowRight,
  Loader2,
  AlertCircle,
  LayoutDashboard,
} from "lucide-react";

import api from "../../services/api";

export default function AdminLogin({ onForgotPassword }) {
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ========================================
  // ADMIN LOGIN
  // ========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isSubmitting) return;

    setError("");

    if (!identifier.trim() || !password.trim()) {
      setError("Please enter both email and password.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await api.post("/admin/auth/login", {
        email: identifier.trim(),
        password,
      });

      if (response.data.success) {
        localStorage.setItem(
          "adminToken",
          response.data.token
        );

        localStorage.setItem(
          "adminInfo",
          JSON.stringify(response.data.admin)
        );

        navigate("/admin/dashboard", {
          replace: true,
        });
      } else {
        setError(
          response.data.message || "Login failed."
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to login. Please check your connection."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#071329] p-4 font-sans sm:p-8">

      {/* ========================================
          BACKGROUND
      ======================================== */}

      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1920&q=85')",
        }}
      />

      {/* Navy Background Overlay */}

      <div className="absolute inset-0 bg-gradient-to-br from-[#071329]/95 via-[#101C45]/85 to-[#071329]/90" />

      {/* Decorative Glow */}

      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-blue-500/15 blur-3xl" />

      <div className="pointer-events-none absolute -bottom-32 -right-24 h-96 w-96 rounded-full bg-orange-500/15 blur-3xl" />

      {/* ========================================
          MAIN CONTAINER
      ======================================== */}

      <div className="relative z-10 w-full max-w-[470px]">

        {/* ========================================
            BRANDING
        ======================================== */}

        <div className="mb-7 flex flex-col items-center text-center">

          {/* Logo */}

          <div className="mb-4 flex items-center gap-3.5">

            <div className="flex h-14 w-14 items-center justify-center rounded-[20px] bg-gradient-to-br from-[#FFAA50] to-[#F46B0A] shadow-[0_8px_30px_rgba(249,115,22,0.35)]">

              <Coffee
                size={32}
                strokeWidth={2.2}
                className="text-white"
              />

            </div>

            <h1 className="text-[42px] font-black leading-none tracking-tight text-white">
              Seat
              <span className="text-[#FF8A24]">
                Sip
              </span>
            </h1>

          </div>

          {/* Admin Badge */}

          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 backdrop-blur-md">

            <ShieldCheck
              size={15}
              className="text-[#FF9A3D]"
            />

            <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-white">
              Admin Portal
            </span>

          </div>

        </div>

        {/* ========================================
            LOGIN CARD
        ======================================== */}

        <div className="overflow-hidden rounded-[30px] border border-white/70 bg-white shadow-[0_25px_80px_rgba(0,0,0,0.25)]">

          {/* Orange Top Accent */}

          <div className="h-1.5 bg-gradient-to-r from-[#FFB04A] via-[#FF8A24] to-[#F46B0A]" />

          <div className="px-6 py-8 sm:px-9 sm:py-9">

            {/* ========================================
                LOGIN HEADER
            ======================================== */}

            <div className="mb-7">

              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EDF2FA] text-[#101C45]">

                <LayoutDashboard
                  size={24}
                  strokeWidth={1.8}
                />

              </div>

              <h2 className="text-[27px] font-extrabold tracking-tight text-[#101C45] sm:text-[30px]">
                Welcome back
              </h2>

              <p className="mt-2 text-sm leading-relaxed text-slate-500">
                Sign in to manage your SeatSip platform.
              </p>

            </div>

            {/* ========================================
                ERROR MESSAGE
            ======================================== */}

            {error && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >

                <AlertCircle
                  size={18}
                  className="mt-0.5 shrink-0"
                />

                <span>{error}</span>

              </div>
            )}

            {/* ========================================
                LOGIN FORM
            ======================================== */}

            <form
              onSubmit={handleSubmit}
              className="space-y-5"
            >

              {/* Email */}

              <div>

                <label
                  htmlFor="admin-email"
                  className="mb-2 block text-sm font-bold text-[#101C45]"
                >
                  Email Address
                </label>

                <div className="relative">

                  <Mail
                    size={19}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="admin-email"
                    type="email"
                    name="email"
                    value={identifier}
                    onChange={(e) =>
                      setIdentifier(e.target.value)
                    }
                    placeholder="Enter admin email"
                    autoComplete="username"
                    required
                    className="h-[52px] w-full rounded-xl border border-slate-200 bg-[#F8FAFD] pl-12 pr-4 text-sm text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-[#101C45] focus:bg-white focus:ring-4 focus:ring-[#101C45]/10"
                  />

                </div>

              </div>

              {/* Password */}

              <div>

                <label
                  htmlFor="admin-password"
                  className="mb-2 block text-sm font-bold text-[#101C45]"
                >
                  Password
                </label>

                <div className="relative">

                  <LockKeyhole
                    size={19}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={password}
                    onChange={(e) =>
                      setPassword(e.target.value)
                    }
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                    className="h-[52px] w-full rounded-xl border border-slate-200 bg-[#F8FAFD] pl-12 pr-12 text-sm text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-[#101C45] focus:bg-white focus:ring-4 focus:ring-[#101C45]/10"
                  />

                  {/* Show / Hide Password */}

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword((prev) => !prev)
                    }
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                    className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-[#101C45]"
                  >

                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}

                  </button>

                </div>

              </div>

              {/* Forgot Password */}

              {onForgotPassword && (
                <div className="flex justify-end">

                  <button
                    type="button"
                    onClick={onForgotPassword}
                    className="cursor-pointer text-sm font-semibold text-[#101C45] transition hover:text-[#F46B0A] hover:underline"
                  >
                    Forgot password?
                  </button>

                </div>
              )}

              {/* Login Button */}

              <button
                type="submit"
                disabled={isSubmitting}
                className="group flex h-[54px] w-full cursor-pointer items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-[#FF922E] to-[#F46B0A] text-base font-bold text-white shadow-[0_6px_20px_rgba(249,115,22,0.25)] transition-all duration-200 hover:shadow-[0_8px_25px_rgba(249,115,22,0.4)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              >

                {isSubmitting ? (
                  <>
                    <Loader2
                      size={21}
                      className="animate-spin"
                    />

                    Signing in...
                  </>
                ) : (
                  <>
                    Sign In

                    <ArrowRight
                      size={20}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </>
                )}

              </button>

            </form>

            {/* ========================================
                CARD FOOTER
            ======================================== */}

            <div className="mt-7 flex items-center justify-center gap-2 border-t border-slate-100 pt-5">

              <ShieldCheck
                size={17}
                className="text-[#101C45]"
              />

              <span className="text-xs font-medium text-slate-500">
                Authorized administrators only
              </span>

            </div>

          </div>

        </div>

        {/* ========================================
            PAGE FOOTER
        ======================================== */}

        <div className="mt-6 text-center">

          <p className="text-xs font-medium tracking-wide text-white/70">
            SeatSip Admin • Platform Management
          </p>

        </div>

      </div>

    </div>
  );
}