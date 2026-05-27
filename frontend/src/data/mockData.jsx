export const tenants = [
  { id: "T001", name: "ABC Events Co.", type: "company", ownerName: "Rajesh Kumar", email: "rajesh@abcevents.com", phone: "+91-9876543210", status: "active", plan: "Enterprise", createdAt: "2025-01-15", usersCount: 24, eventsCount: 156 },
  { id: "T002", name: "XYZ Event Planners", type: "company", ownerName: "Priya Sharma", email: "priya@xyzevents.com", phone: "+91-9876543211", status: "active", plan: "Professional", createdAt: "2025-02-20", usersCount: 12, eventsCount: 89 },
  { id: "T003", name: "StarLight Productions", type: "company", ownerName: "Amit Verma", email: "amit@starlight.com", phone: "+91-9876543212", status: "active", plan: "Enterprise", createdAt: "2024-11-05", usersCount: 35, eventsCount: 234 },
  { id: "T004", name: "Ravi Mehta", type: "individual", ownerName: "Ravi Mehta", email: "ravi@events.com", phone: "+91-9876543213", status: "active", plan: "Starter", createdAt: "2025-03-10", usersCount: 1, eventsCount: 12 },
  { id: "T005", name: "Dream Celebrations", type: "company", ownerName: "Neha Gupta", email: "neha@dreamcelebrations.com", phone: "+91-9876543214", status: "suspended", plan: "Professional", createdAt: "2024-09-18", usersCount: 8, eventsCount: 45 },
  { id: "T006", name: "Karan Singh", type: "individual", ownerName: "Karan Singh", email: "karan@freelance.com", phone: "+91-9876543215", status: "active", plan: "Starter", createdAt: "2025-04-01", usersCount: 1, eventsCount: 7 },
  { id: "T007", name: "Grand Occasions", type: "company", ownerName: "Sunita Patel", email: "sunita@grandoccasions.com", phone: "+91-9876543216", status: "inactive", plan: "Professional", createdAt: "2024-06-22", usersCount: 15, eventsCount: 112 },
  { id: "T008", name: "Elite Events Hub", type: "company", ownerName: "Vikram Joshi", email: "vikram@eliteevents.com", phone: "+91-9876543217", status: "active", plan: "Enterprise", createdAt: "2025-01-28", usersCount: 42, eventsCount: 310 },
];

export const landingFeatures = [
  {
    icon: "Calendar",
    title: "Event Management",
    subtitle: "Complete Event Lifecycle",
    description: "Create, manage, and track events from start to finish with our comprehensive event planning tools."
  },
  {
    icon: "Users",
    title: "Team Collaboration",
    subtitle: "Seamless Teamwork",
    description: "Work seamlessly with your team, assign tasks, and communicate effectively within the platform."
  },
  {
    icon: "TrendingUp",
    title: "Analytics & Insights",
    subtitle: "Data-Driven Decisions",
    description: "Get detailed analytics and insights about your events, budget, and team performance."
  },
  {
    icon: "CreditCard",
    title: "Budget Tracking",
    subtitle: "Financial Control",
    description: "Monitor expenses, manage budgets, and keep track of all financial aspects of your events."
  },
  {
    icon: "FileText",
    title: "Vendor Management",
    subtitle: "Supplier Excellence",
    description: "Manage vendors, contracts, and suppliers all in one place for streamlined operations."
  },
  {
    icon: "Shield",
    title: "Multi-Tenant Security",
    subtitle: "Enterprise Protection",
    description: "Enterprise-grade security with role-based access and data isolation for each tenant."
  }
];

// Static fallback stats
export const defaultStats = [
  {
    value: "12,000+",
    label: "Events Managed"
  },
  {
    value: "700+",
    label: "Active Companies"
  },
  {
    value: "53,000+",
    label: "Happy Customers"
  },
  {
    value: "99.9%",
    label: "Uptime"
  }
];

