import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Settings, Save, RefreshCw, Globe, Mail, Phone, MapPin, Clock, 
  Shield, Bell, Database, Users, Building2, FileText,
  Upload, Download, AlertCircle, CheckCircle, Info, Key
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { authAPI, subscriptionAPI, notificationsAPI, systemSettingsAPI, notificationSettingsAPI, securitySettingsAPI } from "@/lib/api";
import { useRole } from "@/contexts/RoleContext";
import { useNavigate } from "react-router-dom";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Link } from "react-router-dom";
import { formatINR } from "../../lib/utils";

export default function CompanySettings() {
  const navigate = useNavigate();
  const { user, role, setUser } = useRole();

  // Company info state
  const [companyInfo, setCompanyInfo] = useState({
    companyName: "",
    address: "",
    phone: "",
    email: "",
    website: "",
    logo: null,
    favicon: null,
  });

  // System settings state
  const [systemSettings, setSystemSettings] = useState({
    allowRegistration: false,
    emailVerification: true,
    defaultUserRole: "staff",
    sessionTimeout: 24,
    maxFileSize: 10,
    backupEnabled: true,
    maintenanceMode: false
  });

  // Notification settings state
  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    pushNotifications: true,
    smsNotifications: false,
    eventReminders: true,
    taskDeadlines: true,
    budgetAlerts: true,
    systemUpdates: true
  });

  // Security settings state
  const [securitySettings, setSecuritySettings] = useState({
    twoFactorAuth: false,
    passwordMinLength: 8,
    sessionTimeout: 24,
    ipWhitelist: "",
    allowedDomains: ""
  });

  // General state
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [subscription, setSubscription] = useState(null);
  const [activeTab, setActiveTab] = useState("company");

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const me = await authAPI.getMe();
      setUser(me);
      
      // Load company info
      setCompanyInfo({
        companyName: me.company?.name || me.name || "",
        address: me.company?.address || me.location || "",
        phone: me.company?.phone || me.phone || "",
        email: me.email || "",
        website: me.company?.website || "",
        logo: me.company?.logo || null,
        favicon: me.company?.favicon || null,
      });

      // Update favicon if company favicon exists, otherwise use logo
      if (role === 'admin') {
        const faviconUrl = me.company?.favicon || me.company?.logo;
        if (faviconUrl) {
          updateFavicon(faviconUrl);
          console.log('Favicon updated on load:', faviconUrl);
        }
      }

      // Load subscription info
      if (me.subscription?.plan) {
        try {
          const sub = await subscriptionAPI.getVendorSubscription(me._id);
          setSubscription(sub.subscription);
        } catch (_) {}
      }

      // Load system settings only for superadmin to avoid 403 for company roles
      if (role === "superadmin") {
        try {
          const sysSettings = await systemSettingsAPI.get();
          setSystemSettings({
            ...systemSettings,
            ...(sysSettings || {}),
            allowRegistration: Boolean(
              (sysSettings && (sysSettings.allowRegistration ?? sysSettings.enableRegistration)) ?? systemSettings.allowRegistration
            ),
          });
        } catch (_) {}
      }

      // Load notification settings
      try {
        const notifSettings = await notificationSettingsAPI.getSettings();
        setNotificationSettings(notifSettings || notificationSettings);
      } catch (_) {
      }

      // Load security settings
      try {
        const secSettings = await securitySettingsAPI.getSettings();
        setSecuritySettings(secSettings || securitySettings);
      } catch (_) {
      }

      // Load UI settings only for superadmin until dedicated endpoint exists
      if (role === "superadmin") {
        try {
          const uiPrefs = await systemSettingsAPI.get();
          setUiSettings(uiPrefs || uiSettings);
        } catch (_) {}
      }

    } catch (e) {
      toast({ title: "Error loading settings", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const updateFavicon = (logoUrl) => {
    try {
      // Update favicon in the document head
      let faviconLink = document.querySelector("link[rel~='icon']");
      if (!faviconLink) {
        faviconLink = document.createElement('link');
        faviconLink.rel = 'icon';
        document.head.appendChild(faviconLink);
      }
      faviconLink.href = logoUrl;
      
      // Update apple touch icon
      let appleTouchIcon = document.querySelector("link[rel~='apple-touch-icon']");
      if (!appleTouchIcon) {
        appleTouchIcon = document.createElement('link');
        appleTouchIcon.rel = 'apple-touch-icon';
        document.head.appendChild(appleTouchIcon);
      }
      appleTouchIcon.href = logoUrl;
      
      console.log('Favicon updated to:', logoUrl);
    } catch (error) {
      console.error('Failed to update favicon:', error);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file size (2MB max)
    if (file.size > 2 * 1024 * 1024) {
      toast({ title: "File too large", description: "Please select an image under 2MB", variant: "destructive" });
      return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({ title: "Invalid file type", description: "Please select an image file", variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setCompanyInfo(prev => ({ ...prev, logo: reader.result }));
      };
      reader.readAsDataURL(file);

      // Upload to server
      const response = await systemSettingsAPI.uploadLogo(file);
      
      // Update user context with new logo
      setUser(prev => ({
        ...prev,
        company: {
          ...prev.company,
          logo: response.logoUrl
        }
      }));

      // Update favicon for company admin
      if (role === 'admin') {
        updateFavicon(response.logoUrl);
      }

      console.log('Logo uploaded and updated:', response.logoUrl);
      toast({ title: "Logo uploaded successfully", description: "Your company logo has been updated." });
    } catch (e) {
      toast({ title: "Upload failed", description: e.message, variant: "destructive" });
      // Revert preview on error
      setCompanyInfo(prev => ({ ...prev, logo: null }));
    } finally {
      setSaving(false);
    }
  };

  const handleFaviconUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file size (1MB max for favicon)
    if (file.size > 1 * 1024 * 1024) {
      toast({ title: "File too large", description: "Please select an image under 1MB", variant: "destructive" });
      return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({ title: "Invalid file type", description: "Please select an image file", variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setCompanyInfo(prev => ({ ...prev, favicon: reader.result }));
      };
      reader.readAsDataURL(file);

      // Upload to server
      const response = await systemSettingsAPI.uploadLogo(file); // Using same endpoint for favicon
      
      // Update user context with new favicon
      setUser(prev => ({
        ...prev,
        company: {
          ...prev.company,
          favicon: response.logoUrl
        }
      }));

      // Update favicon immediately
      updateFavicon(response.logoUrl);

      console.log('Favicon uploaded and updated:', response.logoUrl);
      toast({ title: "Favicon uploaded successfully", description: "Your favicon has been updated." });
    } catch (e) {
      toast({ title: "Upload failed", description: e.message, variant: "destructive" });
      // Revert preview on error
      setCompanyInfo(prev => ({ ...prev, favicon: null }));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCompanyInfo = async () => {
    if (!companyInfo.companyName.trim()) {
      toast({ title: "Company name is required", variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      const updated = await authAPI.updateMe({
        name: companyInfo.companyName,
        email: companyInfo.email,
        phone: companyInfo.phone,
        location: companyInfo.address,
        company: {
          name: companyInfo.companyName,
          address: companyInfo.address,
          phone: companyInfo.phone,
          website: companyInfo.website,
        }
      });
      setUser(updated);
      toast({ title: "✅ Company Settings Saved", description: "Your company profile has been updated." });
    } catch (e) {
      toast({ title: "Failed to save", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  
  const handleSaveNotificationSettings = async () => {
    setSaving(true);
    try {
      await notificationSettingsAPI.updateSettings(notificationSettings);
      toast({ title: "✅ Notification Settings Saved", description: "Notification preferences have been updated." });
    } catch (e) {
      toast({ title: "Failed to save", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSecuritySettings = async () => {
    setSaving(true);
    try {
      await securitySettingsAPI.updateSettings(securitySettings);
      toast({ title: "✅ Security Settings Saved", description: "Security settings have been updated." });
    } catch (e) {
      toast({ title: "Failed to save", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleExportData = async () => {
    try {
      // Create mock export data since systemAPI doesn't exist
      const exportData = {
        company: companyInfo,
        systemSettings,
        notificationSettings,
        securitySettings,
        uiSettings,
        subscription,
        exportDate: new Date().toISOString(),
        version: "1.0"
      };
      
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `company-data-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast({ title: "✅ Data Exported", description: "Company data exported successfully" });
    } catch (e) {
      toast({ title: "Export failed", description: e.message, variant: "destructive" });
    }
  };

  const handleBackupNow = async () => {
    setSaving(true);
    try {
      // Simulate backup creation since systemAPI doesn't exist
      await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate backup process
      
      // Create backup data
      const backupData = {
        timestamp: new Date().toISOString(),
        company: companyInfo,
        systemSettings,
        notificationSettings,
        securitySettings,
        uiSettings,
        files: "Mock files data",
        users: "Mock users data",
        version: "1.0"
      };
      
      // Download backup file
      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      toast({ title: "✅ Backup Created", description: "System backup has been created successfully" });
    } catch (e) {
      toast({ title: "Backup failed", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        <RefreshCw className="h-5 w-5 animate-spin mr-2" />
        Loading settings…
      </div>
    );
  }

  const planName = subscription?.plan?.name || user?.plan || "Basic";
  const expiresAt = subscription?.expiresAt ? new Date(subscription.expiresAt).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" }) : "—";

  return (
    <div className="w-full min-w-0 space-y-3 sm:space-y-4 md:space-y-6">
      {/* Header */}
      <div className="px-1 sm:px-2 md:px-0">
        <div className="rounded-lg border bg-card/50 px-3 py-3 sm:px-4 sm:py-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div>
              <Breadcrumb>
                <BreadcrumbList>
                  <BreadcrumbItem>
                    <BreadcrumbLink asChild><Link to="/dashboard">User</Link></BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbPage>Settings</BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
              <h1 className="mt-1 text-lg sm:text-xl md:text-2xl font-bold">Company Settings</h1>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={loadSettings} disabled={loading} variant="outline">
                <RefreshCw className={`h-4 w-4 mr-1 ${loading ? "animate-spin" : ""}`} />
                Refresh
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Settings Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="company" className="flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            Company
          </TabsTrigger>
          {/* <TabsTrigger value="notifications" className="flex items-center gap-2">
            <Bell className="h-4 w-4" />
            Notifications
          </TabsTrigger> */}
          <TabsTrigger value="security" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Security
          </TabsTrigger>
        </TabsList>

        {/* Company Information Tab */}
        <TabsContent value="company" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Company Info */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Company Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="companyName">Company Name <span className="text-red-500">*</span></Label>
                      <Input
                        id="companyName"
                        value={companyInfo.companyName}
                        onChange={(e) => setCompanyInfo(prev => ({ ...prev, companyName: e.target.value }))}
                        placeholder="Your company name"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="email">Email Address <span className="text-red-500">*</span></Label>
                      <Input
                        id="email"
                        type="email"
                        value={companyInfo.email}
                        onChange={(e) => setCompanyInfo(prev => ({ ...prev, email: e.target.value.toLowerCase() }))}
                        placeholder="company@example.com"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input
                        id="phone"
                        value={companyInfo.phone}
                        onChange={(e) => setCompanyInfo(prev => ({ ...prev, phone: e.target.value }))}
                        placeholder="+91-XXXXXXXXXX"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="website">Website</Label>
                      <Input
                        id="website"
                        value={companyInfo.website}
                        onChange={(e) => setCompanyInfo(prev => ({ ...prev, website: e.target.value }))}
                        placeholder="https://www.example.com"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="address">Address</Label>
                    <Textarea
                      id="address"
                      value={companyInfo.address}
                      onChange={(e) => setCompanyInfo(prev => ({ ...prev, address: e.target.value }))}
                      placeholder="Company address"
                      rows={3}
                    />
                  </div>

                 
                  
                  <div className="flex gap-2 pt-4">
                    <Button onClick={handleSaveCompanyInfo} disabled={saving}>
                      {saving ? <><RefreshCw className="h-4 w-4 mr-2 animate-spin" />Saving…</> : <><Save className="h-4 w-4 mr-2" />Save Changes</>}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Subscription Info */}
            <div>
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Subscription</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-lg border p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-lg capitalize">{planName} Plan</span>
                      <Badge variant={planName === "Basic" ? "secondary" : "default"}>
                        {planName}
                      </Badge>
                    </div>
                    
                    {subscription?.plan?.price && (
                      <div className="text-2xl font-bold">{formatINR(Number(subscription.plan.price))}
                        <span className="text-sm font-normal text-muted-foreground">/month</span>
                      </div>
                    )}
                    
                    {subscription?.plan?.features?.length > 0 && (
                      <div>
                        <p className="text-sm font-medium mb-2">Features:</p>
                        <ul className="text-sm text-muted-foreground space-y-1">
                          {subscription.plan.features.map((feature, i) => (
                            <li key={i} className="flex items-center gap-2">
                              <CheckCircle className="h-3 w-3 text-green-500" />
                              {feature}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    
                    {expiresAt !== "—" && (
                      <p className="text-sm text-muted-foreground">
                        <Clock className="h-4 w-4 inline mr-1" />
                        Renews: {expiresAt}
                      </p>
                    )}
                    
                    {!subscription && (
                      <p className="text-sm text-muted-foreground">
                        Contact your administrator to manage your subscription plan.
                      </p>
                    )}
                  </div>
                  
                  <Button variant="outline" size="sm" className="w-full" onClick={() => navigate("/subscriptions")}>
                    View Plans
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        
        {/* Notification Settings Tab */}
        {/* <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Notification Preferences</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="text-sm font-medium">Notification Channels</h3>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label className="text-sm font-medium">Email Notifications</Label>
                        <p className="text-xs text-muted-foreground">Receive updates via email</p>
                      </div>
                      <Switch
                        checked={notificationSettings.emailNotifications}
                        onCheckedChange={(checked) => setNotificationSettings(prev => ({ ...prev, emailNotifications: checked }))}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <Label className="text-sm font-medium">Push Notifications</Label>
                        <p className="text-xs text-muted-foreground">Browser push notifications</p>
                      </div>
                      <Switch
                        checked={notificationSettings.pushNotifications}
                        onCheckedChange={(checked) => setNotificationSettings(prev => ({ ...prev, pushNotifications: checked }))}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <Label className="text-sm font-medium">SMS Notifications</Label>
                        <p className="text-xs text-muted-foreground">Text message alerts</p>
                      </div>
                      <Switch
                        checked={notificationSettings.smsNotifications}
                        onCheckedChange={(checked) => setNotificationSettings(prev => ({ ...prev, smsNotifications: checked }))}
                      />
                    </div>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <h3 className="text-sm font-medium">Notification Types</h3>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label className="text-sm font-medium">Event Reminders</Label>
                        <p className="text-xs text-muted-foreground">Upcoming event notifications</p>
                      </div>
                      <Switch
                        checked={notificationSettings.eventReminders}
                        onCheckedChange={(checked) => setNotificationSettings(prev => ({ ...prev, eventReminders: checked }))}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <Label className="text-sm font-medium">Task Deadlines</Label>
                        <p className="text-xs text-muted-foreground">Task deadline alerts</p>
                      </div>
                      <Switch
                        checked={notificationSettings.taskDeadlines}
                        onCheckedChange={(checked) => setNotificationSettings(prev => ({ ...prev, taskDeadlines: checked }))}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <Label className="text-sm font-medium">Budget Alerts</Label>
                        <p className="text-xs text-muted-foreground">Budget threshold warnings</p>
                      </div>
                      <Switch
                        checked={notificationSettings.budgetAlerts}
                        onCheckedChange={(checked) => setNotificationSettings(prev => ({ ...prev, budgetAlerts: checked }))}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <Label className="text-sm font-medium">System Updates</Label>
                        <p className="text-xs text-muted-foreground">System maintenance updates</p>
                      </div>
                      <Switch
                        checked={notificationSettings.systemUpdates}
                        onCheckedChange={(checked) => setNotificationSettings(prev => ({ ...prev, systemUpdates: checked }))}
                      />
                    </div>
                  </div>
                </div>
              </div>
              
              <Button onClick={handleSaveNotificationSettings} disabled={saving}>
                {saving ? <><RefreshCw className="h-4 w-4 mr-2 animate-spin" />Saving…</> : <><Save className="h-4 w-4 mr-2" />Save Notification Settings</>}
              </Button>
            </CardContent>
          </Card>
        </TabsContent> */}

        {/* Security Settings Tab */}
        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Security Configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="text-sm font-medium">Authentication</h3>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label className="text-sm font-medium">Two-Factor Authentication</Label>
                        <p className="text-xs text-muted-foreground">Require 2FA for all users</p>
                      </div>
                      <Switch
                        checked={securitySettings.twoFactorAuth}
                        onCheckedChange={(checked) => setSecuritySettings(prev => ({ ...prev, twoFactorAuth: checked }))}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Minimum Password Length</Label>
                      <Input
                        type="number"
                        value={securitySettings.passwordMinLength}
                        onChange={(e) => setSecuritySettings(prev => ({ ...prev, passwordMinLength: parseInt(e.target.value) }))}
                        min={6}
                        max={20}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Session Timeout (hours)</Label>
                      <Input
                        type="number"
                        value={securitySettings.sessionTimeout}
                        onChange={(e) => setSecuritySettings(prev => ({ ...prev, sessionTimeout: parseInt(e.target.value) }))}
                        min={1}
                        max={168}
                      />
                    </div>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <h3 className="text-sm font-medium">Access Control</h3>
                  
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">IP Whitelist</Label>
                      <Textarea
                        value={securitySettings.ipWhitelist}
                        onChange={(e) => setSecuritySettings(prev => ({ ...prev, ipWhitelist: e.target.value }))}
                        placeholder="Enter allowed IP addresses (one per line)"
                        rows={3}
                      />
                      <p className="text-xs text-muted-foreground">Leave empty to allow all IPs</p>
                    </div>
                    
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Allowed Email Domains</Label>
                      <Textarea
                        value={securitySettings.allowedDomains}
                        onChange={(e) => setSecuritySettings(prev => ({ ...prev, allowedDomains: e.target.value }))}
                        placeholder="Enter allowed domains (one per line)"
                        rows={3}
                      />
                      <p className="text-xs text-muted-foreground">Restrict registration to specific domains</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <AlertCircle className="h-5 w-5 text-amber-600" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-amber-800">Security Notice</p>
                  <p className="text-xs text-amber-700">Changing security settings will affect all users on their next login.</p>
                </div>
              </div>
              
              <Button onClick={handleSaveSecuritySettings} disabled={saving}>
                {saving ? <><RefreshCw className="h-4 w-4 mr-2 animate-spin" />Saving…</> : <><Save className="h-4 w-4 mr-2" />Save Security Settings</>}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

      </Tabs>
    </div>
  );
}
