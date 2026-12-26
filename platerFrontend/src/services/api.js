
import axios from "axios";

// Maintenance Mode state
export let isMaintenanceModeDetected = false;

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// ========================================
// AUTOMATIC AUTHENTICATION TOKEN HANDLING
// ========================================

api.interceptors.request.use(
  (config) => {
    const requestUrl = config.url || "";

    let token = null;

    // CRM API requests
    if (requestUrl.startsWith("/crm/")) {
      token = sessionStorage.getItem("platerCRMToken");
    }

    // Admin API requests
    else if (requestUrl.startsWith("/admin/")) {
      token = localStorage.getItem("adminToken");
    }

    // Registered Customer API requests
    else if (
      requestUrl.startsWith("/orders/customer") ||
      requestUrl.startsWith("/customers/profile")
    ) {
      token =
        localStorage.getItem("platerCustomerToken") ||
        sessionStorage.getItem("platerCustomerToken");
    }

    // Attach authentication token
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // ========================================
    // IMPORTANT: HANDLE FORMDATA IMAGE UPLOADS
    // ========================================

    if (
      typeof FormData !== "undefined" &&
      config.data instanceof FormData
    ) {
      // Remove JSON Content-Type.
      // The browser will automatically set multipart/form-data
      // with the correct boundary.
      if (typeof config.headers.delete === "function") {
        config.headers.delete("Content-Type");
      } else {
        delete config.headers["Content-Type"];
        delete config.headers["content-type"];
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// ========================================
// MAINTENANCE MODE DETECTION
// ========================================

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 503 &&
      error.response?.data?.maintenanceMode === true
    ) {
      isMaintenanceModeDetected = true;

      window.dispatchEvent(
        new Event("plater-maintenance")
      );
    }

    return Promise.reject(error);
  }
);

export default api;