// Function to fetch dynamic stats from backend
export const getDynamicStats = async () => {
  try {
    const response = await fetch('http://localhost:5000/api/stats');
    if (response.ok) {
      const data = await response.json();
      return [
        {
          value: data.eventsManaged ? `${data.eventsManaged.toLocaleString()}+` : "12,000+",
          label: "Events Managed"
        },
        {
          value: data.activeCompanies ? `${data.activeCompanies.toLocaleString()}+` : "700+",
          label: "Active Companies"
        },
        {
          value: data.happyCustomers ? `${data.happyCustomers.toLocaleString()}+` : "53,000+",
          label: "Happy Customers"
        },
        {
          value: data.uptime || "99.9%",
          label: "Uptime"
        }
      ];
    }
  } catch (error) {
    console.error('Failed to fetch stats:', error);
  }
  
  // Return default stats if API fails
  return defaultStats;
};

export const testimonials = [
  {
    id: 1,
    name: "Rajesh Kumar",
    role: "CEO, ABC Events Co.",
    text: "This platform has transformed how we manage events. The multi-tenant architecture allows us to serve multiple clients seamlessly while keeping data secure and isolated.",
    avatar: "RK",
    rating: 5
  },
  {
    id: 2,
    name: "Priya Sharma",
    role: "Event Director, XYZ Planners",
    text: "The analytics and budget tracking features are incredible. We've improved our event profitability by 30% since switching to this platform.",
    avatar: "PS",
    rating: 5
  },
  {
    id: 3,
    name: "Amit Verma",
    role: "Operations Manager, StarLight Productions",
    text: "Team collaboration has never been easier. Our staff can coordinate events in real-time, and the role-based access ensures everyone sees only what they need.",
    avatar: "AV",
    rating: 5
  },
  {
    id: 4,
    name: "Neha Gupta",
    role: "Founder, Dream Celebrations",
    text: "As a growing event company, we needed something scalable. This platform grew with us from 10 events to 200+ events per year without any issues.",
    avatar: "NG",
    rating: 5
  },
  {
    id: 5,
    name: "Vikram Joshi",
    role: "CTO, Elite Events Hub",
    text: "The security features are top-notch. With multiple enterprise clients, we needed guaranteed data isolation, and this platform delivers exactly that.",
    avatar: "VJ",
    rating: 5
  },
  {
    id: 6,
    name: "Sunita Patel",
    role: "Creative Director, Grand Occasions",
    text: "Vendor management and expense tracking have streamlined our operations. We can now focus on creating amazing events rather than getting bogged down in paperwork.",
    avatar: "SP",
    rating: 5
  }
];

export const users = [
  { id: "U001", name: "Rajesh Kumar", email: "rajesh@abcevents.com", role: "company_admin", tenantId: "T001", tenantName: "ABC Events Co.", status: "active", lastLogin: "2026-02-24 09:30" },
  { id: "U002", name: "Anita Das", email: "anita@abcevents.com", role: "staff", tenantId: "T001", tenantName: "ABC Events Co.", status: "active", lastLogin: "2026-02-24 08:45" },
  { id: "U003", name: "Suresh Nair", email: "suresh@abcevents.com", role: "accountant", tenantId: "T001", tenantName: "ABC Events Co.", status: "active", lastLogin: "2026-02-23 17:00" },
  { id: "U006", name: "Deepak Roy", email: "deepak@abcevents.com", role: "staff", tenantId: "T001", tenantName: "ABC Events Co.", status: "active", lastLogin: "2026-02-22 14:30" },
  { id: "U009", name: "Priya Patel", email: "priya@abcevents.com", role: "staff", tenantId: "T001", tenantName: "ABC Events Co.", status: "active", lastLogin: "2026-02-24 11:00" },
  { id: "U010", name: "Amit Verma", email: "amit@abcevents.com", role: "staff", tenantId: "T001", tenantName: "ABC Events Co.", status: "active", lastLogin: "2026-02-23 16:30" },
  { id: "U011", name: "Neha Gupta", email: "neha@abcevents.com", role: "staff", tenantId: "T001", tenantName: "ABC Events Co.", status: "active", lastLogin: "2026-02-24 10:15" },
  { id: "U012", name: "Rahul Sharma", email: "rahul@abcevents.com", role: "staff", tenantId: "T001", tenantName: "ABC Events Co.", status: "active", lastLogin: "2026-02-22 09:45" },
  { id: "U013", name: "Kavita Reddy", email: "kavita@abcevents.com", role: "accountant", tenantId: "T001", tenantName: "ABC Events Co.", status: "active", lastLogin: "2026-02-24 12:30" },
  { id: "U014", name: "Vikram Joshi", email: "vikram@abcevents.com", role: "staff", tenantId: "T001", tenantName: "ABC Events Co.", status: "active", lastLogin: "2026-02-23 14:20" },
  { id: "U015", name: "Meera Iyer", email: "meera@abcevents.com", role: "staff", tenantId: "T001", tenantName: "ABC Events Co.", status: "inactive", lastLogin: "2026-01-15 11:00" },
  { id: "U004", name: "Priya Sharma", email: "priya@xyzevents.com", role: "company_admin", tenantId: "T002", tenantName: "XYZ Event Planners", status: "active", lastLogin: "2026-02-24 10:15" },
];

