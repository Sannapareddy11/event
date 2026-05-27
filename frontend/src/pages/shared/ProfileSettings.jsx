import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../components/ui/tabs";
import { Switch } from "../../components/ui/switch";
import { useRole } from "../../contexts/RoleContext";
import { toast } from "../../hooks/use-toast";
import { authAPI, auditAPI } from "../../lib/api";
import * as React from "react";
import {
  User, MapPin, Calendar, Shield, Bell,
  Key, Download, Eye, EyeOff,
  Save, RefreshCw, Activity
} from "lucide-react";

const ROLE_LABELS = {
  superadmin: "Super Admin",
  admin:      "User", // Changed from "Company Admin" to "User"
  
};

export default function ProfileSettings() {
  const { user, setUser, role } = useRole();

  // ── Profile state ─────────────────────────────────────────
  const [name,       setName]       = React.useState("");
  const [email,      setEmail]      = React.useState("");
  const [phone,      setPhone]      = React.useState("");
  const [location,   setLocation]   = React.useState("");
  const [bio,        setBio]        = React.useState("");
  const [department, setDepartment] = React.useState("");
  const [photoPreview, setPhotoPreview] = React.useState(null);
  const fileInputRef = React.useRef(null);
  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB limit for profile image

  // ── Preferences ───────────────────────────────────────────
  const [notifications, setNotifications] = React.useState(true);
  const [emailAlerts,   setEmailAlerts]   = React.useState(true);

  // ── Loading ───────────────────────────────────────────────
  const [pageLoading,   setPageLoading]   = React.useState(true);
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [savingPwd,     setSavingPwd]     = React.useState(false);

  // ── Validation ────────────────────────────────────────────
  const [errors,  setErrors]  = React.useState({});
  const [touched, setTouched] = React.useState({});

  // ── Password ──────────────────────────────────────────────
  const [currentPwd,    setCurrentPwd]    = React.useState("");
  const [newPwd,        setNewPwd]        = React.useState("");
  const [confirmPwd,    setConfirmPwd]    = React.useState("");
  const [showCurrent,   setShowCurrent]   = React.useState(false);
  const [showNew,       setShowNew]       = React.useState(false);
  const [showConfirm,   setShowConfirm]   = React.useState(false);
  const [pwdErrors,     setPwdErrors]     = React.useState({});
  const [pwdStrength,   setPwdStrength]   = React.useState("");

  // ── Activity ──────────────────────────────────────────────
  const [activityLogs,   setActivityLogs]   = React.useState([]);
  const [activityLoading, setActivityLoading] = React.useState(false);

  // ── Load profile on mount ─────────────────────────────────
  React.useEffect(() => {
    const load = async () => {
      setPageLoading(true);
      try {
        const data = await authAPI.getMe();
        // Fill all fields from backend
        setName(data.name         || "");
        setEmail(data.email       || "");
        setPhone(data.phone       || data.company?.phone || "");
        setLocation(data.location || data.company?.address || "");
        setBio(data.bio           || "");
        setDepartment(data.department || "");
        setPhotoPreview(data.avatar || null); // ← Load avatar from backend
        // Also update context + localStorage so refresh works
        setUser(data);
        // Ensure avatar is immediately available in header
        if (data.avatar) {
          setUser(prev => ({ ...prev, avatar: data.avatar }));
        }
      } catch (err) {
        toast({ title: "Could not load profile", description: err.message, variant: "destructive" });
      } finally {
        setPageLoading(false);
      }
    };
    load();
  }, []);

  // ── Load activity logs when Activity tab is opened ────────
  const loadActivity = async () => {
    setActivityLoading(true);
    try {
      const logs = await auditAPI.getAll();
      setActivityLogs(logs.slice(0, 10)); // latest 10
    } catch (_) {
      setActivityLogs([]); // silently fail — show empty
    } finally {
      setActivityLoading(false);
    }
  };

  // ── Validation ────────────────────────────────────────────
  const validate = (field, value) => {
    if (field === "name") {
      if (!value?.trim())       return "Full name is required";
      if (value.trim().length < 2) return "At least 2 characters";
    }
    if (field === "email") {
      if (!value?.trim())       return "Email is required";
      if (!/^[a-z0-9._-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(value))
        return "Valid email required (lowercase)";
    }
    if (field === "phone") {
      if (!value?.trim())       return "Phone is required";
      if (!/^\d{10}$/.test(value)) return "Must be exactly 10 digits";
    }
    if (field === "location"   && !value?.trim()) return "Location is required";
    if (field === "department" && !value?.trim()) return "Department is required";
    if (field === "bio") {
      if (!value?.trim())          return "Bio is required";
      if (value.trim().length < 10) return "At least 10 characters";
    }
    return "";
  };

  const handleChange = (field, value) => {
    const setters = { name: setName, email: setEmail, phone: setPhone, location: setLocation, bio: setBio, department: setDepartment };
    setters[field]?.(value);
    if (touched[field]) setErrors(p => ({ ...p, [field]: validate(field, value) }));
  };

  const handleBlur = (field) => {
    setTouched(p => ({ ...p, [field]: true }));
    const vals = { name, email, phone, location, bio, department };
    setErrors(p => ({ ...p, [field]: validate(field, vals[field]) }));
  };

  // ── SAVE PROFILE → PUT /api/auth/me ──────────────────────
  // Using /api/auth/me (not /api/users/:id) because:
  //   • It saves bio, department, location — fields only updateMe handles
  //   • Returns fresh user from DB → stored in localStorage via setUser
  //   • On refresh: RoleContext reads localStorage → profile is there
  const handleSave = async () => {
    const fields = ["name", "email", "phone", "location", "department", "bio"];
    const vals   = { name, email, phone, location, bio, department };
    const errs   = {};
    fields.forEach(f => { const e = validate(f, vals[f]); if (e) errs[f] = e; });
    if (Object.keys(errs).length) {
      setErrors(errs);
      setTouched({ name:true, email:true, phone:true, location:true, department:true, bio:true });
      toast({ title: "Please fix the errors first", variant: "destructive" });
      return;
    }

    setSavingProfile(true);
    try {
      const updated = await authAPI.updateMe({
        name, email, phone, bio, department, location,
        company: { phone, address: location },
        avatar: photoPreview, // ← Send avatar to backend
      });
      // Save updated user to context + localStorage → persists on refresh
      setUser(updated);
      // Also update the avatar in RoleContext for immediate header update
      if (updated.avatar) {
        setUser(prev => ({ ...prev, avatar: updated.avatar }));
      }
      toast({ title: "✅ Profile saved", description: "Your profile has been updated." });
    } catch (err) {
      toast({ title: "Save failed", description: err.message, variant: "destructive" });
    } finally {
      setSavingProfile(false);
    }
  };

  // ── CANCEL → reload from backend ─────────────────────────
  const handleCancel = async () => {
    try {
      const data = await authAPI.getMe();
      setName(data.name || ""); setEmail(data.email || "");
      setPhone(data.phone || data.company?.phone || "");
      setLocation(data.location || data.company?.address || "");
      setBio(data.bio || ""); setDepartment(data.department || "");
      setPhotoPreview(data.avatar || null); // ← Reset avatar from backend
      setErrors({}); setTouched({});
      toast({ title: "Changes cancelled" });
    } catch (_) {
      setErrors({}); setTouched({});
    }
  };

  // ── EXPORT profile as JSON ────────────────────────────────
  const handleExport = () => {
    const data = JSON.stringify({ name, email, phone, location, bio, department, role, avatar: photoPreview }, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url  = URL.createObjectURL(blob);
    const a    = Object.assign(document.createElement("a"), {
      href: url,
      download: `profile-${name.replace(/\s+/g,"-").toLowerCase()}.json`
    });
    document.body.appendChild(a); a.click();
    document.body.removeChild(a); URL.revokeObjectURL(url);
    toast({ title: "✅ Profile exported" });
  };

  // ── Password strength ─────────────────────────────────────
  const calcStrength = (pwd) => {
    if (!pwd) return "";
    let s = 0;
    if (pwd.length >= 8)                                    s++;
    if (/[A-Z]/.test(pwd))                                  s++;
    if (/[a-z]/.test(pwd))                                  s++;
    if (/\d/.test(pwd))                                     s++;
    if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]/.test(pwd))  s++;
    return s <= 2 ? "weak" : s <= 4 ? "medium" : "strong";
  };

  const validatePwd = (field, value) => {
    if (field === "currentPwd" && !value?.trim()) return "Current password is required";
    if (field === "newPwd") {
      if (!value?.trim())            return "New password is required";
      if (value.length < 8)          return "At least 8 characters";
      if (!/[A-Z]/.test(value))      return "At least 1 uppercase letter";
      if (!/[a-z]/.test(value))      return "At least 1 lowercase letter";
      if (!/\d/.test(value))         return "At least 1 number";
      if (!/[!@#$%^&*()_+\-=]/.test(value)) return "At least 1 special character";
    }
    if (field === "confirmPwd") {
      if (!value?.trim())            return "Confirm password is required";
      if (value !== newPwd)          return "Passwords do not match";
    }
    return "";
  };

  // ── UPDATE PASSWORD → POST /api/auth/change-password ─────
  const handleUpdatePassword = async () => {
    const errs = {};
    const ce = validatePwd("currentPwd", currentPwd);
    const ne = validatePwd("newPwd",     newPwd);
    const co = validatePwd("confirmPwd", confirmPwd);
    if (ce) errs.currentPwd = ce;
    if (ne) errs.newPwd     = ne;
    if (co) errs.confirmPwd = co;
    if (Object.keys(errs).length) {
      setPwdErrors(errs);
      toast({ title: "Please fix the password errors", variant: "destructive" });
      return;
    }
    setSavingPwd(true);
    try {
      await authAPI.changePassword(currentPwd, newPwd);
      setCurrentPwd(""); setNewPwd(""); setConfirmPwd("");
      setPwdErrors({}); setPwdStrength("");
      toast({ title: "✅ Password updated", description: "Your password has been changed." });
    } catch (err) {
      toast({ title: "Failed to update password", description: err.message, variant: "destructive" });
    } finally {
      setSavingPwd(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const initials = React.useMemo(() => {
    const parts = (name || "U").trim().split(/\s+/).filter(Boolean);
    return parts.slice(0, 2).map(p => p[0]?.toUpperCase()).join("") || "U";
  }, [name]);

  if (pageLoading) return (
    <div className="flex items-center justify-center h-64 text-muted-foreground">
      <RefreshCw className="h-5 w-5 animate-spin mr-2" /> Loading profile…
    </div>
  );

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold">Profile Settings</h1>
        <p className="text-sm text-muted-foreground">Manage your personal information, preferences, and account settings</p>
      </div>

      <Tabs defaultValue="personal" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="personal">Personal Info</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="preferences">Preferences</TabsTrigger>
          <TabsTrigger value="activity" onClick={loadActivity}>Activity</TabsTrigger>
        </TabsList>

        {/* ══ TAB 1: PERSONAL INFO ════════════════════════════ */}
        <TabsContent value="personal" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">

            {/* Basic Info */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" /> Basic Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Avatar */}
                <div className="flex items-center gap-4">
                  <div className="h-20 w-20 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-lg font-bold overflow-hidden flex-shrink-0">
                    {photoPreview
                      ? <img src={photoPreview} alt="Profile" className="h-full w-full object-cover" />
                      : initials}
                  </div>
                  <div className="space-y-2">
                    <Button size="sm" onClick={() => fileInputRef.current?.click()}>Change Photo</Button>
                    <Button size="sm" variant="outline" onClick={() => setPhotoPreview(null)}>Remove</Button>
                    <input ref={fileInputRef} type="file" accept="image/*" className="hidden"
                      onChange={e => {
                        const f = e.target.files?.[0]; if (!f) return;
                        
                        // Validate file size
                        if (f.size > MAX_FILE_SIZE) {
                          toast({
                            title: "File Too Large",
                            description: `The selected image (${formatFileSize(f.size)}) exceeds the 5MB limit. Please choose a smaller image or compress your photo.`,
                            variant: "destructive"
                          });
                          // Clear the file input
                          e.target.value = '';
                          return;
                        }
                        
                        // Validate file type
                        if (!f.type.startsWith('image/')) {
                          toast({
                            title: "Invalid File Type",
                            description: "Please select a valid image file (JPG, PNG, GIF, etc.).",
                            variant: "destructive"
                          });
                          // Clear the file input
                          e.target.value = '';
                          return;
                        }
                        
                        const r = new FileReader();
                        r.onload = () => setPhotoPreview(r.result);
                        r.readAsDataURL(f);
                      }} />
                    <p className="text-xs text-muted-foreground">
                      Maximum file size: 5MB. Supported formats: JPG, PNG, GIF, WebP.
                    </p>
                  </div>
                </div>

                {/* Name */}
                <div>
                  <Label>Full Name <span className="text-red-500">*</span></Label>
                  <Input value={name}
                    onChange={e => handleChange("name", e.target.value)}
                    onFocus={() => setErrors(p => ({...p, name: undefined}))}
                    onBlur={() => handleBlur("name")}
                    className={errors.name && touched.name ? "border-red-500" : ""} />
                  {errors.name && touched.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
                </div>

                {/* Email */}
                <div>
                  <Label>Email Address <span className="text-red-500">*</span></Label>
                  <Input value={email} type="email"
                    onChange={e => handleChange("email", e.target.value.toLowerCase())}
                    onFocus={() => setErrors(p => ({...p, email: undefined}))}
                    onBlur={() => handleBlur("email")}
                    className={errors.email && touched.email ? "border-red-500" : ""} />
                  {errors.email && touched.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
                </div>

                {/* Phone */}
                <div>
                  <Label>Phone Number <span className="text-red-500">*</span></Label>
                  <div className={`flex rounded-md border border-input bg-background focus-within:ring-2 focus-within:ring-ring ${errors.phone && touched.phone ? "border-red-500" : ""}`}>
                    <span className="flex items-center px-3 bg-muted border-r border-input text-sm">+91</span>
                    <Input value={phone} placeholder="10 digit number"
                      className="border-0 rounded-none shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
                      onChange={e => { const v = e.target.value.replace(/\D/g,""); if (v.length <= 10) handleChange("phone", v); }}
                      onFocus={() => setErrors(p => ({...p, phone: undefined}))}
                      onBlur={() => handleBlur("phone")} />
                  </div>
                  {errors.phone && touched.phone && <p className="text-red-500 text-sm mt-1">{errors.phone}</p>}
                </div>

                {/* Location */}
                <div>
                  <Label>Location <span className="text-red-500">*</span></Label>
                  <Input value={location} placeholder="City, Country"
                    onChange={e => handleChange("location", e.target.value)}
                    onFocus={() => setErrors(p => ({...p, location: undefined}))}
                    onBlur={() => handleBlur("location")}
                    className={errors.location && touched.location ? "border-red-500" : ""} />
                  {errors.location && touched.location && <p className="text-red-500 text-sm mt-1">{errors.location}</p>}
                </div>
              </CardContent>
            </Card>

            {/* Professional */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5" /> Professional Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Department <span className="text-red-500">*</span></Label>
                  <Input value={department} placeholder="e.g. Operations"
                    onChange={e => handleChange("department", e.target.value)}
                    onFocus={() => setErrors(p => ({...p, department: undefined}))}
                    onBlur={() => handleBlur("department")}
                    className={errors.department && touched.department ? "border-red-500" : ""} />
                  {errors.department && touched.department && <p className="text-red-500 text-sm mt-1">{errors.department}</p>}
                </div>

                <div>
                  <Label>Bio <span className="text-red-500">*</span></Label>
                  <textarea value={bio} placeholder="Tell us about yourself..."
                    rows={4}
                    onChange={e => handleChange("bio", e.target.value)}
                    onFocus={() => setErrors(p => ({...p, bio: undefined}))}
                    onBlur={() => handleBlur("bio")}
                    className={`flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none ${errors.bio && touched.bio ? "border-red-500" : ""}`}
                  />
                  {errors.bio && touched.bio && <p className="text-red-500 text-sm mt-1">{errors.bio}</p>}
                </div>

                {/* <div>
                  <Label>Role</Label>
                  <div className="mt-1">
                    <Badge variant="secondary">{ROLE_LABELS[role] || role || "User"}</Badge>
                  </div>
                </div> */}

                <div>
                  <Label>Member Since</Label>
                  <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                    <Calendar className="h-4 w-4" />
                    {user?.createdAt
                      ? new Date(user.createdAt).toLocaleDateString("en-US", { year:"numeric", month:"long", day:"numeric" })
                      : "—"}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Action buttons */}
          <Card>
            <CardHeader><CardTitle>Actions</CardTitle></CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                <Button onClick={handleSave} disabled={savingProfile}>
                  {savingProfile
                    ? <><RefreshCw className="h-4 w-4 mr-2 animate-spin" />Saving…</>
                    : <><Save className="h-4 w-4 mr-2" />Save Changes</>}
                </Button>
                <Button variant="outline" onClick={handleCancel} disabled={savingProfile}>
                  Cancel
                </Button>
                <Button variant="outline" onClick={handleExport}>
                  <Download className="h-4 w-4 mr-2" /> Export Profile
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ══ TAB 2: SECURITY ═════════════════════════════════ */}
        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" /> Change Password
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                { label:"Current Password", key:"currentPwd", val:currentPwd, set:setCurrentPwd, show:showCurrent, toggle:setShowCurrent },
                { label:"New Password",     key:"newPwd",     val:newPwd,     set:setNewPwd,     show:showNew,     toggle:setShowNew     },
                { label:"Confirm Password", key:"confirmPwd", val:confirmPwd, set:setConfirmPwd, show:showConfirm, toggle:setShowConfirm },
              ].map(({ label, key, val, set, show, toggle }) => (
                <div key={key}>
                  <Label>{label} <span className="text-red-500">*</span></Label>
                  <div className="relative">
                    <Input
                      type={show ? "text" : "password"}
                      value={val}
                      placeholder={`Enter ${label.toLowerCase()}`}
                      className={`pr-10 ${pwdErrors[key] ? "border-red-500" : ""}`}
                      onChange={e => {
                        set(e.target.value);
                        if (key === "newPwd") setPwdStrength(calcStrength(e.target.value));
                        setPwdErrors(p => ({ ...p, [key]: validatePwd(key, e.target.value) }));
                      }}
                    />
                    <button type="button" onClick={() => toggle(!show)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                      {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {/* Strength bar */}
                  {key === "newPwd" && pwdStrength && val && (
                    <div className="mt-2">
                      <div className="flex items-center gap-2 text-sm">
                        <span>Strength:</span>
                        <span className={pwdStrength === "weak" ? "text-red-500" : pwdStrength === "medium" ? "text-orange-500" : "text-green-500"}>
                          {pwdStrength.charAt(0).toUpperCase() + pwdStrength.slice(1)}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-gray-200 rounded mt-1">
                        <div className={`h-full rounded transition-all ${
                          pwdStrength === "weak"   ? "w-1/3 bg-red-500"   :
                          pwdStrength === "medium" ? "w-2/3 bg-orange-500" : "w-full bg-green-500"}`} />
                      </div>
                    </div>
                  )}
                  {pwdErrors[key] && <p className="text-red-500 text-sm mt-1">{pwdErrors[key]}</p>}
                </div>
              ))}

              <Button onClick={handleUpdatePassword} disabled={savingPwd}>
                {savingPwd
                  ? <><RefreshCw className="h-4 w-4 mr-2 animate-spin" />Updating…</>
                  : <><Key className="h-4 w-4 mr-2" />Update Password</>}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="h-5 w-5" /> Two-Factor Authentication
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Enable 2FA</p>
                  <p className="text-sm text-muted-foreground">Add an extra layer of security</p>
                </div>
                <Switch />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ══ TAB 3: PREFERENCES ══════════════════════════════ */}
        <TabsContent value="preferences" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" /> Notifications
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Push Notifications</p>
                  <p className="text-sm text-muted-foreground">Receive notifications in your browser</p>
                </div>
                <Switch checked={notifications} onCheckedChange={setNotifications} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Email Alerts</p>
                  <p className="text-sm text-muted-foreground">Get updates via email</p>
                </div>
                <Switch checked={emailAlerts} onCheckedChange={setEmailAlerts} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ══ TAB 4: ACTIVITY — real audit logs ═══════════════ */}
        <TabsContent value="activity" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" /> Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              {activityLoading ? (
                <div className="flex items-center justify-center py-8 text-muted-foreground">
                  <RefreshCw className="h-4 w-4 animate-spin mr-2" /> Loading activity…
                </div>
              ) : activityLogs.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No activity logs found.
                </p>
              ) : (
                <div className="space-y-3">
                  {activityLogs.map((log, i) => (
                    <div key={log._id || i}
                      className={`flex items-start justify-between py-3 ${i < activityLogs.length - 1 ? "border-b" : ""}`}>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-sm truncate">{log.action}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {log.module} · {log.ipAddress && (log.ipAddress === "::ffff:127.0.0.1" || log.ipAddress === "127.0.0.1" || log.ipAddress === "::1") ? "Local System" : log.ipAddress || "—"}
                        </p>
                      </div>
                      <span className="text-xs text-muted-foreground whitespace-nowrap ml-4">
                        {log.createdAt
                          ? new Date(log.createdAt).toLocaleString("en-IN", { day:"2-digit", month:"short", hour:"2-digit", minute:"2-digit" })
                          : "—"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-4">
                <Button variant="outline" size="sm" onClick={loadActivity} disabled={activityLoading}>
                  <RefreshCw className={`h-4 w-4 mr-2 ${activityLoading ? "animate-spin" : ""}`} />
                  Refresh
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}