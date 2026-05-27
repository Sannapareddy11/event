import {
  LayoutDashboard, Users, CreditCard, Calendar, UserCheck, IndianRupee, Settings, FileText,
  Building2, Receipt, Store, Wallet, ClipboardList, Briefcase, BarChart3, HelpCircle, UsersIcon,
  UserCircle, FolderOpen, BellRing, Crown, Plus, MoreHorizontal, Shield, Phone, Home
} from "lucide-react";
import { useLocation, Link } from "react-router-dom";
import { NavLink } from "@/components/NavLink";
import { useRole } from "@/contexts/RoleContext";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarHeader, SidebarFooter
} from "@/components/ui/sidebar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const superAdminMenu = [
  { title: "Dashboard", url: "/super-admin", icon: LayoutDashboard },
  { title: "Admin Management", url: "/super-admin/tenants", icon: Building2 },
    { title: "All Events", url: "/super-admin/events", icon: Calendar },
  { title: "Revenue Management", url: "/super-admin/revenue", icon: IndianRupee },

  { title: "Subscription Plans", url: "/super-admin/subscriptions", icon: CreditCard },
  { title: "Platform Analytics", url: "/super-admin/analytics", icon: BarChart3 },
  { title: "Schedule Demo", url: "/super-admin/schedule-demo", icon: BellRing },
  // { title: "Hero Section", url: "/super-admin/hero-section", icon: Home },
  { title: "All Contacts", url: "/super-admin/all-contacts", icon: Phone },
  { title: "Support Tickets", url: "/super-admin/support", icon: HelpCircle },
  { title: "Role Management", url: "/super-admin/role-management", icon: Shield },


  { title: "System Settings", url: "/super-admin/settings", icon: Settings },
  { title: "Audit Logs", url: "/super-admin/audit-logs", icon: FileText },
];