export const events = [
  { id: "E001", name: "Annual Gala Dinner 2026", clientName: "TechCorp India", tenantName: "ABC Events Co.", location: "Mumbai", budget: 2500000, expenses: 1800000, startDate: "2026-03-15", endDate: "2026-03-15", status: "upcoming", assignedManager: "Anita Das", assignedStaff: ["Anita Das", "Priya Patel"] },
  { id: "E002", name: "Wedding Reception - Kapoor", clientName: "Kapoor Family", tenantName: "ABC Events Co.", location: "Delhi", budget: 5000000, expenses: 4200000, startDate: "2026-02-28", endDate: "2026-03-01", status: "active", assignedManager: "Deepak Roy", assignedStaff: ["Deepak Roy", "Rahul Sharma"] },
  { id: "E003", name: "Corporate Team Building", clientName: "InfoSys Ltd", tenantName: "XYZ Event Planners", location: "Bangalore", budget: 800000, expenses: 650000, startDate: "2026-03-20", endDate: "2026-03-22", status: "upcoming", assignedManager: "Priya Sharma", assignedStaff: ["Priya Sharma"] },
  { id: "E004", name: "Product Launch - NovaTech", clientName: "NovaTech Solutions", tenantName: "StarLight Productions", location: "Hyderabad", budget: 3500000, expenses: 3500000, startDate: "2026-01-10", endDate: "2026-01-10", status: "completed", assignedManager: "Meera Iyer", assignedStaff: ["Meera Iyer"] },
  { id: "E005", name: "Music Festival 2026", clientName: "SoundWave Events", tenantName: "Elite Events Hub", location: "Goa", budget: 15000000, expenses: 8000000, startDate: "2026-04-05", endDate: "2026-04-07", status: "upcoming", assignedManager: "Vikram Joshi", assignedStaff: ["Vikram Joshi"] },
  { id: "E006", name: "Birthday Celebration", clientName: "Mehta Family", tenantName: "Ravi Mehta", location: "Pune", budget: 150000, expenses: 120000, startDate: "2026-02-14", endDate: "2026-02-14", status: "completed", assignedManager: "Ravi Mehta", assignedStaff: ["Ravi Mehta"] },
  { id: "E007", name: "Charity Fundraiser", clientName: "Hope Foundation", tenantName: "ABC Events Co.", location: "Chennai", budget: 1200000, expenses: 900000, startDate: "2026-03-25", endDate: "2026-03-25", status: "upcoming", assignedManager: "Anita Das", assignedStaff: ["Anita Das", "Suresh Nair", "Neha Gupta"] },
  { id: "E008", name: "Tech Conference 2026", clientName: "DevConnect", tenantName: "StarLight Productions", location: "Bangalore", budget: 4000000, expenses: 2100000, startDate: "2026-05-10", endDate: "2026-05-12", status: "upcoming", assignedManager: "Amit Verma", assignedStaff: ["Amit Verma"] },
];

