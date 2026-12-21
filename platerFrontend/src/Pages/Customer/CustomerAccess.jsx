import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  Coffee,
  ArrowLeft,
  Phone,
  ShieldCheck,
  UserRound,
  Utensils,
  CheckCircle,
  LoaderCircle,
  AlertCircle,
  Gift,
  ChevronRight,
  LockKeyhole,
  Sparkles,
  MapPin,
} from "lucide-react";

import api from "../../services/api";

const CUSTOMER_TOKEN_KEY = "platerCustomerToken";
const CUSTOMER_DATA_KEY = "platerCustomer";
const GUEST_SESSION_KEY = "platerGuestSession";

export default function CustomerAccess() {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    cafeId = "",
    cafeName = "",
    cafeAddress = "",
    tableId = "",
    tableNumber = "",
    qrToken = "",
  } = location.state || {};

  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [name, setName] = useState("");

  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);

  const [loading, setLoading] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const getFormattedPhone = () => `+91${phone}`;

  // ========================================
  // SAVE CUSTOMER LOGIN
  // ========================================

  const persistSessionAndNavigateHome = (token, customerData) => {
    if (!token) {
      setError("Customer authentication token is missing.");
      return;
    }

    const normalizedCustomer = {
      ...customerData,
      phone: customerData?.phone || getFormattedPhone(),
    };

    localStorage.removeItem(CUSTOMER_TOKEN_KEY);
    sessionStorage.removeItem(CUSTOMER_TOKEN_KEY);

    localStorage.setItem(CUSTOMER_TOKEN_KEY, token);
    sessionStorage.setItem(CUSTOMER_TOKEN_KEY, token);

    localStorage.setItem(
      CUSTOMER_DATA_KEY,
      JSON.stringify(normalizedCustomer)
    );

    sessionStorage.setItem(
      CUSTOMER_DATA_KEY,
      JSON.stringify(normalizedCustomer)
    );

    navigate("/customer/home", {
      state: {
        cafeId,
        cafeName,
        cafeAddress,
        tableId,
        tableNumber,
        qrToken,
        registered: true,
        guest: false,
        customer: normalizedCustomer,
        loyaltyCustomer: normalizedCustomer,
        phone: normalizedCustomer.phone,
      },
    });
  };

  // ========================================
  // SEND OTP
  // ========================================

  const handleSendOTP = async () => {
    setError("");
    setMessage("");

    if (!/^[6-9]\d{9}$/.test(phone)) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/customers/generate-otp", {
        phone: getFormattedPhone(),
      });

      if (response.data?.success) {
        setOtpSent(true);
        setOtpVerified(false);
        setOtp("");
        setName("");
        setIsRegistered(false);

        setMessage("OTP sent successfully. Please verify your number.");

        if (response.data.developmentOTP) {
          console.log(
            "SeatSip Development OTP:",
            response.data.developmentOTP
          );
        }
      } else {
        setError(response.data?.message || "Unable to generate OTP.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to generate OTP. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // VERIFY OTP
  // ========================================

  const handleVerifyOTP = async () => {
    setError("");
    setMessage("");

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/customers/verify-otp", {
        phone: getFormattedPhone(),
        otp,
      });

      if (response.data?.success) {
        setOtpVerified(true);
        setIsRegistered(false);
        setMessage("Mobile number verified successfully.");
      } else {
        setError(response.data?.message || "OTP verification failed.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "OTP verification failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // CUSTOMER REGISTRATION
  // ========================================

  const handleRegister = async () => {
    setError("");
    setMessage("");

    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (!otpVerified) {
      setError("Please verify your mobile number first.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/customers/register", {
        name: name.trim(),
        phone: getFormattedPhone(),
      });

      if (response.data?.success) {
        setIsRegistered(true);
        setMessage(
          "Registration successful! Your account is awaiting admin approval."
        );
      } else {
        setError(response.data?.message || "Registration failed.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Customer registration failed."
      );
    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // EXISTING CUSTOMER LOGIN
  // ========================================

  const handleContinue = async () => {
    setError("");
    setMessage("");

    if (!otpVerified) {
      setError("Please verify your mobile number first.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/customers/login", {
        phone: getFormattedPhone(),
      });

      if (response.data?.success) {
        persistSessionAndNavigateHome(
          response.data.token,
          response.data.customer
        );
      } else {
        setError(response.data?.message || "Unable to continue.");
      }
    } catch (err) {
      const status = err.response?.status;

      if (status === 404) {
        setMessage(
          "Your number is verified. Please complete registration."
        );
        setIsRegistered(false);
      } else if (status === 403) {
        setError(
          err.response?.data?.message ||
            "Your account is awaiting admin approval."
        );
      } else {
        setError(
          err.response?.data?.message ||
            "Unable to continue. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // GUEST ORDERING
  // ========================================

  const handleGuest = async () => {
    setError("");
    setMessage("");

    try {
      setGuestLoading(true);

      let savedSession = null;

      try {
        savedSession = JSON.parse(
          sessionStorage.getItem(GUEST_SESSION_KEY) || "null"
        );
      } catch {
        savedSession = null;
      }

      const existingSessionIsValid =
        savedSession?.guestSessionToken &&
        savedSession?.cafeId === cafeId &&
        savedSession?.tableId === tableId &&
        (!savedSession.expiresAt ||
          new Date(savedSession.expiresAt).getTime() > Date.now());

      if (existingSessionIsValid) {
        navigate(
          `/customer/home?table=${encodeURIComponent(tableNumber)}&guest=true`,
          {
            state: {
              cafeId,
              cafeName,
              cafeAddress,
              tableId,
              tableNumber,
              qrToken,
              guest: true,
              registered: false,
              guestSessionToken: savedSession.guestSessionToken,
              guestSessionId: savedSession.guestSessionId,
            },
          }
        );

        return;
      }

      if (!qrToken) {
        setError("Please scan the cafe QR code again to continue as guest.");
        return;
      }

      const response = await api.post("/qr/guest-session", {
        qrToken,
      });

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Unable to start guest session."
        );
      }

      const sessionData =
        response.data.guestSession ||
        response.data.data?.guestSession ||
        response.data.data ||
        {};

      const guestSessionToken =
        response.data.guestSessionToken ||
        sessionData.guestSessionToken;

      const guestSessionId =
        sessionData.guestSessionId ||
        sessionData._id ||
        sessionData.id ||
        "";

      if (!guestSessionToken) {
        throw new Error(
          "Guest session token was not returned by the server."
        );
      }

      const guestSession = {
        ...sessionData,
        guestSessionToken,
        guestSessionId,
        cafeId: sessionData.cafeId || cafeId,
        cafeName: sessionData.cafeName || cafeName,
        tableId: sessionData.tableId || tableId,
        tableNumber: sessionData.tableNumber || tableNumber,
        qrToken,
      };

      sessionStorage.setItem(
        GUEST_SESSION_KEY,
        JSON.stringify(guestSession)
      );

      navigate(
        `/customer/home?table=${encodeURIComponent(tableNumber)}&guest=true`,
        {
          state: {
            cafeId: guestSession.cafeId,
            cafeName: guestSession.cafeName,
            cafeAddress,
            tableId: guestSession.tableId,
            tableNumber: guestSession.tableNumber,
            qrToken,
            guest: true,
            registered: false,
            guestSessionToken,
            guestSessionId,
          },
        }
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to continue as guest. Please try again."
      );
    } finally {
      setGuestLoading(false);
    }
  };

  // ========================================
  // NAVIGATION
  // ========================================

  const handleBack = () => {
    if (qrToken) {
      navigate(`/customer/qr-landing?qr=${encodeURIComponent(qrToken)}`);
    } else {
      navigate(-1);
    }
  };

  const handleChangePhone = () => {
    setOtpSent(false);
    setOtpVerified(false);
    setOtp("");
    setName("");
    setIsRegistered(false);
    setError("");
    setMessage("");
  };

  const handlePhoneChange = (event) => {
    setPhone(event.target.value.replace(/\D/g, "").slice(0, 10));
    setError("");
  };

  const handleOtpChange = (event) => {
    setOtp(event.target.value.replace(/\D/g, "").slice(0, 6));
    setError("");
  };

  const handleNameChange = (event) => {
    setName(event.target.value);
    setError("");
  };

  // ========================================
  // CUSTOMER ACCESS UI
  // ========================================

  return (
    <div className="min-h-screen bg-[#EDF2FA] px-3 py-4 sm:flex sm:items-center sm:justify-center sm:px-5">
      <main className="mx-auto w-full max-w-[430px] overflow-hidden rounded-[30px] border border-white/80 bg-white shadow-[0_24px_80px_rgba(3,17,76,0.13)]">

        {/* BRAND HEADER */}

        <header className="relative overflow-hidden bg-gradient-to-br from-[#03114C] via-[#10266D] to-[#03114C] px-6 pb-8 pt-5 text-white">

          <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/5" />

          <div className="pointer-events-none absolute -bottom-24 -left-16 h-52 w-52 rounded-full bg-[#FB7500]/15 blur-2xl" />

          <button
            type="button"
            onClick={handleBack}
            className="relative inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-blue-100 transition hover:bg-white/20"
          >
            <ArrowLeft size={16} />
            Back
          </button>

          <div className="relative mt-6 flex flex-col items-center text-center">

            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/10 shadow-inner">
              <Coffee size={30} className="text-[#FFECD8]" />
            </div>

            <p className="text-[11px] font-bold uppercase tracking-[0.34em] text-orange-200">
              SEATSIP
            </p>

            <h1 className="mt-2 text-[27px] font-extrabold leading-tight tracking-tight">
              A better way to dine.
            </h1>

            <p className="mt-2 max-w-[280px] text-xs leading-5 text-blue-100/80">
              Explore the menu, place your order and enjoy your cafe experience.
            </p>

          </div>
        </header>

        <div className="px-5 pb-7 pt-6 sm:px-6">

          {/* WELCOME */}

          <section className="text-center">

            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFECD8] text-[#03114C]">
              <UserRound size={24} />
            </div>

            <h2 className="mt-3 text-xl font-extrabold tracking-tight text-[#03114C]">
              Welcome to SeatSip
            </h2>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              Continue as a guest or sign in to enjoy loyalty rewards.
            </p>

          </section>

          {/* CAFE AND TABLE INFORMATION */}

          <section className="mt-5 rounded-2xl border border-[#E5EAF4] bg-[#F7F9FD] p-4">

            <div className="flex items-start gap-3">

              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#03114C] text-white shadow-sm">
                <Coffee size={21} />
              </div>

              <div className="min-w-0 flex-1">

                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                  You are ordering from
                </p>

                <p className="mt-1 text-sm font-extrabold text-[#03114C]">
                  {cafeName || "Your selected cafe"}
                </p>

                {cafeAddress && (
                  <p className="mt-1 flex items-start gap-1 text-[11px] leading-4 text-slate-500">
                    <MapPin size={12} className="mt-0.5 shrink-0" />
                    {cafeAddress}
                  </p>
                )}

              </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-[#E5EAF4] pt-3">

              <span className="text-xs font-semibold text-[#03114C]">
                Table {tableNumber || "—"}
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Dine-in
              </span>

            </div>
          </section>

          {/* GUEST ORDERING */}

          <section className="mt-5">

            <button
              type="button"
              onClick={handleGuest}
              disabled={guestLoading || loading}
              className="group flex w-full items-center justify-between rounded-2xl bg-gradient-to-r from-[#FB7500] to-[#F28A20] p-4 text-left text-white shadow-[0_10px_24px_rgba(251,117,0,0.22)] transition hover:shadow-[0_14px_28px_rgba(251,117,0,0.28)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >

              <span className="flex min-w-0 items-center gap-3">

                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/20">

                  {guestLoading ? (
                    <LoaderCircle size={23} className="animate-spin" />
                  ) : (
                    <Utensils size={22} />
                  )}

                </span>

                <span className="min-w-0">

                  <span className="block text-base font-extrabold">
                    {guestLoading
                      ? "Starting your session..."
                      : "Continue as Guest"}
                  </span>

                  <span className="mt-1 block text-[11px] text-orange-50">
                    Order now · No account needed
                  </span>

                </span>

              </span>

              {!guestLoading && (
                <ChevronRight
                  size={21}
                  className="shrink-0 transition-transform group-hover:translate-x-1"
                />
              )}

            </button>

            <p className="mt-2 text-center text-[10px] text-slate-500">
              Quick access to the menu. You can register anytime.
            </p>

          </section>

          {/* DIVIDER */}

          <div className="my-5 flex items-center gap-3">

            <div className="h-px flex-1 bg-slate-200" />

            <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">
              Or login / register
            </span>

            <div className="h-px flex-1 bg-slate-200" />

          </div>

          {/* MOBILE NUMBER */}

          <section>

            <label
              htmlFor="customer-phone"
              className="mb-2 block text-xs font-bold text-[#03114C]"
            >
              Mobile number
            </label>

            <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-white transition focus-within:border-[#03114C] focus-within:ring-4 focus-within:ring-[#03114C]/5">

              <span className="flex items-center border-r border-slate-200 bg-slate-50 px-3 text-sm font-bold text-[#03114C]">
                +91
              </span>

              <Phone
                size={16}
                className="ml-3 self-center shrink-0 text-slate-400"
              />

              <input
                id="customer-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                value={phone}
                disabled={otpSent || loading}
                onChange={handlePhoneChange}
                placeholder="10-digit mobile number"
                maxLength={10}
                className="min-w-0 w-full bg-transparent px-3 py-3.5 text-sm text-slate-800 outline-none placeholder:text-slate-400 disabled:bg-slate-50"
              />

            </div>

            {!otpSent && (
              <button
                type="button"
                onClick={handleSendOTP}
                disabled={loading || guestLoading}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#03114C] py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#10266D] disabled:cursor-not-allowed disabled:opacity-60"
              >

                {loading ? (
                  <>
                    <LoaderCircle size={17} className="animate-spin" />
                    Sending OTP...
                  </>
                ) : (
                  <>
                    <ShieldCheck size={17} />
                    Get OTP
                  </>
                )}

              </button>
            )}

          </section>

          {/* OTP VERIFICATION */}

          {otpSent && !otpVerified && (
            <section className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">

              <div className="mb-4 flex items-center gap-3">

                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFECD8] text-[#FB7500]">
                  <ShieldCheck size={19} />
                </span>

                <div>

                  <p className="text-sm font-bold text-[#03114C]">
                    Verify your mobile
                  </p>

                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Enter the 6-digit code sent to +91 {phone}
                  </p>

                </div>
              </div>

              <label
                htmlFor="customer-otp"
                className="mb-2 block text-xs font-bold text-[#03114C]"
              >
                One-time password
              </label>

              <input
                id="customer-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={otp}
                onChange={handleOtpChange}
                placeholder="• • • • • •"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-center text-lg font-extrabold tracking-[0.65em] text-[#03114C] outline-none focus:border-[#03114C] focus:ring-4 focus:ring-[#03114C]/5"
              />

              <button
                type="button"
                onClick={handleVerifyOTP}
                disabled={loading || guestLoading}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#FB7500] py-3.5 text-sm font-bold text-white transition hover:bg-orange-600 disabled:opacity-60"
              >

                {loading ? (
                  <>
                    <LoaderCircle size={17} className="animate-spin" />
                    Verifying...
                  </>
                ) : (
                  "Verify OTP"
                )}

              </button>

              <button
                type="button"
                onClick={handleChangePhone}
                disabled={loading}
                className="mt-3 w-full text-xs font-bold text-[#03114C] transition hover:text-[#FB7500] disabled:opacity-50"
              >
                Change mobile number
              </button>

            </section>
          )}

          {/* VERIFIED CUSTOMER */}

          {otpVerified && !isRegistered && (
            <section className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">

              <div className="mb-4 flex items-center gap-2">

                <CheckCircle size={19} className="text-emerald-600" />

                <p className="text-xs font-bold text-emerald-800">
                  Mobile number verified successfully
                </p>

              </div>

              <label
                htmlFor="customer-name"
                className="mb-2 block text-xs font-bold text-[#03114C]"
              >
                Your name
              </label>

              <input
                id="customer-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={handleNameChange}
                placeholder="Enter your full name"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-800 outline-none focus:border-[#03114C] focus:ring-4 focus:ring-[#03114C]/5"
              />

              <button
                type="button"
                onClick={handleRegister}
                disabled={loading || guestLoading}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#03114C] py-3.5 text-sm font-bold text-white transition hover:bg-[#10266D] disabled:opacity-60"
              >

                {loading ? (
                  <>
                    <LoaderCircle size={17} className="animate-spin" />
                    Please wait...
                  </>
                ) : (
                  "Create Account"
                )}

              </button>

              <div className="my-3 flex items-center gap-3">

                <div className="h-px flex-1 bg-emerald-100" />

                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                  Already registered?
                </span>

                <div className="h-px flex-1 bg-emerald-100" />

              </div>

              <button
                type="button"
                onClick={handleContinue}
                disabled={loading || guestLoading}
                className="w-full rounded-xl border border-[#FB7500]/30 bg-white py-3 text-xs font-bold text-[#C65B00] transition hover:bg-[#FFF7F0] disabled:opacity-60"
              >
                Login to my account
              </button>

            </section>
          )}

          {/* REGISTRATION SUCCESS */}

          {isRegistered && (
            <section className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center">

              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm">
                <CheckCircle size={27} />
              </div>

              <h3 className="mt-3 text-base font-extrabold text-emerald-900">
                Registration successful!
              </h3>

              <p className="mt-2 text-xs leading-5 text-emerald-800">
                Your account is awaiting admin approval. You can continue
                ordering as a guest while you wait.
              </p>

              <button
                type="button"
                onClick={handleGuest}
                disabled={guestLoading || loading}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#FB7500] py-3.5 text-sm font-bold text-white transition hover:bg-orange-600 disabled:opacity-60"
              >

                {guestLoading ? (
                  <>
                    <LoaderCircle size={16} className="animate-spin" />
                    Starting your session...
                  </>
                ) : (
                  <>
                    Continue as Guest
                    <ChevronRight size={16} />
                  </>
                )}

              </button>

            </section>
          )}

          {/* ERROR MESSAGE */}

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-700"
            >
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {/* SUCCESS MESSAGE */}

          {message && !isRegistered && (
            <div
              role="status"
              className="mt-3 rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2.5 text-center text-xs leading-5 text-emerald-700"
            >
              {message}
            </div>
          )}

          {/* LOYALTY REWARDS */}

          <section className="mt-6 overflow-hidden rounded-2xl border border-orange-100 bg-gradient-to-br from-[#FFF3E8] to-[#FFECD8] p-4">

            <div className="flex items-start gap-3">

              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#FB7500] shadow-sm">
                <Gift size={22} />
              </div>

              <div className="min-w-0">

                <div className="flex items-center gap-1.5">

                  <p className="text-sm font-extrabold text-[#03114C]">
                    SeatSip Rewards
                  </p>

                  <Sparkles size={15} className="text-[#FB7500]" />

                </div>

                <p className="mt-1 text-[11px] leading-5 text-slate-600">
                  Register to earn loyalty points and access your SeatSip
                  wallet across participating cafes.
                </p>

              </div>
            </div>
          </section>

          {/* TRUST FOOTER */}

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-[10px] font-medium text-slate-400">

            <span className="inline-flex items-center gap-1.5">
              <LockKeyhole size={13} />
              Secure verification
            </span>

            <span className="h-1 w-1 rounded-full bg-slate-300" />

            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={13} />
              Safe ordering
            </span>

          </div>

          <p className="mt-4 text-center text-[9px] font-semibold tracking-[0.18em] text-slate-400">
            SEATSIP · YOUR TABLE, YOUR EXPERIENCE
          </p>

        </div>
      </main>
    </div>
  );
}