export function AppSidebar() {
  const {
    role,
    allowStaffManagement,
    allowTaskManagement,
    allowVendorManagement,
    allowAttendeeManagement,
    allowClientManagement,
    allowReports,
    allowFileManager,
    user,
  } = useRole();
  const location = useLocation();
  
  // Generate dynamic menu based on module permissions
  const generateAdminMenu = () => {
    // Base modules: always available for company admins (including free plan)
    const menu = [
      { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
      { title: "Event Management", url: "/events", icon: Calendar },
      { title: "Events", url: "/allevents", icon: Calendar },
      { title: "Revenue Management", url: "/revenue", icon: IndianRupee },
      { title: "Subscription Management", url: "/subscriptions", icon: Crown },
      { title: "Support Tickets", url: "/support", icon: HelpCircle },
      { title: "Settings", url: "/settings", icon: Settings },
    ];

    // Plan-gated modules controlled via subscription toggles
    if (allowVendorManagement) {
      menu.splice(3, 0, { title: "Vendor Management", url: "/vendors", icon: Store });
    }
    if (allowClientManagement) {
      menu.splice(4, 0, { title: "Client Management", url: "/clients", icon: UserCircle });
    }
    if (allowAttendeeManagement) {
      menu.splice(5, 0, { title: "Attendee Management", url: "/attendees", icon: UsersIcon });
    }
    if (allowStaffManagement) {
      menu.push({ title: "Staff Management", url: "/staff", icon: Users });
    }
    if (allowTaskManagement) {
      menu.push({ title: "Task Management", url: "/tasks", icon: ClipboardList });
    }
    if (allowReports) {
      menu.push({ title: "Reports", url: "/reports", icon: BarChart3 });
    }
    if (allowFileManager) {
      menu.push({ title: "File Manager", url: "/files", icon: FolderOpen });
    }

    return menu;
  };

  const generateManagerMenu = () => {
    // Managers: same base navigation but typically without subscription management
    const menu = [
      { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
      { title: "Events", url: "/allevents", icon: Calendar },
      { title: "Revenue Management", url: "/revenue", icon: IndianRupee },
      { title: "Support Tickets", url: "/support", icon: HelpCircle },
      { title: "Settings", url: "/settings", icon: Settings },
    ];

    if (allowVendorManagement) {
      menu.splice(2, 0, { title: "Vendor Management", url: "/vendors", icon: Store });
    }
    if (allowClientManagement) {
      menu.splice(3, 0, { title: "Client Management", url: "/clients", icon: UserCircle });
    }
    if (allowAttendeeManagement) {
      menu.splice(4, 0, { title: "Attendee Management", url: "/attendees", icon: UsersIcon });
    }
    if (allowStaffManagement) {
      menu.push({ title: "Staff Management", url: "/staff", icon: Users });
    }
    if (allowTaskManagement) {
      menu.push({ title: "Task Management", url: "/tasks", icon: ClipboardList });
    }
    if (allowReports) {
      menu.push({ title: "Reports", url: "/reports", icon: BarChart3 });
    }
    if (allowFileManager) {
      menu.push({ title: "File Manager", url: "/files", icon: FolderOpen });
    }

    return menu;
  };

  const staffMenu = [
    { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
    { title: "Events", url: "/allevents", icon: Calendar },
    { title: "Attendee Management", url: "/attendees", icon: UsersIcon },
    { title: "Support Tickets", url: "/support", icon: HelpCircle },
    { title: "Settings", url: "/settings", icon: Settings },
  ];

  const userMenu = [
    { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
    { title: "Events", url: "/allevents", icon: Calendar },
    { title: "Attendee Management", url: "/attendees", icon: UsersIcon },
    { title: "Support Tickets", url: "/support", icon: HelpCircle },
    { title: "Settings", url: "/settings", icon: Settings },
  ];

  // Get menu based on role
  let menu = [];
  if (role === 'superadmin') {
    menu = superAdminMenu;
  } else if (role === 'admin') {
    menu = generateAdminMenu();
  } else if (role === 'manager') {
    menu = generateManagerMenu();
  } else if (role === 'staff') {
    menu = staffMenu;
  } else if (role === 'user') {
    menu = userMenu;
  }

  return (
    <Sidebar collapsible="icon" className="sidebar-container sidebar-animated">
      <SidebarHeader className="sidebar-header px-6 py-5 border-b-2 border-gray-300">
        <Link to={role === 'superadmin' ? '/super-admin' : '/dashboard'} className="flex items-center gap-3 group-data-[collapsible=icon]:justify-center hover:bg-[#E6F7F5] rounded-xl p-3 -m-3 transition-all duration-300 ease-in-out">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl overflow-hidden bg-[#1A7F72] shadow-md">
            {(() => {
              return role === 'admin' && user?.company?.logo ? (
                <img 
                  src={user.company.logo} 
                  alt={`${user.company.name} Logo`} 
                  className="h-10 w-10 object-cover"
                  onError={(e) => {
                    console.error('Failed to load company logo:', user.company.logo);
                    e.target.src = '/Ultrakey_fav.png';
                  }}
                />
              ) : (
                <img 
                  src="/Ultrakey_fav.png" 
                  alt="Ultrakey Logo" 
                  className="h-6 w-6 object-cover filter brightness-0 invert"
                />
              );
            })()}
          </div>
          <div className="group-data-[collapsible=icon]:hidden">
            {role === 'admin' && user?.company?.name ? (
              <>
                <p className="text-lg font-bold text-[#1A7F72] leading-tight">{user.company.name}</p>
                <p className="text-xs text-gray-500 font-medium">Event Management</p>
              </>
            ) : (
              <>
                <p className="text-lg font-bold text-[#1A7F72] leading-tight">Ultrakey It</p>
                <p className="text-xs text-gray-500 font-medium">Event Management</p>
              </>
            )}
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent className="sidebar-content">
        <SidebarGroup className="sidebar-group">
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menu.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton
                    asChild
                    isActive={location.pathname === item.url}
                    tooltip={item.title}
                    className="hover:bg-[#1A7F72] hover:text-white data-[active=true]:bg-[#1A7F72] data-[active=true]:text-[#ffff] shadow-none"
                  >
                    <NavLink to={item.url} end={item.url === menu[0].url} className="sidebar-nav-link group">
                      <item.icon className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />
                      <span className="transition-all duration-200">{item.title}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Create Teams Section */}
        <SidebarGroup className="sidebar-group">
          <SidebarGroupContent>
            <div className="px-2">
              <Card className="bg-[#1A7F72] border-0 shadow-xl hover:shadow-2xl transition-all duration-300 group">
                <CardContent className="p-4 relative">
                

                  {/* Team Icon */}
                  <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-white/20 mb-3 group-hover:bg-white/30 transition-colors duration-300">
                    <Users className="h-6 w-6 text-white" />
                  </div>

                  {/* Content */}
                  <div className="space-y-2">
                    <h3 className="text-white font-semibold text-lg leading-tight">Create Teams</h3>
                    <p className="text-white/90 text-sm leading-relaxed">
                      Increase your speed with more members
                    </p>
                  </div>

                 
                </CardContent>
              </Card>
            </div>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="sidebar-footer p-3">
        <div className="flex items-center gap-2 group-data-[collapsible=icon]:justify-center">
          <Briefcase className="h-4 w-4 text-muted-foreground shrink-0" />
          <span className="text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">Ultrakey It v1.0</span>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