export const tasks = [
  { id: "TK001", name: "Book venue for Gala Dinner", eventId: "E001", eventName: "Annual Gala Dinner 2026", assignedTo: "Anita Das", deadline: "2026-03-01", status: "completed", priority: "high" },
  { id: "TK002", name: "Arrange catering service", eventId: "E001", eventName: "Annual Gala Dinner 2026", assignedTo: "Anita Das", deadline: "2026-03-05", status: "in_progress", priority: "high" },
  { id: "TK003", name: "Send invitations", eventId: "E001", eventName: "Annual Gala Dinner 2026", assignedTo: "Deepak Roy", deadline: "2026-02-28", status: "overdue", priority: "medium" },
  { id: "TK004", name: "Setup decoration", eventId: "E002", eventName: "Wedding Reception - Kapoor", assignedTo: "Deepak Roy", deadline: "2026-02-27", status: "in_progress", priority: "high" },
  { id: "TK005", name: "Coordinate with DJ", eventId: "E002", eventName: "Wedding Reception - Kapoor", assignedTo: "Anita Das", deadline: "2026-02-26", status: "completed", priority: "medium" },
  { id: "TK006", name: "Prepare event schedule", eventId: "E003", eventName: "Corporate Team Building", assignedTo: "Priya Sharma", deadline: "2026-03-15", status: "pending", priority: "low" },
  { id: "TK007", name: "Book transport", eventId: "E005", eventName: "Music Festival 2026", assignedTo: "Vikram Joshi", deadline: "2026-03-20", status: "pending", priority: "medium" },
  { id: "TK008", name: "Finalize menu", eventId: "E007", eventName: "Charity Fundraiser", assignedTo: "Anita Das", deadline: "2026-03-10", status: "pending", priority: "high" },
];

export const expenses = [
  { id: "EX001", name: "Venue Booking - Taj Ballroom", eventId: "E001", eventName: "Annual Gala Dinner 2026", amount: 500000, vendor: "Taj Hotels", date: "2026-02-10", status: "approved", category: "Venue" },
  { id: "EX002", name: "Catering Advance", eventId: "E001", eventName: "Annual Gala Dinner 2026", amount: 300000, vendor: "Royal Caterers", date: "2026-02-15", status: "approved", category: "Catering" },
  { id: "EX003", name: "Flower Decoration", eventId: "E002", eventName: "Wedding Reception - Kapoor", amount: 250000, vendor: "Bloom Florists", date: "2026-02-20", status: "pending", category: "Decoration" },
  { id: "EX004", name: "Sound System Rental", eventId: "E002", eventName: "Wedding Reception - Kapoor", amount: 180000, vendor: "SoundPro India", date: "2026-02-18", status: "approved", category: "Equipment" },
  { id: "EX005", name: "Photography Package", eventId: "E002", eventName: "Wedding Reception - Kapoor", amount: 350000, vendor: "ClickStudio", date: "2026-02-22", status: "approved", category: "Photography" },
  { id: "EX006", name: "Printing Materials", eventId: "E003", eventName: "Corporate Team Building", amount: 45000, vendor: "PrintExpress", date: "2026-03-01", status: "pending", category: "Printing" },
  { id: "EX007", name: "Artist Booking", eventId: "E005", eventName: "Music Festival 2026", amount: 5000000, vendor: "Talent Agency", date: "2026-02-01", status: "approved", category: "Entertainment" },
  { id: "EX008", name: "Stage Setup", eventId: "E005", eventName: "Music Festival 2026", amount: 2000000, vendor: "StageCraft Co.", date: "2026-03-01", status: "pending", category: "Infrastructure" },
];

export const vendors = [
  { id: "V001", name: "Taj Hotels", serviceType: "Venue", phone: "+91-22-66543210", email: "events@tajhotels.com", address: "Mumbai", rating: 4.8 },
  { id: "V002", name: "Royal Caterers", serviceType: "Catering", phone: "+91-11-65432109", email: "info@royalcaterers.com", address: "Delhi", rating: 4.5 },
  { id: "V003", name: "Bloom Florists", serviceType: "Decoration", phone: "+91-80-54321098", email: "orders@bloomflorists.com", address: "Bangalore", rating: 4.7 },
  { id: "V004", name: "SoundPro India", serviceType: "Equipment", phone: "+91-40-43210987", email: "rental@soundpro.in", address: "Hyderabad", rating: 4.3 },
  { id: "V005", name: "ClickStudio", serviceType: "Photography", phone: "+91-44-32109876", email: "book@clickstudio.com", address: "Chennai", rating: 4.9 },
  { id: "V006", name: "StageCraft Co.", serviceType: "Infrastructure", phone: "+91-33-21098765", email: "projects@stagecraft.com", address: "Kolkata", rating: 4.4 },
];

