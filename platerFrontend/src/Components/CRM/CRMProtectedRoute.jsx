
import React from "react";
import { Navigate, Outlet } from "react-router-dom";

export default function CRMProtectedRoute({ permission, children }) {
  const token = sessionStorage.getItem("platerCRMToken");
  const crmUser = sessionStorage.getItem("platerCRMUser");

  // ========================================
  // AUTHENTICATION CHECK
  // ========================================

  if (!token || !crmUser) {
    return <Navigate to="/crm/login" replace />;
  }

  let parsedUser;

  try {
    parsedUser = JSON.parse(crmUser);

    if (!parsedUser || !parsedUser.id) {
      throw new Error("Invalid CRM user");
    }
  } catch (error) {
    sessionStorage.removeItem("platerCRMToken");
    sessionStorage.removeItem("platerCRMUser");
    sessionStorage.removeItem("platerCRMAssignedCafes");

    return <Navigate to="/crm/login" replace />;
  }

  // ========================================
  // PERMISSION CHECK
  // ========================================

  if (permission) {
    const userPermissions = parsedUser.permissions || {};

    const hasPermission =
      userPermissions.All === true ||
      userPermissions[permission] === true;

    if (!hasPermission) {
      return <Navigate to="/crm/dashboard" replace />;
    }
  }

  // ========================================
  // RENDER PAGE OR NESTED ROUTES
  // ========================================

  return children || <Outlet />;
}
