// src/lib/api.js — Central API service

const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

async function req(method, path, body = null) {
  const token = localStorage.getItem("token");
  const headers = { 
    "Content-Type": "application/json",
    "Accept": "application/json"
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const cfg = { method, headers };
  if (body) cfg.body = JSON.stringify(body);
  
    
  const res  = await fetch(`${BASE}${path}`, cfg);
  const data = await res.json();
  
    
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
}

const get  = (p)    => req("GET",    p);
const post = (p, b) => req("POST",   p, b);
const put  = (p, b) => req("PUT",    p, b);
const del  = (p)    => req("DELETE", p);

// ── Auth ─────────────────────────────────────────────────────
export const authAPI = {
  login:          (email, password)          => post("/api/auth/login", { email, password }),
  register:       (name, email, password, type = "company")    => post("/api/auth/register", { name, email, password, type }),
  getMe:          ()                         => get("/api/auth/me"),
  updateMe:       (d)                        => put("/api/auth/me", d),
  changePassword: (oldPassword, newPassword) => post("/api/auth/change-password", { oldPassword, newPassword }),
  forgotPassword: (email)                    => post("/api/auth/forgot-password", { email }),
  resetPassword:  (token, newPassword)       => post("/api/auth/reset-password", { token, newPassword }),
};

// ── Events ───────────────────────────────────────────────────
export const eventsAPI = {
  getAll:          (params = '') => get(`/api/events/GetAllEvents${params ? `?${params}` : ''}`),
  getMyEvents:     ()       => get("/api/events/my"),
  getCompanyEvents:()       => get("/api/events/company"),
  getById:         (id)     => get(`/api/events/${id}`),
  create:          (d)      => post("/api/events/createevent", d),
  update:          (id, d)  => put(`/api/events/${id}`, d),
  delete:          (id)     => del(`/api/events/${id}`),
  getSummary:      (id)     => get(`/api/events/${id}/summary`),
  addExpense:      (id, d)  => post(`/api/events/${id}/expenses`, d),
  addIncome:       (id, d)  => post(`/api/events/${id}/incomes`, d),
  getAllExpenses:   ()       => get("/api/events/expenses/all"),
  getExpenseById:  (id)     => get(`/api/events/expenses/${id}`),
  updateExpense:   (id, d)  => put(`/api/events/expenses/${id}`, d),
  deleteExpense:   (id)     => del(`/api/events/expenses/${id}`),
  getAllIncomes:    ()       => get("/api/events/incomes/all"),  // ✅ added
  getIncomeById:   (id)     => get(`/api/events/incomes/${id}`),
  updateIncome:    (id, d)  => put(`/api/events/incomes/${id}`, d),
  deleteIncome:    (id)     => del(`/api/events/incomes/${id}`),
  // Staff budget specific endpoints
  updateStaffBudget: (id, staffEmail, budget) => put(`/api/events/${id}/staff-budget`, { staffEmail, budget }),
  setStaffBudgets: (id, budgets) => put(`/api/events/${id}/staff-budgets`, { budgets }),
};

// ── Users ────────────────────────────────────────────────────
export const usersAPI = {
  getAll:     ()       => get("/api/users"),
  getById:    (id)     => get(`/api/users/${id}`),
  create:     (d)      => post("/api/users", d),
  update:     (id, d)  => put(`/api/users/${id}`, d),
  deactivate: (id)     => put(`/api/users/${id}/deactivate`),
  delete:     (id)     => del(`/api/users/${id}`),
};

// ── Admin ────────────────────────────────────────────────────
export const adminAPI = {
  getDashboard: ()               => get("/api/admin/dashboard"),
  createAdmin:  (d)              => post("/api/admin/create-admin", d),
  createUser:   (d)              => post("/api/admin/create-user", d),
  updateRole:   (userId, role)   => put("/api/admin/update-role", { userId, role }),
};

// ── Vendors ──────────────────────────────────────────────────
export const vendorAPI = {
  register:   (d)   => post("/api/vendor/register", d),
  getAll:     ()    => get("/api/vendor"),
  approve:    (id)  => put(`/api/vendor/approve/${id}`),
  deactivate: (id)  => put(`/api/vendor/deactivate/${id}`),
  delete:     (id)  => del(`/api/vendor/${id}`),
};

// ── Billing ──────────────────────────────────────────────────
export const billingAPI = {
  createInvoice:   (d)     => post("/api/billing/invoices", d),
  getInvoices:     ()      => get("/api/billing/invoices"),
  getInvoiceById:  (id)    => get(`/api/billing/invoices/${id}`),
  updateInvoice:   (id, d) => put(`/api/billing/invoices/${id}`, d),
  markPaid:        (id)    => put(`/api/billing/invoices/${id}/pay`),
  deleteInvoice:   (id)    => del(`/api/billing/invoices/${id}`),
  getTransactions: ()      => get("/api/billing/transactions"),
};

// ── Subscriptions ────────────────────────────────────────────
export const subscriptionAPI = {
  createPlan:            (d)                => post("/api/subscriptions/plans", d),
  getPlans:              ()                 => get("/api/subscriptions/plans"),
  getPublicPlans:        ()                 => get("/api/subscriptions/plans/public"),
  getPlansByRole:        (role)             => get(`/api/subscriptions/plans/${role}`),
  updatePlan:            (id, d)            => put(`/api/subscriptions/plans/${id}`, d),
  deletePlan:            (id)               => del(`/api/subscriptions/plans/${id}`),
  assignPlan:            (d) => post("/api/subscriptions/assign", d),
  getVendorSubscription: (id)               => get(`/api/subscriptions/vendor/${id}`),
  deactivatePlan:        (vendorId)          => del(`/api/subscriptions/vendor/${vendorId}/plan`),
  getStats:              ()                 => get("/api/subscriptions/stats"),
  getSubscribedUsers:    ()                 => get("/api/subscriptions/users"),
};

// ── Attendees ────────────────────────────────────────────────
export const attendeesAPI = {
  getAll:  (eventId) => get(eventId ? `/api/attendees?event=${eventId}` : "/api/attendees"),
  getById: (id)      => get(`/api/attendees/${id}`),
  create:  (d)       => post("/api/attendees", d),
  update:  (id, d)   => put(`/api/attendees/${id}`, d),
  checkIn: (id)      => put(`/api/attendees/${id}/checkin`),
  delete:  (id)      => del(`/api/attendees/${id}`),
};

// ── Tasks ────────────────────────────────────────────────────
export const tasksAPI = {
  getAll:  (params) => {
    const q = params ? "?" + new URLSearchParams(params).toString() : "";
    return get(`/api/tasks${q}`);
  },
  getById: (id)    => get(`/api/tasks/${id}`),
  create:  (d)     => post("/api/tasks", d),
  update:  (id, d) => put(`/api/tasks/${id}`, d),
  delete:  (id)    => del(`/api/tasks/${id}`),
};

// ── Staff ────────────────────────────────────────────────────
export const staffAPI = {
  getAll:  ()      => get("/api/staff"),
  getById: (id)    => get(`/api/staff/${id}`),
  create:  (d)     => post("/api/staff", d),
  update:  (id, d) => put(`/api/staff/${id}`, d),
  delete:  (id)    => del(`/api/staff/${id}`),
};

// ── Clients ──────────────────────────────────────────────────
export const clientsAPI = {
  getAll:  ()      => get("/api/clients"),
  getById: (id)    => get(`/api/clients/${id}`),
  create:  (d)     => post("/api/clients", d),
  update:  (id, d) => put(`/api/clients/${id}`, d),
  delete:  (id)    => del(`/api/clients/${id}`),
};

// ── Audit Logs ───────────────────────────────────────────────
export const auditAPI = {
  getAll:  (params) => {
    const q = params ? "?" + new URLSearchParams(params).toString() : "";
    return get(`/api/misc/audit${q}`);
  },
  getById: (id) => get(`/api/misc/audit/${id}`),
  delete:  (id) => del(`/api/misc/audit/${id}`),
};

// ── Notifications ────────────────────────────────────────────
export const notificationsAPI = {
  getAll:      ()    => get("/api/misc/notifications"),
  getUnread:   ()    => get("/api/misc/notifications/unread-count"),
  create:      (d)   => post("/api/misc/notifications", d),
  markAllRead: ()    => put("/api/misc/notifications/read-all"),
  markRead:    (id)  => put(`/api/misc/notifications/${id}/read`),
  clearAll:    ()    => del("/api/misc/notifications/clear-all"),
  delete:      (id)  => del(`/api/misc/notifications/${id}`),
};

// ── Support Tickets ───────────────────────────────────────────
export const supportTicketsAPI = {
  getAll:   (params) => {
    const q = params ? "?" + new URLSearchParams(params).toString() : "";
    return get(`/api/support${q}`);
  },
  getById:  (id)    => get(`/api/support/${id}`),
  create:   (d)     => post("/api/support", d),
  update:   (id, d) => put(`/api/support/${id}`, d),
  delete:   (id)    => del(`/api/support/${id}`),
  getStats: ()      => get("/api/support/stats"),
  addReply: (id, d) => post(`/api/support/${id}/replies`, d),
  deleteReply: (id, replyId) => del(`/api/support/${id}/replies/${replyId}`),
};

// ── System Settings ───────────────────────────────────────────
export const systemSettingsAPI = {
  get:  () => get("/api/settings"),
  save: (d) => put("/api/settings", d),
  uploadLogo: async (file) => {
    const token = localStorage.getItem("token");
    const formData = new FormData();
    formData.append("logo", file);
    const res = await fetch(`${BASE}/api/settings/upload-logo`, {
      method: "POST",
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Upload failed");
    return data;
  },
};

// ── Notification Settings ─────────────────────────────────────
export const notificationSettingsAPI = {
  getSettings:        ()          => get("/api/notifications/settings"),
  updateSettings:     (d)         => put("/api/notifications/settings", d),
  resetSettings:      ()          => post("/api/notifications/reset"),
  getUserSettings:    (userId)    => get(`/api/notifications/settings/${userId}`),
  updateUserSettings: (userId, d) => put(`/api/notifications/settings/${userId}`, d),
};

// ── Security Settings ─────────────────────────────────────────
export const securitySettingsAPI = {
  getSettings:    ()    => get("/api/security"),
  updateSettings: (d)   => put("/api/security", d),
};

// ── Search ─────────────────────────────────────────────────────
export const searchAPI = {
  search: (q, limit = 5) => get(`/api/search?q=${encodeURIComponent(q)}&limit=${encodeURIComponent(String(limit))}`),
};

// ── Payments ───────────────────────────────────────────────────
export const paymentsAPI = {
  razorpayKey:  import.meta.env.VITE_RAZORPAY_KEY_ID || "",   // Razorpay Key ID for frontend checkout
  subscriptionCheckout: (planId) => post("/api/payments/subscription/checkout", { planId }),
  confirmSubscription:  ({
    transactionId,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    paymentMethod = "razorpay",
  }) => post("/api/payments/subscription/confirm", {
    transactionId,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    paymentMethod,
  }),
  handleWebhook: (webhookData) => post("/api/payments/webhook", webhookData),
};

// ── Files ─────────────────────────────────────────────────────
export const filesAPI = {
  getAll:   (params) => {
    const q = params ? "?" + new URLSearchParams(params).toString() : "";
    return get(`/api/files${q}`);
  },
  getById:  (id)    => get(`/api/files/${id}`),
  update:   (id, d) => put(`/api/files/${id}`, d),
  delete:   (id)    => del(`/api/files/${id}`),
  upload: async (file, meta = {}) => {
    const token = localStorage.getItem("token");
    const formData = new FormData();
    formData.append("file", file);
    if (meta.description) formData.append("description", meta.description);
    if (meta.category)    formData.append("category",    meta.category);
    if (meta.event)       formData.append("event",       meta.event);
    const res  = await fetch(`${BASE}/api/files`, {
      method: "POST",
      headers: { ...(token && { Authorization: `Bearer ${token}` }) },
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Upload failed");
    return data;
  },
};

// ── Revenue ───────────────────────────────────────────────────
export const revenueAPI = {
  getAll:      ()         => get("/api/revenue"),
  create:      (d)        => post("/api/revenue", d),
  getById:     (id)       => get(`/api/revenue/${id}`),
  update:      (id, d)    => put(`/api/revenue/${id}`, d),
  delete:      (id)       => del(`/api/revenue/${id}`),
  getByVendor: (vendorId) => get(`/api/revenue/vendor/${vendorId}`),
};

// ── Demo Requests ─────────────────────────────────────────────
export const demoRequestAPI = {
  create:     (d)       => post("/api/demo-requests", d),
  getAll:     ()        => get("/api/demo-requests"),
  getById:    (id)      => get(`/api/demo-requests/${id}`),
  update:     (id, d)   => put(`/api/demo-requests/${id}`, d),
  delete:     (id)      => del(`/api/demo-requests/${id}`),
};

// ── CTA Demo Requests (Schedule Demo from landing page) ─────────
export const ctaDemoRequestAPI = {
  create:     (d)       => post("/api/cta-demo-requests", d),
  getAll:     ()        => get("/api/cta-demo-requests"),
  getById:    (id)      => get(`/api/cta-demo-requests/${id}`),
  update:     (id, d)   => put(`/api/cta-demo-requests/${id}`, d),
  delete:     (id)      => del(`/api/cta-demo-requests/${id}`),
};

// ── Stats ─────────────────────────────────────────────────────
export const statsAPI = {
  get:        ()        => get("/api/stats"),
  update:     (d)       => put("/api/stats", d),
  reset:      ()        => post("/api/stats/reset"),
};

// ── Hero Section ─────────────────────────────────────────────
export const heroSectionAPI = {
  getActive:  ()        => get("/api/hero-section/active"),
  getAll:     ()        => get("/api/hero-section"),
  getById:    (id)      => get(`/api/hero-section/${id}`),
  create:     (d)       => post("/api/hero-section", d),
  update:     (id, d)   => put(`/api/hero-section/${id}`, d),
  delete:     (id)      => del(`/api/hero-section/${id}`),
};

// ── Roles & Permissions ───────────────────────────────────────
export const rolesAPI = {
  getAll:     ()        => get("/api/roles"),
  getById:    (id)      => get(`/api/roles/${id}`),
  create:     (d)       => post("/api/roles", d),
  update:     (id, d)   => put(`/api/roles/${id}`, d),
  delete:     (id)      => del(`/api/roles/${id}`),
  // assignRole: (userId, roleId) => post("/api/roles/assign", { userId, roleId }),
};