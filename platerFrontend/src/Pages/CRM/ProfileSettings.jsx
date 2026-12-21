import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Menu,
  Bell,
  User,
  Store,
  Lock,
  BellRing,
  ChevronRight,
  LogOut,
  X,
  RefreshCw,
  Camera,
  Upload,
  Trash2,
  ShieldCheck,
  Mail,
  Phone,
  MapPin,
  CalendarDays,
  CheckCircle2,
  AlertCircle,
  Settings,
} from "lucide-react";

import CRMSidebar from "../../Components/CRM/CRMSidebar";
import api from "../../services/api";

const SETTINGS_OPTIONS = [
  {
    id: "account",
    label: "Account Information",
    description: "Manage your personal details and contact information.",
    icon: User,
  },
  {
    id: "cafe",
    label: "Assigned Cafe Details",
    description: "View your assigned cafe and its information.",
    icon: Store,
  },
  {
    id: "password",
    label: "Change Password",
    description: "Keep your account secure with a new password.",
    icon: Lock,
  },
  {
    id: "notifications",
    label: "Notification Settings",
    description: "Control which updates and alerts you receive.",
    icon: BellRing,
  },
];

const NOTIFICATION_OPTIONS = [
  {
    key: "newOrders",
    label: "New Order Alerts",
    description: "Get notified when customers place new orders.",
  },
  {
    key: "lowStock",
    label: "Menu Availability Alerts",
    description: "Receive alerts about unavailable menu items.",
  },
  {
    key: "dailySummary",
    label: "Daily Sales Summary",
    description: "Receive a daily summary of cafe sales.",
  },
];

const INITIAL_ACCOUNT = {
  roleTitle: "",
  fullName: "",
  email: "",
  phone: "",
  profilePicture: "",
};

const INITIAL_PASSWORDS = {
  current: "",
  next: "",
  confirm: "",
};

const INITIAL_NOTIFICATIONS = {
  newOrders: true,
  lowStock: true,
  dailySummary: false,
};

