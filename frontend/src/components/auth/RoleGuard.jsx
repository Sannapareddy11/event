import { Navigate } from "react-router-dom";
import { useRole } from "@/contexts/RoleContext";

export function RoleGuard({ allowedRoles, children }) {
  const { role } = useRole();
  
  // If user's role is not in the allowed roles, redirect to their appropriate dashboard
  if (!allowedRoles.includes(role)) {
    // Redirect to appropriate dashboard based on role
    const redirectPaths = {
      superadmin: "/super-admin",
      admin: "/dashboard",
      manager: "/dashboard",
      staff: "/dashboard",
      user: "/dashboard",
    };
    
    return <Navigate to={redirectPaths[role] || "/login"} replace />;
  }
  
  return children;
}

// Specific role guard components for convenience
export function SuperAdminGuard({ children }) {
  return <RoleGuard allowedRoles={["superadmin"]}>{children}</RoleGuard>;
}

export function CompanyAdminGuard({ children }) {
  return <RoleGuard allowedRoles={["admin"]}>{children}</RoleGuard>;
}

export function ManagerGuard({ children }) {
  return <RoleGuard allowedRoles={["manager"]}>{children}</RoleGuard>;
}

export function StaffGuard({ children }) {
  return <RoleGuard allowedRoles={["staff"]}>{children}</RoleGuard>;
}

export function AdminOrManagerGuard({ children }) {
  return <RoleGuard allowedRoles={["admin", "manager"]}>{children}</RoleGuard>;
}

export function StaffOrManagerOrAdminGuard({ children }) {
  return <RoleGuard allowedRoles={["admin", "manager", "staff"]}>{children}</RoleGuard>;
}

export function UserGuard({ children }) {
  return <RoleGuard allowedRoles={["user"]}>{children}</RoleGuard>;
}

export function UserOrStaffOrManagerOrAdminGuard({ children }) {
  return <RoleGuard allowedRoles={["admin", "manager", "staff", "user"]}>{children}</RoleGuard>;
}
