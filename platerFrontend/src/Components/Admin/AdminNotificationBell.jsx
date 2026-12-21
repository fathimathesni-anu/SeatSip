
import React, { useCallback, useEffect, useState } from "react";
import { Bell, CheckCheck, LoaderCircle, AlertCircle } from "lucide-react";
import api from "../../services/api";

export default function AdminNotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState("");

  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/admin/notifications");

      if (response.data?.success) {
        setNotifications(response.data.data || []);
        setUnreadCount(response.data.unreadCount || 0);
      }
    } catch (err) {
      console.error("Failed to load notifications:", err);
      setError(
        err.response?.data?.message ||
          "Unable to load notifications. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    if (isOpen) {
      fetchNotifications();
    }
  }, [isOpen, fetchNotifications]);

  const handleMarkAsRead = async (notificationId) => {
    try {
      const response = await api.patch(
        `/admin/notifications/${notificationId}/read`
      );

      if (response.data?.success) {
        const updatedNotification = response.data.data;

        setNotifications((previous) =>
          previous.map((notification) =>
            notification._id === notificationId
              ? updatedNotification
              : notification
          )
        );

        setUnreadCount((previous) => Math.max(0, previous - 1));
      }
    } catch (err) {
      console.error("Failed to mark notification as read:", err);
      setError(
        err.response?.data?.message ||
          "Unable to update this notification."
      );
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      setMarkingAll(true);
      setError("");

      const response = await api.patch("/admin/notifications/read-all");

      if (response.data?.success) {
        setNotifications((previous) =>
          previous.map((notification) => ({
            ...notification,
            isRead: true,
            readAt: notification.readAt || new Date().toISOString(),
          }))
        );

        setUnreadCount(0);
      }
    } catch (err) {
      console.error("Failed to mark all notifications as read:", err);
      setError(
        err.response?.data?.message ||
          "Unable to mark all notifications as read."
      );
    } finally {
      setMarkingAll(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="relative">
      {/* Notification Bell */}
      <button
        type="button"
        onClick={() => setIsOpen((previous) => !previous)}
        className="relative rounded-full p-2 transition hover:bg-slate-100"
        aria-label="Notifications"
        aria-expanded={isOpen}
      >
        <Bell size={20} className="text-slate-600" />

        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Dropdown */}
      {isOpen && (
        <div className="absolute right-0 top-12 z-50 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          {/* Dropdown Header */}
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
            <div>
              <h3 className="font-bold text-[#071A42]">
                Notifications
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                {unreadCount} unread notification
                {unreadCount === 1 ? "" : "s"}
              </p>
            </div>

            <button
              type="button"
              onClick={handleMarkAllAsRead}
              disabled={unreadCount === 0 || markingAll}
              className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 transition hover:text-blue-900 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {markingAll ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : (
                <CheckCheck size={15} />
              )}
              Mark all as read
            </button>
          </div>

          {/* Notification List */}
          <div className="max-h-[420px] overflow-y-auto">
            {loading && notifications.length === 0 ? (
              <div className="flex items-center justify-center gap-2 p-8 text-sm text-slate-500">
                <LoaderCircle size={18} className="animate-spin" />
                Loading notifications...
              </div>
            ) : error && notifications.length === 0 ? (
              <div className="p-5 text-center">
                <AlertCircle
                  size={22}
                  className="mx-auto text-red-500"
                />
                <p className="mt-2 text-sm text-red-600">{error}</p>

                <button
                  type="button"
                  onClick={fetchNotifications}
                  className="mt-3 text-sm font-semibold text-blue-700 hover:underline"
                >
                  Try again
                </button>
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center">
                <Bell
                  size={28}
                  className="mx-auto text-slate-300"
                />
                <p className="mt-3 text-sm font-semibold text-slate-700">
                  No notifications yet
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  New notifications will appear here.
                </p>
              </div>
            ) : (
              <div>
                {notifications.map((notification) => (
                  <button
                    type="button"
                    key={notification._id}
                    onClick={() => {
                      if (!notification.isRead) {
                        handleMarkAsRead(notification._id);
                      }
                    }}
                    className={`flex w-full gap-3 border-b border-slate-100 px-4 py-4 text-left transition last:border-b-0 hover:bg-slate-50 ${
                      notification.isRead ? "bg-white" : "bg-blue-50/60"
                    }`}
                  >
                    <span
                      className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                        notification.isRead
                          ? "bg-slate-300"
                          : "bg-blue-600"
                      }`}
                    />

                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-[#071A42]">
                        {notification.title}
                      </span>

                      <span className="mt-1 block text-xs leading-5 text-slate-600">
                        {notification.message}
                      </span>

                      <span className="mt-2 block text-[11px] text-slate-400">
                        {formatDate(notification.createdAt)}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Dropdown Footer */}
          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-3">
            <span className="text-xs text-slate-500">
              {notifications.length} notification
              {notifications.length === 1 ? "" : "s"}
            </span>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-xs font-semibold text-[#071A42] hover:text-blue-700"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