export default function ProfileSettings() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeModal, setActiveModal] = useState(null);

  const [account, setAccount] = useState(INITIAL_ACCOUNT);
  const [assignedCafes, setAssignedCafes] = useState([]);

  const [passwords, setPasswords] = useState(INITIAL_PASSWORDS);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pictureLoading, setPictureLoading] = useState(false);

  const [preview, setPreview] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);

  const [feedback, setFeedback] = useState("");
  const [feedbackType, setFeedbackType] = useState("success");

  const token = sessionStorage.getItem("platerCRMToken");

  const primaryCafe = assignedCafes[0];

  // ========================================
  // FEEDBACK
  // ========================================

  const showFeedback = (message, type = "success") => {
    setFeedback(message);
    setFeedbackType(type);
  };

  // ========================================
  // CLEAN UP IMAGE PREVIEW
  // ========================================

  useEffect(() => {
    return () => {
      if (preview?.startsWith("blob:")) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  // ========================================
  // LOAD CRM PROFILE
  // ========================================

  useEffect(() => {
    const fetchProfile = async () => {
      if (!token) {
        navigate("/crm/login");
        return;
      }

      try {
        setLoading(true);

        const response = await api.get("/crm/profile", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const profile = response.data.data;

        setAccount({
          roleTitle: profile.account?.roleTitle || "",
          fullName: profile.account?.fullName || "",
          email: profile.account?.email || "",
          phone: profile.account?.phone || "",
          profilePicture: profile.account?.profilePicture || "",
        });

        setAssignedCafes(profile.assignedCafes || []);

        setNotifications({
          newOrders: profile.notifications?.newOrders ?? true,
          lowStock: profile.notifications?.lowStock ?? true,
          dailySummary: profile.notifications?.dailySummary ?? false,
        });
      } catch (error) {
        console.error("Load CRM Profile Error:", error);

        const status = error.response?.status;

        if (status === 401 || status === 403) {
          sessionStorage.removeItem("platerCRMToken");
          sessionStorage.removeItem("platerCRMUser");
          sessionStorage.removeItem("platerCRMAssignedCafes");

          navigate("/crm/login");
          return;
        }

        showFeedback(
          error.response?.data?.message ||
            "Unable to load profile information.",
          "error"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [navigate, token]);

  // ========================================
  // PROFILE PICTURE SELECTION
  // ========================================

  const handlePictureSelection = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      showFeedback("Please select a JPG, PNG or WebP image.", "error");

      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showFeedback("Image size must be less than 5 MB.", "error");

      e.target.value = "";
      return;
    }

    setSelectedFile(file);
    setPreview(URL.createObjectURL(file));
    setFeedback("");
  };

  // ========================================
  // UPLOAD PROFILE PICTURE
  // ========================================

  const handleUploadPicture = async () => {
    if (!selectedFile) {
      showFeedback("Please select an image first.", "error");
      return;
    }

    try {
      setPictureLoading(true);

      const formData = new FormData();
      formData.append("image", selectedFile);

      const response = await api.post("/crm/profile/picture", formData, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const imageUrl = response.data.data?.profilePicture || "";

      setAccount((previous) => ({
        ...previous,
        profilePicture: imageUrl,
      }));

      setPreview("");
      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      showFeedback(
        response.data.message || "Profile picture updated successfully."
      );
    } catch (error) {
      console.error("Upload Profile Picture Error:", error);

      showFeedback(
        error.response?.data?.message ||
          "Unable to upload profile picture.",
        "error"
      );
    } finally {
      setPictureLoading(false);
    }
  };

  // ========================================
  // REMOVE PROFILE PICTURE
  // ========================================

  const handleRemovePicture = async () => {
    if (!account.profilePicture) return;

    const confirmed = window.confirm(
      "Are you sure you want to remove your profile picture?"
    );

    if (!confirmed) return;

    try {
      setPictureLoading(true);

      const response = await api.delete("/crm/profile/picture", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setAccount((previous) => ({
        ...previous,
        profilePicture: response.data.data?.profilePicture || "",
      }));

      setPreview("");
      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      showFeedback(
        response.data.message || "Profile picture removed successfully."
      );
    } catch (error) {
      console.error("Remove Profile Picture Error:", error);

      showFeedback(
        error.response?.data?.message ||
          "Unable to remove profile picture.",
        "error"
      );
    } finally {
      setPictureLoading(false);
    }
  };

  // ========================================
  // CANCEL PICTURE SELECTION
  // ========================================

  const handleCancelPicture = () => {
    setPreview("");
    setSelectedFile(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // ========================================
  // UPDATE ACCOUNT INFORMATION
  // ========================================

  const handleSaveAccount = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);

      const response = await api.put(
        "/crm/profile",
        {
          fullName: account.fullName,
          email: account.email,
          phone: account.phone,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const updatedAccount = response.data.data;

      setAccount((previous) => ({
        ...previous,
        fullName: updatedAccount.fullName ?? previous.fullName,
        email: updatedAccount.email ?? previous.email,
        phone: updatedAccount.phone ?? previous.phone,
        roleTitle: updatedAccount.roleTitle || previous.roleTitle,
      }));

      setActiveModal(null);

      showFeedback(
        response.data.message || "Account information updated successfully."
      );
    } catch (error) {
      console.error("Update CRM Profile Error:", error);

      showFeedback(
        error.response?.data?.message ||
          "Failed to update account information.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // CHANGE PASSWORD
  // ========================================

  const handleSavePassword = async (e) => {
    e.preventDefault();

    if (passwords.next.length < 8) {
      showFeedback(
        "New password must contain at least 8 characters.",
        "error"
      );
      return;
    }

    if (passwords.next !== passwords.confirm) {
      showFeedback("New passwords do not match.", "error");
      return;
    }

    try {
      setSaving(true);

      const response = await api.put(
        "/crm/profile/password",
        {
          currentPassword: passwords.current,
          newPassword: passwords.next,
          confirmPassword: passwords.confirm,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setPasswords(INITIAL_PASSWORDS);
      setActiveModal(null);

      showFeedback(response.data.message || "Password updated successfully.");
    } catch (error) {
      console.error("Change CRM Password Error:", error);

      showFeedback(
        error.response?.data?.message || "Failed to change password.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // SAVE NOTIFICATION PREFERENCES
  // ========================================

  const handleSaveNotifications = async () => {
    try {
      setSaving(true);

      const response = await api.put(
        "/crm/profile/notifications",
        notifications,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const savedNotifications = response.data.data;

      setNotifications({
        newOrders: savedNotifications.newOrders,
        lowStock: savedNotifications.lowStock,
        dailySummary: savedNotifications.dailySummary,
      });

      setActiveModal(null);

      showFeedback(
        response.data.message || "Notification preferences saved."
      );
    } catch (error) {
      console.error("Save CRM Notifications Error:", error);

      showFeedback(
        error.response?.data?.message ||
          "Failed to save notification preferences.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // LOGOUT
  // ========================================

  const handleLogout = () => {
    sessionStorage.removeItem("platerCRMToken");
    sessionStorage.removeItem("platerCRMUser");
    sessionStorage.removeItem("platerCRMAssignedCafes");

    navigate("/crm/login");
  };

  // ========================================
  // NOTIFICATION CHECKBOX
  // ========================================

  const handleNotificationChange = (key, value) => {
    setNotifications((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  // ========================================
  // CLOSE MODAL
  // ========================================

  const closeModal = () => {
    if (saving) return;
    setActiveModal(null);
  };

  // ========================================
  // PROFILE AVATAR
  // ========================================

  const avatarSource = preview || account.profilePicture || "";

  const initials = account.fullName
    ? account.fullName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase()
    : "CRM";

  // ========================================
  // MAIN UI
  // ========================================

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F4F6FB] font-sans text-slate-900">
      <CRMSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="min-h-screen w-full lg:ml-64 lg:w-[calc(100%-16rem)]">
        {/* HEADER */}

        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-xl sm:px-7 lg:px-9">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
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

          <div className="flex items-center gap-3 sm:gap-5">
            <button
              type="button"
              aria-label="Notification settings"
              onClick={() => {
                setFeedback("");
                setActiveModal("notifications");
              }}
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
                    alt="Profile"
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

        {/* PAGE TITLE */}

        <section className="border-b border-slate-200/70 bg-white px-4 py-7 sm:px-7 lg:px-9">
          <div className="mx-auto max-w-6xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
              <Settings size={14} />
              <span>Workspace</span>
              <ChevronRight size={13} />
              <span className="text-[#F47721]">Profile & Settings</span>
            </div>

            <div className="mt-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-[#101C45] sm:text-[32px]">
                  Profile & Settings
                </h1>

                <p className="mt-1.5 text-sm text-slate-500">
                  Manage your account, assigned cafe and workspace preferences.
                </p>
              </div>

              <div className="flex items-center gap-2 self-start rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 sm:self-auto">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span className="text-xs font-bold text-emerald-700">
                  Account Active
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* MAIN CONTENT */}

        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-7 sm:py-8 lg:px-9">
          {/* FEEDBACK */}

          {feedback && (
            <div
              className={`mb-6 flex items-start justify-between gap-3 rounded-2xl border px-4 py-3.5 text-sm font-medium ${
                feedbackType === "error"
                  ? "border-red-200 bg-red-50 text-red-700"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
              }`}
            >
              <div className="flex items-start gap-2.5">
                {feedbackType === "error" ? (
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />
                ) : (
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
                )}

                <span className="break-words">{feedback}</span>
              </div>

              <button
                type="button"
                onClick={() => setFeedback("")}
                aria-label="Dismiss message"
                className="shrink-0"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {loading ? (
            <div className="flex min-h-[420px] items-center justify-center">
              <div className="text-center">
                <RefreshCw
                  size={30}
                  className="mx-auto animate-spin text-[#F47721]"
                />

                <p className="mt-4 text-sm font-semibold text-slate-500">
                  Loading your profile...
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* PROFILE HERO */}

              <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
                <div className="relative h-24 overflow-hidden bg-[#101C45] sm:h-28">
                  <div className="absolute -right-10 -top-28 h-64 w-64 rounded-full border-[35px] border-white/5" />
                  <div className="absolute -right-2 -top-20 h-48 w-48 rounded-full border-[22px] border-orange-400/10" />
                  <div className="absolute -bottom-16 left-1/3 h-36 w-36 rounded-full bg-white/[0.04]" />

                  <div className="absolute bottom-4 left-6 flex items-center gap-2 text-white/70 sm:left-9">
                    <ShieldCheck size={15} />
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em]">
                      Partner Account
                    </span>
                  </div>
                </div>

                <div className="px-5 pb-6 sm:px-9 sm:pb-8">
                  <div className="-mt-10 flex flex-col gap-4 sm:-mt-12 sm:flex-row sm:items-end sm:justify-between">
                    {/* AVATAR */}

                    <div className="flex min-w-0 items-end gap-4">
                      <div className="relative h-24 w-24 shrink-0 sm:h-28 sm:w-28">
                        <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-[24px] border-[4px] border-white bg-[#101C45] text-3xl font-black text-white shadow-lg">
                          {avatarSource ? (
                            <img
                              src={avatarSource}
                              alt={account.fullName || "CRM User"}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            initials
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={pictureLoading}
                          aria-label="Choose profile picture"
                          className="absolute -bottom-1.5 -right-1.5 flex h-9 w-9 items-center justify-center rounded-xl border-4 border-white bg-[#F47721] text-white shadow-md transition hover:bg-orange-600 disabled:opacity-50"
                        >
                          <Camera size={16} />
                        </button>
                      </div>

                      <div className="relative z-10 min-w-0 pt-12 sm:pt-14">
                        <h2 className="break-words text-xl font-extrabold leading-tight text-[#101C45] sm:text-2xl">
                          {account.fullName || "CRM User"}
                        </h2>

                        <p className="mt-0.5 text-sm font-semibold text-slate-500">
                          {account.roleTitle || "CRM Staff"}
                        </p>

                        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-400">
                          <Store size={13} />
                          <span className="truncate">
                            {primaryCafe?.cafeName || "No assigned cafe"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 sm:pb-1">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={pictureLoading}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#101C45] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#1D2D60] disabled:opacity-50"
                      >
                        <Upload size={15} />
                        Change Photo
                      </button>

                      {account.profilePicture && (
                        <button
                          type="button"
                          onClick={handleRemovePicture}
                          disabled={pictureLoading}
                          className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-xs font-bold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                        >
                          <Trash2 size={15} />
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  {/* HIDDEN FILE INPUT */}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePictureSelection}
                    className="hidden"
                  />

                  {/* SELECTED IMAGE PREVIEW */}

                  {selectedFile && (
                    <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-orange-200 bg-orange-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white">
                          {preview && (
                            <img
                              src={preview}
                              alt="New profile preview"
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>

                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-800">
                            New photo selected
                          </p>

                          <p className="max-w-[220px] truncate text-xs text-slate-500">
                            {selectedFile.name}
                          </p>

                          <p className="mt-0.5 text-[10px] text-slate-400">
                            {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={handleCancelPicture}
                          disabled={pictureLoading}
                          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                        >
                          Cancel
                        </button>

                        <button
                          type="button"
                          onClick={handleUploadPicture}
                          disabled={pictureLoading}
                          className="inline-flex items-center gap-2 rounded-xl bg-[#F47721] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {pictureLoading ? (
                            <RefreshCw size={14} className="animate-spin" />
                          ) : (
                            <Upload size={14} />
                          )}

                          {pictureLoading ? "Uploading..." : "Upload Photo"}
                        </button>
                      </div>
                    </div>
                  )}

                  <p className="mt-5 text-xs text-slate-400">
                    JPG, PNG or WebP. Maximum file size: 5 MB.
                  </p>
                </div>
              </section>

              {/* ACCOUNT OVERVIEW */}

              <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                      <Mail size={19} />
                    </div>

                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Email Address
                      </p>

                      <p className="mt-1 break-all text-sm font-bold text-slate-800">
                        {account.email || "Not available"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                      <Phone size={19} />
                    </div>

                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Phone Number
                      </p>

                      <p className="mt-1 text-sm font-bold text-slate-800">
                        {account.phone || "Not available"}
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* SETTINGS SECTION */}

              <section>
                <div className="mb-4">
                  <h3 className="text-lg font-extrabold text-[#101C45]">
                    Account Settings
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    Manage your account and workspace preferences.
                  </p>
                </div>

                <div className="divide-y divide-slate-100 overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm">
                  {SETTINGS_OPTIONS.map((option) => {
                    const Icon = option.icon;

                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => {
                          setFeedback("");
                          setActiveModal(option.id);
                        }}
                        className="group flex w-full items-center justify-between gap-4 px-5 py-5 text-left transition hover:bg-slate-50 sm:px-7"
                      >
                        <div className="flex min-w-0 items-center gap-4">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F1F4FA] text-[#101C45] transition group-hover:bg-orange-50 group-hover:text-[#F47721]">
                            <Icon size={20} />
                          </div>

                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-800">
                              {option.label}
                            </p>

                            <p className="mt-1 text-xs text-slate-400">
                              {option.description}
                            </p>
                          </div>
                        </div>

                        <ChevronRight
                          size={20}
                          className="shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-[#F47721]"
                        />
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* ASSIGNED CAFE SUMMARY */}

              <section className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-extrabold text-[#101C45]">
                      Assigned Cafe
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      Your current cafe assignment.
                    </p>
                  </div>

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#F47721]">
                    <Store size={20} />
                  </div>
                </div>

                {primaryCafe ? (
                  <div className="mt-5 flex flex-col gap-3 rounded-2xl bg-[#F7F8FC] p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <h4 className="break-words text-sm font-extrabold text-slate-800">
                        {primaryCafe.cafeName}
                      </h4>

                      <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-500">
                        <MapPin size={13} className="mt-0.5 shrink-0" />
                        <span>
                          {primaryCafe.address || "Address unavailable"}
                        </span>
                      </p>
                    </div>

                    <span className="w-fit rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-bold text-emerald-700">
                      {primaryCafe.status || "Active"}
                    </span>
                  </div>
                ) : (
                  <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                    No assigned cafe found.
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => setActiveModal("cafe")}
                  className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-[#F47721] transition hover:text-orange-700"
                >
                  View All Cafe Details
                  <ChevronRight size={15} />
                </button>
              </section>

              {/* LOGOUT */}

              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-between rounded-2xl border border-red-100 bg-white px-5 py-4 text-left transition hover:border-red-200 hover:bg-red-50/50 sm:px-7"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
                    <LogOut size={19} />
                  </div>

                  <div>
                    <p className="text-sm font-bold text-red-600">Sign Out</p>

                    <p className="mt-0.5 text-xs text-slate-400">
                      Sign out of your partner account.
                    </p>
                  </div>
                </div>

                <ChevronRight size={19} className="text-red-300" />
              </button>

              <p className="pb-4 text-center text-[10px] font-medium tracking-wide text-slate-400">
                SEATSIP PARTNER · ACCOUNT SETTINGS
              </p>
            </div>
          )}
        </main>
      </div>

      {/* ========================================
          SETTINGS MODALS
      ======================================== */}

      {activeModal && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-[#0B1535]/55 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              closeModal();
            }
          }}
        >
          <div className="my-auto max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[26px] border border-slate-200 bg-white p-5 shadow-2xl sm:p-7">
            {/* MODAL HEADER */}

            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#F47721]">
                  Account Management
                </p>

                <h3 className="mt-1 text-xl font-extrabold text-[#101C45]">
                  {
                    SETTINGS_OPTIONS.find((item) => item.id === activeModal)
                      ?.label
                  }
                </h3>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close modal"
                className="rounded-xl bg-slate-100 p-2 text-slate-500 transition hover:bg-slate-200 disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>

            {/* ACCOUNT INFORMATION */}

            {activeModal === "account" && (
              <form onSubmit={handleSaveAccount} className="mt-6 space-y-4">
                {[
                  {
                    label: "Full Name",
                    key: "fullName",
                    type: "text",
                    required: true,
                  },
                  {
                    label: "Email Address",
                    key: "email",
                    type: "email",
                    required: true,
                  },
                  {
                    label: "Phone Number",
                    key: "phone",
                    type: "tel",
                    required: false,
                  },
                ].map((field) => (
                  <div key={field.key}>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                      {field.label}
                    </label>

                    <input
                      type={field.type}
                      required={field.required}
                      value={account[field.key]}
                      onChange={(e) =>
                        setAccount((previous) => ({
                          ...previous,
                          [field.key]: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-[#F47721] focus:bg-white focus:ring-4 focus:ring-orange-100"
                    />
                  </div>
                ))}

                <div className="flex flex-col-reverse justify-end gap-2 pt-4 sm:flex-row">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={closeModal}
                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-[#101C45] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#1D2D60] disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            )}

            {/* ASSIGNED CAFE DETAILS */}

            {activeModal === "cafe" && (
              <div className="mt-6 space-y-4">
                {assignedCafes.length === 0 ? (
                  <div className="rounded-2xl bg-slate-50 p-5 text-center text-sm text-slate-500">
                    No active cafe assignments found.
                  </div>
                ) : (
                  assignedCafes.map((cafe) => (
                    <div
                      key={cafe.cafeId}
                      className="rounded-2xl border border-slate-200 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h4 className="break-words text-base font-extrabold text-[#101C45]">
                            {cafe.cafeName}
                          </h4>

                          <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-500">
                            <MapPin size={13} className="mt-0.5 shrink-0" />
                            {cafe.address || "Address unavailable"}
                          </p>
                        </div>

                        <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                          {cafe.status || "Active"}
                        </span>
                      </div>

                      <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 text-sm">
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-400">Contact</span>

                          <span className="text-right font-semibold text-slate-800">
                            {cafe.contactNumber || "Not available"}
                          </span>
                        </div>

                        <div className="flex justify-between gap-4">
                          <span className="text-slate-400">Assigned On</span>

                          <span className="flex items-center gap-1.5 text-right font-semibold text-slate-800">
                            <CalendarDays size={13} />

                            {cafe.assignedAt
                              ? new Date(cafe.assignedAt).toLocaleDateString(
                                  "en-IN"
                                )
                              : "Not available"}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                )}

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="rounded-xl bg-[#101C45] px-6 py-3 text-sm font-bold text-white hover:bg-[#1D2D60]"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}

            {/* CHANGE PASSWORD */}

            {activeModal === "password" && (
              <form onSubmit={handleSavePassword} className="mt-6 space-y-4">
                {[
                  {
                    key: "current",
                    label: "Current Password",
                    autoComplete: "current-password",
                  },
                  {
                    key: "next",
                    label: "New Password",
                    autoComplete: "new-password",
                  },
                  {
                    key: "confirm",
                    label: "Confirm New Password",
                    autoComplete: "new-password",
                  },
                ].map((field) => (
                  <div key={field.key}>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                      {field.label}
                    </label>

                    <input
                      type="password"
                      required
                      minLength={field.key === "current" ? undefined : 8}
                      autoComplete={field.autoComplete}
                      value={passwords[field.key]}
                      onChange={(e) =>
                        setPasswords((previous) => ({
                          ...previous,
                          [field.key]: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-[#F47721] focus:bg-white focus:ring-4 focus:ring-orange-100"
                    />
                  </div>
                ))}

                <p className="text-xs text-slate-400">
                  Your new password must contain at least 8 characters.
                </p>

                <div className="flex flex-col-reverse justify-end gap-2 pt-4 sm:flex-row">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      setPasswords(INITIAL_PASSWORDS);
                      setActiveModal(null);
                    }}
                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-[#101C45] px-6 py-3 text-sm font-bold text-white hover:bg-[#1D2D60] disabled:opacity-50"
                  >
                    {saving ? "Updating..." : "Update Password"}
                  </button>
                </div>
              </form>
            )}

            {/* NOTIFICATION SETTINGS */}

            {activeModal === "notifications" && (
              <div className="mt-6 space-y-3">
                {NOTIFICATION_OPTIONS.map((item) => (
                  <label
                    key={item.key}
                    className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-slate-200 p-4 transition hover:border-orange-200 hover:bg-orange-50/30"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-800">
                        {item.label}
                      </p>

                      <p className="mt-1 text-xs leading-relaxed text-slate-400">
                        {item.description}
                      </p>
                    </div>

                    <input
                      type="checkbox"
                      checked={notifications[item.key]}
                      onChange={(e) =>
                        handleNotificationChange(item.key, e.target.checked)
                      }
                      className="h-5 w-5 shrink-0 cursor-pointer accent-[#F47721]"
                    />
                  </label>
                ))}

                <div className="flex flex-col-reverse justify-end gap-2 pt-4 sm:flex-row">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={closeModal}
                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveNotifications}
                    className="rounded-xl bg-[#101C45] px-6 py-3 text-sm font-bold text-white hover:bg-[#1D2D60] disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Save Preferences"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}