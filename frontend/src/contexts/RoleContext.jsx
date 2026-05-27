import React, { createContext, useContext, useState, useCallback, useMemo, useEffect } from "react";
import { authAPI } from "@/lib/api";

const RoleContext = createContext(null);

export const ROLE_PATHS = {
  superadmin: "/super-admin",
  admin:      "/dashboard",
  manager:    "/dashboard",
  staff:      "/dashboard",
  user:       "/dashboard",
};

export function RoleProvider({ children }) {
  const [role, setRoleState] = useState(() => {
    return localStorage.getItem("userRole") || "";
  });

  const [user, setUserState] = useState(() => {
    try { return JSON.parse(localStorage.getItem("user") || "null"); }
    catch { return null; }
  });

  const setRole = useCallback((r) => {
    setRoleState(r);
    localStorage.setItem("userRole", r);
  }, []);

  const setUser = useCallback((u) => {
    setUserState(u);
    if (u) localStorage.setItem("user", JSON.stringify(u));
    else localStorage.removeItem("user");
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("userRole");
    setRoleState("");
    setUserState(null);
  }, []);

  const userName   = user?.name || "User";
  const tenantName = user?.company?.name || user?.name || "Platform";
  const avatarUrl  = user?.avatar || null;
  const isStaff    = Boolean(user?.isStaff);
  const subscription = user?.subscription || null; // User's subscription plan
  const planType = subscription?.planType || "free"; // Default to free if no plan
  
  // Get module permissions from subscription plan
  const permissions = subscription?.plan || {};
  const allowStaffManagement = permissions.allowStaffManagement !== undefined ? permissions.allowStaffManagement : true;
  const allowTaskManagement = permissions.allowTaskManagement !== undefined ? permissions.allowTaskManagement : true;
  const allowVendorManagement = permissions.allowVendorManagement !== undefined ? permissions.allowVendorManagement : true;
  const allowAttendeeManagement = permissions.allowAttendeeManagement !== undefined ? permissions.allowAttendeeManagement : true;
  const allowClientManagement = permissions.allowClientManagement !== undefined ? permissions.allowClientManagement : true;
  const allowReports = permissions.allowReports !== undefined ? permissions.allowReports : true;
  const allowFileManager = permissions.allowFileManager !== undefined ? permissions.allowFileManager : true;

  const updateProfile = useCallback((updates) => {
    setUserState(prev => ({ ...prev, ...updates }));
  }, []);

  // Refresh user data from server
  const refreshUser = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      if (token) {
        const freshUser = await authAPI.getMe();
        setUserState(freshUser);
        localStorage.setItem("user", JSON.stringify(freshUser));
        if (freshUser.role) {
          setRoleState(freshUser.role);
          localStorage.setItem("userRole", freshUser.role);
        }
      }
    } catch (error) {
      console.error("Failed to refresh user data:", error);
    }
  }, []);

  // Refresh user data on mount to get populated subscription
  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const value = useMemo(() => ({
    role, setRole, user, setUser, logout,
    userName, tenantName, avatarUrl, updateProfile, isStaff,
    subscription, planType, refreshUser,
    allowStaffManagement, allowTaskManagement, allowVendorManagement,
    allowAttendeeManagement, allowClientManagement, allowReports,
    allowFileManager,
  }), [role, setRole, user, setUser, logout, userName, tenantName, avatarUrl, updateProfile, isStaff, subscription, planType, refreshUser, allowStaffManagement, allowTaskManagement, allowVendorManagement, allowAttendeeManagement, allowClientManagement, allowReports, allowFileManager]);

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error("useRole must be used within RoleProvider");
  return ctx;
}
