import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { RoleProvider, useRole } from "@/contexts/RoleContext";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { AppLayout } from "@/components/layout/AppLayout";
import { SuperAdminGuard, CompanyAdminGuard, AdminOrManagerGuard, StaffOrManagerOrAdminGuard, UserOrStaffOrManagerOrAdminGuard } from "@/components/auth/RoleGuard";

// Auth Pages
import LandingPage from "./pages/LandingPage";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import UserSignup from "./pages/UserSignup";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import NotFound from "./pages/NotFound";

// Landing Pages
import Features from "./pages/landing/Features";
import Pricing from "./pages/landing/Pricing";
import Security from "./pages/landing/Security";
import About from "./pages/landing/About";
import Blog from "./pages/landing/Blog";
import Careers from "./pages/landing/Careers";
import Testimonials from "./pages/landing/Testimonials";
import Contact from "./pages/landing/Contact";
import TotalEvents from "./pages/landing/TotalEvents";
import PrivacyPolicy from "./pages/landing/PrivacyPolicy";
import TermsOfService from "./pages/landing/TermsOfService";
import CookiePolicy from "./pages/landing/CookiePolicy";

// Super Admin
import SuperAdminDashboard from "./pages/super-admin/Dashboard";
import TenantManagement from "./pages/super-admin/TenantManagement";
import SubscriptionPlans from "./pages/super-admin/SubscriptionPlans";
// import HeroSectionManagement from "./pages/super-admin/HeroSectionManagement";
import AllEvents from "./pages/super-admin/AllEvents";
import RevenueManagement from "./pages/super-admin/RevenueManagement";
import PlatformAnalytics from "./pages/super-admin/PlatformAnalytics";
import ScheduleDemo from "./pages/super-admin/ScheduleDemo";
import SupportTickets from "./pages/super-admin/SupportTickets";
import SupportTicketsManagement from "./pages/super-admin/SupportTicketsManagement";
import RoleManagement from "./pages/super-admin/RoleManagement";
import SystemSettings from "./pages/super-admin/SystemSettings";
import AuditLogs from "./pages/super-admin/AuditLogs";
import AllContacts from "./pages/super-admin/AllContacts";

// User Admin
import CompanyAdminDashboard from "./pages/company-admin/Dashboard";
import EventManagement from "./pages/company-admin/EventManagement";
import StaffManagement from "./pages/company-admin/StaffManagement";
import TaskManagement from "./pages/company-admin/TaskManagement";
import CompanyAllEvents from "./pages/company-admin/CompanyAllEvents";
import CompanyEventDetails from "./pages/company-admin/CompanyEventDetails";
import VendorManagement from "./pages/company-admin/VendorManagement";
import AttendeeManagement from "./pages/company-admin/AttendeeManagement";
import ClientManagement from "./pages/company-admin/ClientManagement";
import Reports from "./pages/company-admin/Reports";
import CompanyAdminRevenuePage from "./pages/company-admin/RevenuePage";
import FileManager from "./pages/company-admin/FileManager";
import CompanySettings from "./pages/company-admin/CompanySettings";
import CompanyAdminSubscriptionsPage from "./pages/company-admin/SubscriptionsPage";

// Shared
import ProfileSettings from "./pages/shared/ProfileSettings";
import NotificationsPage from "./pages/shared/NotificationsPage";
import SupportPage from "./pages/support/SupportPage";

const queryClient = new QueryClient();