export const clients = [
  { id: "C001", name: "TechCorp India", phone: "+91-22-11223344", email: "events@techcorp.in", company: "TechCorp India Pvt Ltd", eventsCount: 5 },
  { id: "C002", name: "Kapoor Family", phone: "+91-11-22334455", email: "kapoor.family@gmail.com", company: "Personal", eventsCount: 2 },
  { id: "C003", name: "InfoSys Ltd", phone: "+91-80-33445566", email: "hr@infosys.com", company: "InfoSys Limited", eventsCount: 8 },
  { id: "C004", name: "NovaTech Solutions", phone: "+91-40-44556677", email: "marketing@novatech.com", company: "NovaTech Solutions Pvt Ltd", eventsCount: 3 },
  { id: "C005", name: "Hope Foundation", phone: "+91-44-55667788", email: "admin@hopefoundation.org", company: "Hope Foundation Trust", eventsCount: 1 },
];

export const revenues = [
  { id: "R001", tenantName: "ABC Events Co.", plan: "Enterprise", amount: 49999, paymentStatus: "paid", paymentDate: "2026-02-01", invoiceId: "INV-2026-001" },
  { id: "R002", tenantName: "XYZ Event Planners", plan: "Professional", amount: 24999, paymentStatus: "paid", paymentDate: "2026-02-01", invoiceId: "INV-2026-002" },
  { id: "R003", tenantName: "StarLight Productions", plan: "Enterprise", amount: 49999, paymentStatus: "paid", paymentDate: "2026-02-01", invoiceId: "INV-2026-003" },
  { id: "R004", tenantName: "Ravi Mehta", plan: "Starter", amount: 4999, paymentStatus: "paid", paymentDate: "2026-02-05", invoiceId: "INV-2026-004" },
  { id: "R005", tenantName: "Dream Celebrations", plan: "Professional", amount: 24999, paymentStatus: "overdue", paymentDate: "2026-01-15", invoiceId: "INV-2026-005" },
  { id: "R006", tenantName: "Grand Occasions", plan: "Professional", amount: 24999, paymentStatus: "pending", paymentDate: "2026-02-28", invoiceId: "INV-2026-006" },
  { id: "R007", tenantName: "Elite Events Hub", plan: "Enterprise", amount: 49999, paymentStatus: "paid", paymentDate: "2026-02-01", invoiceId: "INV-2026-007" },
  { id: "R008", tenantName: "Karan Singh", plan: "Starter", amount: 4999, paymentStatus: "paid", paymentDate: "2026-02-10", invoiceId: "INV-2026-008" },
];

export const auditLogs = [
  { id: "AL001", user: "Super Admin", action: "Suspended tenant", module: "Tenant Management", timestamp: "2026-02-24 09:15:00", ipAddress: "192.168.1.100", status: "Success" },
  { id: "AL002", user: "Rajesh Kumar", action: "Created event", module: "Event Management", timestamp: "2026-02-24 08:30:00", ipAddress: "10.0.0.15", status: "Success" },
  { id: "AL003", user: "Priya Sharma", action: "Updated staff role", module: "Staff Management", timestamp: "2026-02-23 17:45:00", ipAddress: "10.0.0.22", status: "Success" },
  { id: "AL004", user: "Anita Das", action: "Approved expense", module: "Expense Management", timestamp: "2026-02-23 16:20:00", ipAddress: "10.0.0.15", status: "Pending" },
  { id: "AL005", user: "Super Admin", action: "Updated subscription plan", module: "Subscription Plans", timestamp: "2026-02-23 14:00:00", ipAddress: "192.168.1.100", status: "Success" },
  { id: "AL006", user: "Vikram Joshi", action: "Uploaded document", module: "File Manager", timestamp: "2026-02-23 11:30:00", ipAddress: "10.0.0.45", status: "Failed" },
  { id: "AL007", user: "System", action: "Automated backup", module: "System", timestamp: "2026-02-23 03:00:00", ipAddress: "127.0.0.1", status: "Success" },
  { id: "AL008", user: "Ravi Mehta", action: "Completed task", module: "Task Management", timestamp: "2026-02-22 19:00:00", ipAddress: "10.0.0.33", status: "Pending" },
];

