
import React, { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

// ========================================
// CUSTOMER PAGES
// ========================================

import QRLanding from "./Pages/Customer/QRLanding";
import CustomerAccess from "./Pages/Customer/CustomerAccess";
import HomeMenu from "./Pages/Customer/HomeMenu";
import ProductSelection from "./Pages/Customer/ProductSelection";
import Cart from "./Pages/Customer/Cart";
import OrderConfirmation from "./Pages/Customer/OrderConfirmation";
import OrderTracking from "./Pages/Customer/OrderTracking";
import MaintenanceScreen from "./Pages/Customer/MaintenanceScreen";

// ========================================
// ADMIN PAGES
// ========================================

import AdminLogin from "./Pages/Admin/AdminLogin";
import AdminDashboard from "./Pages/Admin/AdminDashboard";
import ShopManagement from "./Pages/Admin/ShopManagement";
import CrmManagement from "./Pages/Admin/CrmManagement";
import TablesAndQRCodes from "./Pages/Admin/TablesAndQRCodes";
import CustomerApprovals from "./Pages/Admin/CustomerApprovals";
import LoyaltyRules from "./Pages/Admin/LoyaltyRules";
import LoyaltyTransactions from "./Pages/Admin/LoyaltyTransactions";
import PlatformSettingsAndLogs from "./Pages/Admin/PlatformSettingsAndLogs";
import Reports from "./Pages/Admin/Reports";

// ========================================
// CRM PAGES
// ========================================

import CRMLogin from "./Pages/CRM/CRMLogin";
import CRMDashboard from "./Pages/CRM/CRMDashboard";
import OrderManagement from "./Pages/CRM/OrderManagement";
import MenuManagement from "./Pages/CRM/MenuManagement";
import MealSchedules from "./Pages/CRM/MealSchedules";
import CafeTables from "./Pages/CRM/CafeTables";
import Customers from "./Pages/CRM/Customers";
import SalesReports from "./Pages/CRM/SalesReports";
import ProfileSettings from "./Pages/CRM/ProfileSettings";
import LoyaltyManagement from "./Pages/CRM/LoyaltyManagement";

// ========================================
// API MAINTENANCE DETECTION
// ========================================

import { isMaintenanceModeDetected } from "./services/api";

// ========================================
// ROUTE PROTECTION
// ========================================

import AdminProtectedRoute from "./Components/Admin/AdminProtectedRoute";
import CRMProtectedRoute from "./Components/CRM/CRMProtectedRoute";

// ========================================
// CUSTOMER PAGE WRAPPER
// ========================================

function CustomerPage({ maintenanceMode, children }) {
  if (maintenanceMode) {
    return <MaintenanceScreen />;
  }

  return children;
}

// ========================================
// TEMPORARY ADMIN PAGE COMPONENT
// ========================================

function AdminPlaceholderPage({ title }) {
  return (
    <div className="min-h-screen bg-[#F4F6FB] p-5 sm:p-8">
      <div className="mx-auto max-w-6xl">
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-bold text-[#071A42]">
            {title}
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Welcome to the Plater Admin {title} page.
          </p>

          <p className="mt-4 text-sm text-slate-400">
            This page is under development.
          </p>
        </div>
      </div>
    </div>
  );
}

// ========================================
// MAIN APP
// ========================================

export default function App() {
  const [maintenanceMode, setMaintenanceMode] = useState(
    isMaintenanceModeDetected
  );

  useEffect(() => {
    const handleMaintenance = () => {
      setMaintenanceMode(true);
    };

    window.addEventListener(
      "plater-maintenance",
      handleMaintenance
    );

    return () => {
      window.removeEventListener(
        "plater-maintenance",
        handleMaintenance
      );
    };
  }, []);

  return (
    <Routes>

      {/* ========================================
          CUSTOMER ROUTES
          ======================================== */}

      <Route
        path="/"
        element={<Navigate to="/customer/qr-landing" replace />}
      />

      <Route
        path="/customer/qr-landing"
        element={
          <CustomerPage maintenanceMode={maintenanceMode}>
            <QRLanding />
          </CustomerPage>
        }
      />

      <Route
        path="/customer/access"
        element={
          <CustomerPage maintenanceMode={maintenanceMode}>
            <CustomerAccess />
          </CustomerPage>
        }
      />

      <Route
        path="/customer/home"
        element={
          <CustomerPage maintenanceMode={maintenanceMode}>
            <HomeMenu />
          </CustomerPage>
        }
      />

      <Route
        path="/customer/product"
        element={
          <CustomerPage maintenanceMode={maintenanceMode}>
            <ProductSelection />
          </CustomerPage>
        }
      />

      <Route
        path="/customer/cart"
        element={
          <CustomerPage maintenanceMode={maintenanceMode}>
            <Cart />
          </CustomerPage>
        }
      />

      <Route
        path="/customer/order-confirmation"
        element={
          <CustomerPage maintenanceMode={maintenanceMode}>
            <OrderConfirmation />
          </CustomerPage>
        }
      />

      <Route
        path="/customer/order-tracking"
        element={
          <CustomerPage maintenanceMode={maintenanceMode}>
            <OrderTracking />
          </CustomerPage>
        }
      />

      {/* ========================================
          ADMIN ROUTES
          ======================================== */}

      <Route
        path="/admin/login"
        element={<AdminLogin />}
      />

      <Route path="/admin" element={<AdminProtectedRoute />}>

        <Route
          index
          element={<Navigate to="/admin/dashboard" replace />}
        />

        <Route
          path="dashboard"
          element={<AdminDashboard />}
        />

        <Route
          path="shops"
          element={<ShopManagement />}
        />

        <Route
          path="crm"
          element={<CrmManagement />}
        />

        <Route
          path="orders"
          element={<AdminPlaceholderPage title="Orders" />}
        />

        <Route
          path="orders/:orderId"
          element={<AdminPlaceholderPage title="Order Details" />}
        />

        <Route
          path="tables"
          element={<TablesAndQRCodes />}
        />

        <Route
          path="loyalty-rules"
          element={<LoyaltyRules />}
        />

        <Route
          path="loyalty-transactions"
          element={<LoyaltyTransactions />}
        />

        <Route
          path="menu"
          element={<Navigate to="/admin/loyalty-rules" replace />}
        />

        <Route
          path="schedules"
          element={<AdminPlaceholderPage title="Schedules" />}
        />

        <Route
          path="customer-approvals"
          element={<CustomerApprovals />}
        />

        <Route
          path="customers"
          element={<Navigate to="/admin/customer-approvals" replace />}
        />

        <Route
          path="reports"
          element={<Reports />}
        />

        <Route
          path="settings"
          element={<PlatformSettingsAndLogs />}
        />

        <Route
          path="*"
          element={<Navigate to="/admin/dashboard" replace />}
        />

      </Route>

      {/* ========================================
          CRM ROUTES
          ======================================== */}

      <Route
        path="/crm/login"
        element={<CRMLogin />}
      />

      <Route path="/crm" element={<CRMProtectedRoute />}>

        <Route
          index
          element={<Navigate to="/crm/dashboard" replace />}
        />

        {/* CRM Dashboard */}

        <Route
          path="dashboard"
          element={<CRMDashboard />}
        />

        {/* CRM Order Management */}

        <Route
          path="orders"
          element={<OrderManagement />}
        />

        {/* CRM Menu Management */}

        <Route
          path="menu"
          element={<MenuManagement />}
        />

        {/* CRM Loyalty Management - Permission Protected */}

        <Route
          path="loyalty"
          element={
            <CRMProtectedRoute permission="Loyalty">
              <LoyaltyManagement />
            </CRMProtectedRoute>
          }
        />

        {/* CRM Schedules */}

        <Route
          path="schedules"
          element={<MealSchedules />}
        />

        {/* CRM Tables */}

        <Route
          path="tables"
          element={<CafeTables />}
        />

        {/* CRM Customers */}

        <Route
          path="customers"
          element={<Customers />}
        />

        {/* CRM Reports - Permission Protected */}

        <Route
          path="reports"
          element={
            <CRMProtectedRoute permission="Reports">
              <SalesReports />
            </CRMProtectedRoute>
          }
        />

        {/* CRM Settings */}

        <Route
          path="settings"
          element={<ProfileSettings />}
        />

      </Route>

      {/* Unknown CRM URL */}

      <Route
        path="/crm/*"
        element={<Navigate to="/crm/login" replace />}
      />

      {/* ========================================
          UNKNOWN URL
          ======================================== */}

      <Route
        path="*"
        element={<Navigate to="/customer/qr-landing" replace />}
      />

    </Routes>
  );
}