// Auth guard — redirects to /login if no token
function RequireAuth({ children }) {
  const token = localStorage.getItem("token");
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <TooltipProvider>
        <RoleProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <Routes>
              {/* Public pages */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/user-signup" element={<UserSignup />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              
              {/* Landing Pages */}
              <Route path="/features" element={<Features />} />
              <Route path="/pricing" element={<Pricing />} />
              <Route path="/security" element={<Security />} />
              <Route path="/about" element={<About />} />
              <Route path="/blog" element={<Blog />} />
              <Route path="/careers" element={<Careers />} />
              <Route path="/testimonials" element={<Testimonials />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/total-events" element={<TotalEvents />} />
              <Route path="/privacy" element={<PrivacyPolicy />} />
              <Route path="/terms" element={<TermsOfService />} />
              <Route path="/cookies" element={<CookiePolicy />} />

              {/* All dashboard routes under the shared layout — protected */}
              <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
                {/* Shared - Accessible by all authenticated users */}
                <Route path="/profile" element={<ProfileSettings />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/support" element={<SupportPage />} />

                {/* Super Admin - Protected by SuperAdminGuard */}
                <Route path="/super-admin" element={<SuperAdminGuard><SuperAdminDashboard /></SuperAdminGuard>} />
                <Route path="/super-admin/tenants" element={<SuperAdminGuard><TenantManagement /></SuperAdminGuard>} />
                <Route path="/super-admin/subscriptions" element={<SuperAdminGuard><SubscriptionPlans /></SuperAdminGuard>} />
                {/* <Route path="/super-admin/hero-section" element={<SuperAdminGuard><HeroSectionManagement /></SuperAdminGuard>} /> */}
                <Route path="/super-admin/events" element={<SuperAdminGuard><AllEvents /></SuperAdminGuard>} />
                <Route path="/super-admin/revenue" element={<SuperAdminGuard><RevenueManagement /></SuperAdminGuard>} />
                <Route path="/super-admin/analytics" element={<SuperAdminGuard><PlatformAnalytics /></SuperAdminGuard>} />
                <Route path="/super-admin/schedule-demo" element={<SuperAdminGuard><ScheduleDemo /></SuperAdminGuard>} />
                <Route path="/super-admin/all-contacts" element={<SuperAdminGuard><AllContacts /></SuperAdminGuard>} />
                <Route path="/super-admin/support" element={<SuperAdminGuard><SupportTicketsManagement /></SuperAdminGuard>} />
                <Route path="/super-admin/role-management" element={<SuperAdminGuard><RoleManagement /></SuperAdminGuard>} />
                <Route path="/super-admin/settings" element={<SuperAdminGuard><SystemSettings /></SuperAdminGuard>} />
                <Route path="/super-admin/audit-logs" element={<SuperAdminGuard><AuditLogs /></SuperAdminGuard>} />

                {/* User - Protected by CompanyAdminGuard */}
                <Route path="/dashboard" element={<UserOrStaffOrManagerOrAdminGuard><CompanyAdminDashboard /></UserOrStaffOrManagerOrAdminGuard>} />
                <Route path="/events" element={<UserOrStaffOrManagerOrAdminGuard><EventManagement /></UserOrStaffOrManagerOrAdminGuard>} />
                <Route path="/allevents" element={<UserOrStaffOrManagerOrAdminGuard><CompanyAllEvents /></UserOrStaffOrManagerOrAdminGuard>} />
                <Route path="/events/:id" element={<UserOrStaffOrManagerOrAdminGuard><CompanyEventDetails /></UserOrStaffOrManagerOrAdminGuard>} />
                <Route path="/attendees" element={<UserOrStaffOrManagerOrAdminGuard><AttendeeManagement /></UserOrStaffOrManagerOrAdminGuard>} />
                <Route path="/settings" element={<UserOrStaffOrManagerOrAdminGuard><CompanySettings /></UserOrStaffOrManagerOrAdminGuard>} />

                {/* Manager/Admin modules */}
                <Route path="/vendors" element={<AdminOrManagerGuard><VendorManagement /></AdminOrManagerGuard>} />
                <Route path="/clients" element={<AdminOrManagerGuard><ClientManagement /></AdminOrManagerGuard>} />
                <Route path="/staff" element={<AdminOrManagerGuard><StaffManagement /></AdminOrManagerGuard>} />
                <Route path="/tasks" element={<AdminOrManagerGuard><TaskManagement /></AdminOrManagerGuard>} />

                {/* Admin-only modules */}
                <Route path="/reports" element={<CompanyAdminGuard><Reports /></CompanyAdminGuard>} />
                <Route path="/revenue" element={<CompanyAdminGuard><CompanyAdminRevenuePage /></CompanyAdminGuard>} />
                <Route path="/subscriptions" element={<CompanyAdminGuard><CompanyAdminSubscriptionsPage /></CompanyAdminGuard>} />
                <Route path="/files" element={<AdminOrManagerGuard><FileManager /></AdminOrManagerGuard>} />

                {/* Individual - Protected by IndividualGuard - REMOVED */}
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </RoleProvider>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
