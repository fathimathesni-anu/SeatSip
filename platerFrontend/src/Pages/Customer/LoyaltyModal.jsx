
import React, { useEffect, useState } from "react";
import {
  X,
  CheckCircle2,
  Sparkles,
  Award,
  ArrowRight,
  ShieldCheck,
  LoaderCircle,
  Gift,
  Star,
  Clock,
  UserRound,
  Phone,
} from "lucide-react";
import api from "../../services/api";

const CUSTOMER_TOKEN_KEY = "platerCustomerToken";
const CUSTOMER_DATA_KEY = "platerCustomer";

const getStoredToken = () =>
  sessionStorage.getItem(CUSTOMER_TOKEN_KEY) ||
  localStorage.getItem(CUSTOMER_TOKEN_KEY) ||
  "";

const getStoredCustomer = () => {
  try {
    return (
      JSON.parse(localStorage.getItem(CUSTOMER_DATA_KEY) || "null") ||
      JSON.parse(sessionStorage.getItem(CUSTOMER_DATA_KEY) || "null")
    );
  } catch {
    return null;
  }
};

const toTenDigits = (rawPhone) =>
  String(rawPhone || "").replace(/\D/g, "").slice(-10);

export default function LoyaltyModal({
  isOpen = false,
  onClose = () => {},
  onContinueAsGuest = () => {},
  onSelectCustomer = () => {},
  initialCustomer = null,
  initialPhone = "",
  cafeId = "",
  cafeName = "The Coffee Corner",
  tableNumber = "04",
  estimatedPoints = 0,
}) {
  const [phoneInput, setPhoneInput] = useState("");
  const [otp, setOtp] = useState("");
  const [customerName, setCustomerName] = useState("");

  const [otpSent, setOtpSent] = useState(false);
  const [needsRegistration, setNeedsRegistration] = useState(false);
  const [registrationPending, setRegistrationPending] = useState(false);

  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [customerProfile, setCustomerProfile] = useState(null);
  const [wallet, setWallet] = useState(null);

  const cleanDigits = phoneInput.replace(/\D/g, "").slice(0, 10);

  // ========================================
  // MODAL SCROLL AND ESCAPE HANDLING
  // ========================================

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (event) => {
      if (event.key === "Escape" && !loading) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose, loading]);

  // ========================================
  // OTP RESEND COUNTDOWN
  // ========================================

  useEffect(() => {
    if (resendCooldown <= 0) return;

    const timer = setTimeout(() => {
      setResendCooldown((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => clearTimeout(timer);
  }, [resendCooldown]);

  // ========================================
  // RESET AND LOAD SAVED CUSTOMER
  // ========================================

  useEffect(() => {
    if (!isOpen) {
      setError("");
      setSuccessMessage("");
      setOtp("");
      setOtpSent(false);
      setNeedsRegistration(false);
      setRegistrationPending(false);
      setLoading(false);
      setResendCooldown(0);
      return;
    }

    const storedCustomer = initialCustomer || getStoredCustomer();
    const token = storedCustomer?.token || getStoredToken();

    const resolvedDigits = toTenDigits(
      initialPhone || storedCustomer?.phone || ""
    );

    if (resolvedDigits) {
      setPhoneInput(resolvedDigits);
    }

    if (!token) return;

    let isMounted = true;

    const loadSavedWallet = async () => {
      try {
        setLoading(true);

        const walletResponse = await api.get("/loyalty/wallet", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (
          !isMounted ||
          !walletResponse.data?.success ||
          !walletResponse.data?.data
        ) {
          return;
        }

        const walletData = walletResponse.data.data;

        const profile = {
          id: storedCustomer?.id || walletData.customerId,
          name: storedCustomer?.name || "Registered Member",
          phone: storedCustomer?.phone || `+91${resolvedDigits}`,
          approvalStatus: storedCustomer?.approvalStatus || "Approved",
          accountStatus: storedCustomer?.accountStatus || "Active",
          points: Number(walletData.availablePoints || 0),
          totalEarned: Number(walletData.totalEarned || 0),
          totalRedeemed: Number(walletData.totalRedeemed || 0),
          walletId: walletData.walletId,
          tier: "Member",
          ruleText: "Your PLATER loyalty wallet",
          token,
        };

        if (isMounted) {
          setCustomerProfile(profile);
          setWallet(walletData);
          onSelectCustomer(profile);
        }
      } catch {
        // Expired token: customer can verify their phone again.
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadSavedWallet();

    return () => {
      isMounted = false;
    };
  }, [isOpen, initialCustomer, initialPhone]);

  if (!isOpen) return null;

  // ========================================
  // LOGIN AND LOAD WALLET
  // ========================================

  const completeLoginAndLoadWallet = async () => {
    const formattedPhone = `+91${cleanDigits}`;

    const loginResponse = await api.post("/customers/login", {
      phone: formattedPhone,
    });

    const token = loginResponse.data?.token;
    const customer = loginResponse.data?.customer;

    if (!loginResponse.data?.success || !token || !customer) {
      throw new Error("Customer login failed. Please try again.");
    }

    sessionStorage.setItem(CUSTOMER_TOKEN_KEY, token);
    localStorage.setItem(CUSTOMER_TOKEN_KEY, token);

    const walletResponse = await api.get("/loyalty/wallet", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!walletResponse.data?.success || !walletResponse.data?.data) {
      throw new Error("Unable to retrieve your loyalty wallet.");
    }

    const walletData = walletResponse.data.data;

    const profile = {
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      approvalStatus: customer.approvalStatus,
      accountStatus: customer.accountStatus,
      points: Number(walletData.availablePoints || 0),
      totalEarned: Number(walletData.totalEarned || 0),
      totalRedeemed: Number(walletData.totalRedeemed || 0),
      walletId: walletData.walletId,
      tier: "Member",
      ruleText: "Your PLATER loyalty wallet",
      token,
    };

    sessionStorage.setItem(CUSTOMER_DATA_KEY, JSON.stringify(profile));
    localStorage.setItem(CUSTOMER_DATA_KEY, JSON.stringify(profile));

    setNeedsRegistration(false);
    setRegistrationPending(false);
    setCustomerProfile(profile);
    setWallet(walletData);
    setSuccessMessage("Your loyalty wallet is connected successfully.");

    onSelectCustomer(profile);
  };

  // ========================================
  // GENERATE OTP
  // ========================================

  const handleGenerateOTP = async (event) => {
    event?.preventDefault();

    setError("");
    setSuccessMessage("");

    if (!/^[6-9]\d{9}$/.test(cleanDigits)) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    if (resendCooldown > 0) return;

    try {
      setLoading(true);

      const response = await api.post("/customers/generate-otp", {
        phone: `+91${cleanDigits}`,
      });

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Unable to generate OTP."
        );
      }

      setOtpSent(true);
      setNeedsRegistration(false);
      setRegistrationPending(false);
      setOtp("");
      setResendCooldown(30);

      setSuccessMessage(
        "OTP sent successfully. Please check your mobile."
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to generate OTP. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // VERIFY OTP
  // ========================================

  const handleVerifyOTP = async (event) => {
    event.preventDefault();

    setError("");
    setSuccessMessage("");

    if (!/^\d{6}$/.test(otp.trim())) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }

    try {
      setLoading(true);

      const verifyResponse = await api.post("/customers/verify-otp", {
        phone: `+91${cleanDigits}`,
        otp: otp.trim(),
      });

      if (!verifyResponse.data?.success) {
        throw new Error(
          verifyResponse.data?.message || "OTP verification failed."
        );
      }

      try {
        await completeLoginAndLoadWallet();
      } catch (loginErr) {
        if (loginErr.response?.status === 404) {
          setNeedsRegistration(true);
          setSuccessMessage(
            "Mobile number verified! Enter your name to join PLATER Rewards."
          );
          return;
        }

        if (loginErr.response?.status === 403) {
          setError(
            loginErr.response?.data?.message ||
              "Your account is awaiting approval. You can continue ordering as a guest."
          );
          return;
        }

        throw loginErr;
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to verify your account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // REGISTER NEW CUSTOMER
  // ========================================

  const handleRegisterAndLogin = async (event) => {
    event.preventDefault();

    setError("");
    setSuccessMessage("");

    if (!customerName.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (customerName.trim().length < 2) {
      setError("Please enter a valid name.");
      return;
    }

    try {
      setLoading(true);

      const registerResponse = await api.post("/customers/register", {
        name: customerName.trim(),
        phone: `+91${cleanDigits}`,
      });

      if (!registerResponse.data?.success) {
        throw new Error(
          registerResponse.data?.message || "Registration failed."
        );
      }

      // New registrations require admin approval.
      // Do not attempt to connect a wallet before approval.
      setNeedsRegistration(false);
      setRegistrationPending(true);

      setSuccessMessage(
        "Your registration was successful. Your rewards account will be available after admin approval."
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to complete registration. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // CHANGE PHONE NUMBER
  // ========================================

  const handleChangeNumber = () => {
    setCustomerProfile(null);
    setWallet(null);
    setOtpSent(false);
    setNeedsRegistration(false);
    setRegistrationPending(false);

    setOtp("");
    setCustomerName("");
    setPhoneInput("");

    setError("");
    setSuccessMessage("");
    setResendCooldown(0);
  };

  // ========================================
  // CONTINUE AS GUEST
  // ========================================

  const handleGuestCheckout = () => {
    if (loading) return;

    setError("");
    onClose();
    onContinueAsGuest();
  };

  // ========================================
  // UI
  // ========================================

  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center">
      {/* Backdrop */}
      <button
        type="button"
        onClick={() => !loading && onClose()}
        aria-label="Close rewards modal"
        className="fixed inset-0 z-10 h-full w-full cursor-default bg-black/60 backdrop-blur-[2px]"
      />

      {/* Bottom Sheet */}
      <section
        role="dialog"
        aria-modal="true"
        aria-label="PLATER Rewards"
        className="relative z-20 max-h-[92dvh] w-full max-w-[430px] overflow-y-auto rounded-t-[24px] bg-white px-5 pb-6 pt-4 shadow-2xl animate-[rewardsSheetUp_0.22s_ease-out]"
      >
        {/* Drag Indicator */}
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-200" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-100 text-[#FB7500]">
                <Award size={17} />
              </div>

              <h2 className="text-[15px] font-extrabold tracking-tight text-[#071A42]">
                {customerProfile
                  ? `${customerProfile.name}'s Rewards`
                  : "PLATER Rewards"}
              </h2>
            </div>

            <p className="mt-1 text-[11px] text-slate-400">
              {cafeName} · Table {tableNumber}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-orange-200 text-[#FB7500] transition hover:bg-orange-50 disabled:opacity-50"
          >
            <X size={15} />
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5"
          >
            <p className="text-[11px] font-semibold text-rose-700">
              {error}
            </p>
          </div>
        )}

        {/* Success Message */}
        {successMessage && !customerProfile && (
          <div
            role="status"
            className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5"
          >
            <p className="text-[11px] font-semibold text-emerald-700">
              {successMessage}
            </p>
          </div>
        )}

        {/* REWARDS BENEFITS */}
        {!customerProfile && !registrationPending && (
          <div className="mt-4 rounded-2xl border border-orange-100 bg-gradient-to-br from-[#FFF7ED] to-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[13px] font-extrabold text-[#071A42]">
                  Every visit brings rewards!
                </p>

                <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                  Join once and collect loyalty points on eligible purchases
                  at participating PLATER cafes.
                </p>
              </div>

              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FB7500] text-white shadow-sm">
                <Gift size={21} />
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="flex items-center gap-1.5 rounded-lg bg-white px-2 py-2">
                <Star size={13} className="text-[#FB7500]" />
                <span className="text-[10px] font-semibold text-[#071A42]">
                  Earn loyalty points
                </span>
              </div>

              <div className="flex items-center gap-1.5 rounded-lg bg-white px-2 py-2">
                <ShieldCheck size={13} className="text-emerald-600" />
                <span className="text-[10px] font-semibold text-[#071A42]">
                  One shared wallet
                </span>
              </div>
            </div>
          </div>
        )}

        {/* PHONE FORM */}
        {!customerProfile &&
          !otpSent &&
          !needsRegistration &&
          !registrationPending && (
            <form onSubmit={handleGenerateOTP} className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="loyalty-mobile-input"
                  className="mb-1.5 block text-[11px] font-bold text-[#071A42]"
                >
                  <Phone size={12} className="mr-1 inline" />
                  Enter your mobile number
                </label>

                <div className="flex items-center overflow-hidden rounded-xl border border-slate-200 bg-white transition focus-within:border-[#FB7500] focus-within:ring-2 focus-within:ring-orange-100">
                  <span className="border-r border-slate-200 bg-slate-50 px-3 py-3 text-xs font-bold text-slate-500">
                    +91
                  </span>

                  <input
                    id="loyalty-mobile-input"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    maxLength={10}
                    value={cleanDigits}
                    onChange={(event) =>
                      setPhoneInput(
                        event.target.value.replace(/\D/g, "").slice(0, 10)
                      )
                    }
                    placeholder="Enter 10-digit number"
                    disabled={loading}
                    className="w-full bg-transparent px-3 py-3 text-xs font-medium text-slate-800 outline-none placeholder:text-slate-400"
                  />
                </div>

                <p className="mt-1.5 text-[10px] text-slate-400">
                  We will send a one-time verification code.
                </p>
              </div>

              <button
                type="submit"
                disabled={loading || cleanDigits.length !== 10}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#FB7500] text-xs font-extrabold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <LoaderCircle size={15} className="animate-spin" />
                    Sending OTP...
                  </>
                ) : (
                  <>
                    Join & Get OTP
                    <ArrowRight size={15} />
                  </>
                )}
              </button>

              <p className="text-center text-[10px] text-slate-400">
                Already a member? Verify your number to view your wallet.
              </p>

              <div className="border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={handleGuestCheckout}
                  disabled={loading}
                  className="flex h-10 w-full items-center justify-center rounded-full border border-slate-200 text-xs font-bold text-[#071A42] transition hover:border-[#FB7500] hover:bg-orange-50 disabled:opacity-50"
                >
                  Continue as Guest
                </button>

                <p className="mt-1.5 text-center text-[10px] text-slate-400">
                  No registration required to place an order.
                </p>
              </div>
            </form>
          )}

        {/* OTP FORM */}
        {!customerProfile &&
          otpSent &&
          !needsRegistration &&
          !registrationPending && (
            <form onSubmit={handleVerifyOTP} className="mt-4 space-y-3">
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={17} className="text-[#FB7500]" />
                  <p className="text-[11px] font-bold text-[#071A42]">
                    Verify your mobile number
                  </p>
                </div>

                <p className="mt-1 text-[11px] text-slate-500">
                  Enter the 6-digit OTP sent to +91 {cleanDigits}.
                </p>
              </div>

              <div>
                <label
                  htmlFor="loyalty-otp-input"
                  className="mb-1.5 block text-[11px] font-bold text-[#071A42]"
                >
                  Verification code
                </label>

                <input
                  id="loyalty-otp-input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={otp}
                  onChange={(event) =>
                    setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="000000"
                  disabled={loading}
                  className="w-full rounded-xl border border-slate-200 px-3 py-3 text-center text-xl font-extrabold tracking-[10px] text-[#071A42] outline-none transition focus:border-[#FB7500] focus:ring-2 focus:ring-orange-100"
                />
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#FB7500] text-xs font-extrabold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <LoaderCircle size={15} className="animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    Verify & View Rewards
                    <ArrowRight size={15} />
                  </>
                )}
              </button>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={handleChangeNumber}
                  disabled={loading}
                  className="text-[11px] font-semibold text-slate-500 hover:text-[#071A42]"
                >
                  Change number
                </button>

                <button
                  type="button"
                  onClick={() => handleGenerateOTP()}
                  disabled={loading || resendCooldown > 0}
                  className="text-[11px] font-bold text-[#FB7500] disabled:text-slate-400"
                >
                  {resendCooldown > 0
                    ? `Resend in ${resendCooldown}s`
                    : "Resend OTP"}
                </button>
              </div>

              <button
                type="button"
                onClick={handleGuestCheckout}
                disabled={loading}
                className="w-full border-t border-slate-100 pt-3 text-center text-[11px] font-semibold text-slate-500 hover:text-[#071A42]"
              >
                Skip verification · Continue as Guest
              </button>
            </form>
          )}

        {/* NEW CUSTOMER REGISTRATION */}
        {!customerProfile &&
          needsRegistration &&
          !registrationPending && (
            <form
              onSubmit={handleRegisterAndLogin}
              className="mt-4 space-y-3"
            >
              <div className="rounded-xl bg-emerald-50 p-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-600" />

                  <p className="text-[11px] font-bold text-emerald-700">
                    Mobile number verified
                  </p>
                </div>

                <p className="mt-1 text-[10px] text-emerald-700">
                  Just enter your name to register for PLATER Rewards.
                </p>
              </div>

              <div>
                <label
                  htmlFor="loyalty-name-input"
                  className="mb-1.5 block text-[11px] font-bold text-[#071A42]"
                >
                  <UserRound size={12} className="mr-1 inline" />
                  Your full name
                </label>

                <input
                  id="loyalty-name-input"
                  type="text"
                  autoComplete="name"
                  value={customerName}
                  onChange={(event) => setCustomerName(event.target.value)}
                  placeholder="Enter your name"
                  disabled={loading}
                  className="w-full rounded-xl border border-slate-200 px-3 py-3 text-xs font-medium text-slate-800 outline-none transition focus:border-[#FB7500] focus:ring-2 focus:ring-orange-100"
                />
              </div>

              <button
                type="submit"
                disabled={loading || customerName.trim().length < 2}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#FB7500] text-xs font-extrabold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <LoaderCircle size={15} className="animate-spin" />
                    Creating Account...
                  </>
                ) : (
                  <>
                    Create Rewards Account
                    <ArrowRight size={15} />
                  </>
                )}
              </button>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={handleChangeNumber}
                  disabled={loading}
                  className="text-[11px] font-semibold text-slate-500 hover:text-[#071A42]"
                >
                  Change number
                </button>

                <button
                  type="button"
                  onClick={handleGuestCheckout}
                  disabled={loading}
                  className="text-[11px] font-semibold text-slate-500 hover:text-[#071A42]"
                >
                  Continue as Guest
                </button>
              </div>
            </form>
          )}

        {/* REGISTRATION PENDING */}
        {registrationPending && !customerProfile && (
          <div className="mt-4 space-y-3">
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                <Clock size={23} />
              </div>

              <h3 className="mt-3 text-sm font-extrabold text-[#071A42]">
                Registration submitted!
              </h3>

              <p className="mt-2 text-[11px] leading-relaxed text-slate-600">
                Your PLATER Rewards account is awaiting admin approval.
                You can continue ordering as a guest while your account
                is being reviewed.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGuestCheckout}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#FB7500] text-xs font-extrabold text-white shadow-sm transition hover:bg-orange-600"
            >
              Continue Ordering
              <ArrowRight size={15} />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2 text-[11px] font-semibold text-slate-500 hover:text-[#071A42]"
            >
              Close
            </button>
          </div>
        )}

        {/* CUSTOMER WALLET */}
        {customerProfile && wallet && (
          <div className="mt-4 space-y-3">
            <div className="rounded-2xl border border-amber-200/80 bg-[#FFF7ED] p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                    Available Loyalty Points
                  </p>

                  <p className="mt-1 text-2xl font-extrabold text-[#071A42]">
                    {Number(wallet.availablePoints || 0)} pts
                  </p>
                </div>

                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FB7500] text-white">
                  <Award size={21} />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-amber-200/70 pt-3">
                <div>
                  <p className="text-[10px] text-slate-500">Total earned</p>
                  <p className="text-sm font-extrabold text-[#071A42]">
                    {Number(wallet.totalEarned || 0)} pts
                  </p>
                </div>

                <div>
                  <p className="text-[10px] text-slate-500">Total redeemed</p>
                  <p className="text-sm font-extrabold text-[#071A42]">
                    {Number(wallet.totalRedeemed || 0)} pts
                  </p>
                </div>
              </div>

              {estimatedPoints > 0 && (
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-amber-200/70 pt-3">
                  <span className="flex items-center gap-1 text-[10px] text-slate-600">
                    <Sparkles size={13} className="text-[#FB7500]" />
                    Estimated points from this order
                  </span>

                  <span className="text-sm font-extrabold text-[#FB7500]">
                    +{estimatedPoints} pts
                  </span>
                </div>
              )}

              <p className="mt-2 text-[9px] leading-relaxed text-slate-400">
                Estimated points are subject to order eligibility and
                payment verification.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-3">
              <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />

              <p className="text-[11px] font-semibold text-emerald-700">
                Your loyalty wallet is connected successfully.
              </p>
            </div>

            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span>
                {cafeName} · Table {tableNumber}
              </span>

              <button
                type="button"
                onClick={handleChangeNumber}
                className="font-semibold text-[#071A42] hover:underline"
              >
                Switch number
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#FB7500] text-xs font-extrabold text-white shadow-sm transition hover:bg-orange-600"
            >
              Done
              <ArrowRight size={15} />
            </button>
          </div>
        )}

        {/* FOOTER TRUST MESSAGE */}
        {!customerProfile && !registrationPending && (
          <p className="mt-3 text-center text-[9px] text-slate-400">
            Your mobile number is used for account verification.
            Guest ordering is always available.
          </p>
        )}
      </section>

      <style>{`
        @keyframes rewardsSheetUp {
          from {
            opacity: 0;
            transform: translateY(100%);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}