export const subscriptionPlans = [
  { id: "SP001", name: "Starter", price:"4,999", userLimit: 1, eventLimit: 20, storageLimitGB: 5, features: ["Basic Event Management", "Task Tracking", "Expense Tracking", "Email Support"], status: "active" },
  { id: "SP002", name: "Professional", price: "24,999", userLimit: 25, eventLimit: 200, storageLimitGB: 50, features: ["All Starter Features", "Staff Management", "Vendor Management", "Reports & Analytics", "Priority Support", "File Manager"], status: "active" },
  { id: "SP003", name: "Enterprise", price: "49,999", userLimit: 100, eventLimit: -1, storageLimitGB: 500, features: ["All Professional Features", "Unlimited Events", "Custom Roles & Permissions", "Audit Logs", "API Access", "Dedicated Support", "White Labeling"], status: "active" },
  { id: "SP004", name: "Trial", price: "0", userLimit: 2, eventLimit: 5, storageLimitGB: 1, features: ["Basic Event Management", "Limited Task Tracking"], status: "active" },
];

export const monthlyRevenueData = [
  { month: "Mar", revenue: 145000 },
  { month: "Apr", revenue: 162000 },
  { month: "May", revenue: 175000 },
  { month: "Jun", revenue: 168000 },
  { month: "Jul", revenue: 172000 },
  { month: "Aug", revenue: 185000 },
  { month: "Sep", revenue: 180000 },
  { month: "Oct", revenue: 195000 },
  { month: "Nov", revenue: 210000 },
  { month: "Dec", revenue: 230000 },
  { month: "Jan", revenue: 234993 },
  { month: "Feb", revenue: 234993 },
];

export const tenantGrowthData = [
  { month: "Sep", companies: 4, individuals: 1 },
  { month: "Oct", companies: 5, individuals: 1 },
  { month: "Nov", companies: 5, individuals: 1 },
  { month: "Dec", companies: 5, individuals: 2 },
  { month: "Jan", companies: 6, individuals: 2 },
  { month: "Feb", companies: 6, individuals: 2 },
];

export const eventDistributionData = [
  { name: "Upcoming", value: 5, fill: "hsl(172, 66%, 30%)" },
  { name: "Active", value: 1, fill: "hsl(152, 55%, 40%)" },
  { name: "Completed", value: 2, fill: "hsl(197, 71%, 48%)" },
  { name: "Cancelled", value: 0, fill: "hsl(0, 72%, 51%)" },
];

export const budgetVsExpensesData = [
  { event: "Gala Dinner", budget: 2500000, expenses: 1800000 },
  { event: "Wedding", budget: 5000000, expenses: 4200000 },
  { event: "Team Build", budget: 800000, expenses: 650000 },
  { event: "Fundraiser", budget: 1200000, expenses: 900000 },
];

export const taskCompletionData = [
  { name: "Completed", value: 2, fill: "hsl(152, 55%, 40%)" },
  { name: "In Progress", value: 2, fill: "hsl(197, 71%, 48%)" },
  { name: "Pending", value: 3, fill: "hsl(43, 96%, 50%)" },
  { name: "Overdue", value: 1, fill: "hsl(0, 72%, 51%)" },
];

// Persistent storage for dynamically created events
let persistentEvents = [...events];

export const getEvents = () => persistentEvents;

export const addEvent = (event) => {
  persistentEvents.push(event);
};

export const updateEvent = (eventId, updates) => {
  const index = persistentEvents.findIndex(e => e.id === eventId);
  if (index !== -1) {
    persistentEvents[index] = { ...persistentEvents[index], ...updates };
  }
};

// Persistent storage for dynamically created staff
let persistentUsers = [...users];

export const getUsers = () => persistentUsers;

export const addUser = (user) => {
  persistentUsers.push(user);
};

export const updateUser = (userId, updates) => {
  const index = persistentUsers.findIndex(u => u.id === userId);
  if (index !== -1) {
    persistentUsers[index] = { ...persistentUsers[index], ...updates };
  }
};

// Persistent storage for tenants
let persistentTenants = [...tenants];

export const getTenants = () => persistentTenants;

export const addTenant = (tenant) => {
  persistentTenants.push(tenant);
};

export const updateTenant = (tenantId, updates) => {
  const index = persistentTenants.findIndex(t => t.id === tenantId);
  if (index !== -1) {
    persistentTenants[index] = { ...persistentTenants[index], ...updates };
  }
};
