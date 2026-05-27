import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/hooks/use-toast";
import { Save, RefreshCw } from "lucide-react";
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink,
  BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Link } from "react-router-dom";
import { systemSettingsAPI } from "@/lib/api";

const DEFAULT = {
  platformName: "Event Management Platform",
  timezone: "Asia/Kolkata",
  emailSmtp: { host: "smtp.gmail.com", port: 587, username: "", password: "", encryption: "tls" },
  paymentGateway: { provider: "stripe", publicKey: "", secretKey: "", webhookSecret: "", testMode: true },
  enableRegistration: true,
  maintenanceMode: false,
  emailNotifications: true,
  smsNotifications: false,
};

export default function SystemSettings() {
  const [settings, setSettings] = useState(DEFAULT);
  const [loading,  setLoading]  = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // ── Load settings from backend on mount ──────────────────────
  useEffect(() => {
    const fetchSettings = async () => {
      setLoading(true);
      try {
        const data = await systemSettingsAPI.get();
        setSettings(prev => ({
          ...prev,
          platformName:       data.platformName       ?? prev.platformName,
          timezone:           data.timezone           ?? prev.timezone,
          enableRegistration: data.enableRegistration ?? prev.enableRegistration,
          maintenanceMode:    data.maintenanceMode    ?? prev.maintenanceMode,
          emailNotifications: data.emailNotifications ?? prev.emailNotifications,
          smsNotifications:   data.smsNotifications   ?? prev.smsNotifications,
          emailSmtp: {
            host:       data.emailSmtp?.host       ?? prev.emailSmtp.host,
            port:       data.emailSmtp?.port       ?? prev.emailSmtp.port,
            username:   data.emailSmtp?.username   ?? prev.emailSmtp.username,
            password:   data.emailSmtp?.password   ?? "",
            encryption: data.emailSmtp?.encryption ?? prev.emailSmtp.encryption,
          },
          paymentGateway: {
            provider:      data.paymentGateway?.provider      ?? prev.paymentGateway.provider,
            publicKey:     data.paymentGateway?.publicKey     ?? "",
            secretKey:     data.paymentGateway?.secretKey     ?? "",
            webhookSecret: data.paymentGateway?.webhookSecret ?? "",
            testMode:      data.paymentGateway?.testMode      ?? true,
          },
        }));
      } catch (err) {
        toast({ title: "Could not load settings", description: err.message, variant: "destructive" });
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  // ── Save ──────────────────────────────────────────────────────
  const handleSaveChanges = async () => {
    setIsSaving(true);
    try {
      await systemSettingsAPI.save({
        platformName:       settings.platformName,
        timezone:           settings.timezone,
        emailSmtp:          settings.emailSmtp,
        paymentGateway:     settings.paymentGateway,
        enableRegistration: settings.enableRegistration,
        maintenanceMode:    settings.maintenanceMode,
        emailNotifications: settings.emailNotifications,
        smsNotifications:   settings.smsNotifications,
      });
      toast({ title: "✅ Settings Saved", description: "System settings updated successfully." });
    } catch (err) {
      toast({ title: "Failed to save", description: err.message, variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const set    = (field, value)                => setSettings(p => ({ ...p, [field]: value }));
  const setNested = (parent, field, value)     => setSettings(p => ({ ...p, [parent]: { ...p[parent], [field]: value } }));

  if (loading) return (
    <div className="flex items-center justify-center h-64 text-muted-foreground">
      <RefreshCw className="h-5 w-5 animate-spin mr-2" /> Loading settings…
    </div>
  );

  return (
    <div className="w-full min-w-0 space-y-3 sm:space-y-4 md:space-y-6">

      {/* Header */}
      <div className="px-1 sm:px-2 md:px-0">
        <div className="rounded-lg border bg-card/50 px-3 py-3 sm:px-4 sm:py-4">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild><Link to="/super-admin">Super Admin</Link></BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem><BreadcrumbPage>System Settings</BreadcrumbPage></BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <h1 className="mt-1 text-lg sm:text-xl md:text-2xl font-bold">System Settings</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Platform Settings */}
        <Card>
          <CardHeader><CardTitle className="text-base">Platform Settings</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Platform Name</Label>
              <Input
                value={settings.platformName}
                onChange={(e) => set("platformName", e.target.value)}
                placeholder="Enter platform name"
              />
            </div>

            <div className="space-y-2">
              <Label>Timezone</Label>
              <select
                value={settings.timezone}
                onChange={(e) => set("timezone", e.target.value)}
                className="w-full px-3 py-2 border border-input bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="UTC">UTC</option>
                <option value="Asia/Kolkata">Asia/Kolkata (GMT+5:30)</option>
                <option value="Asia/Dubai">Asia/Dubai (GMT+4:00)</option>
                <option value="Europe/London">Europe/London (GMT+0:00)</option>
                <option value="America/New_York">America/New York (GMT-5:00)</option>
                <option value="America/Los_Angeles">America/Los Angeles (GMT-8:00)</option>
                <option value="Australia/Sydney">Australia/Sydney (GMT+10:00)</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Email SMTP */}
        <Card>
          <CardHeader><CardTitle className="text-base">Email SMTP Settings</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>SMTP Host</Label>
                <Input value={settings.emailSmtp.host}
                  onChange={(e) => setNested("emailSmtp", "host", e.target.value)}
                  placeholder="smtp.gmail.com" />
              </div>
              <div className="space-y-2">
                <Label>Port</Label>
                <Input type="number" value={settings.emailSmtp.port}
                  onChange={(e) => setNested("emailSmtp", "port", parseInt(e.target.value) || 0)}
                  placeholder="587" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Username</Label>
              <Input value={settings.emailSmtp.username}
                onChange={(e) => setNested("emailSmtp", "username", e.target.value)}
                placeholder="noreply@example.com" />
            </div>
            <div className="space-y-2">
              <Label>Password</Label>
              <Input type="password" value={settings.emailSmtp.password}
                onChange={(e) => setNested("emailSmtp", "password", e.target.value)}
                placeholder="Enter SMTP password" />
            </div>
            <div className="space-y-2">
              <Label>Encryption</Label>
              <select value={settings.emailSmtp.encryption}
                onChange={(e) => setNested("emailSmtp", "encryption", e.target.value)}
                className="w-full px-3 py-2 border border-input bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring">
                <option value="none">None</option>
                <option value="ssl">SSL</option>
                <option value="tls">TLS</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Payment Gateway */}
        {/* <Card>
          <CardHeader><CardTitle className="text-base">Payment Gateway Settings</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Payment Provider</Label>
              <select value={settings.paymentGateway.provider}
                onChange={(e) => setNested("paymentGateway", "provider", e.target.value)}
                className="w-full px-3 py-2 border border-input bg-background text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-ring">
                <option value="stripe">Stripe</option>
                <option value="paypal">PayPal</option>
                <option value="razorpay">Razorpay</option>
                <option value="payu">PayU</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label>Public Key</Label>
              <Input value={settings.paymentGateway.publicKey}
                onChange={(e) => setNested("paymentGateway", "publicKey", e.target.value)}
                placeholder="Enter public key" />
            </div>
            <div className="space-y-2">
              <Label>Secret Key</Label>
              <Input type="password" value={settings.paymentGateway.secretKey}
                onChange={(e) => setNested("paymentGateway", "secretKey", e.target.value)}
                placeholder="Enter secret key" />
            </div>
            <div className="space-y-2">
              <Label>Webhook Secret</Label>
              <Input type="password" value={settings.paymentGateway.webhookSecret}
                onChange={(e) => setNested("paymentGateway", "webhookSecret", e.target.value)}
                placeholder="Enter webhook secret" />
            </div>
            <div className="flex items-center justify-between">
              <Label>Test Mode</Label>
              <Switch
                checked={settings.paymentGateway.testMode}
                onCheckedChange={(v) => setNested("paymentGateway", "testMode", v)}
              />
            </div>
          </CardContent>
        </Card> */}

        {/* Feature Toggles */}
        <Card>
          <CardHeader><CardTitle className="text-base">Features</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Enable Registration</Label>
                <p className="text-xs text-muted-foreground mt-0.5">Allow new users to register</p>
              </div>
              <Switch checked={settings.enableRegistration}
                onCheckedChange={(v) => set("enableRegistration", v)} />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Maintenance Mode</Label>
                <p className="text-xs text-muted-foreground mt-0.5">Show maintenance page to users</p>
              </div>
              <Switch checked={settings.maintenanceMode}
                onCheckedChange={(v) => set("maintenanceMode", v)} />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Email Notifications</Label>
                <p className="text-xs text-muted-foreground mt-0.5">Send system emails</p>
              </div>
              <Switch checked={settings.emailNotifications}
                onCheckedChange={(v) => set("emailNotifications", v)} />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>SMS Notifications</Label>
                <p className="text-xs text-muted-foreground mt-0.5">Send SMS alerts</p>
              </div>
              <Switch checked={settings.smsNotifications}
                onCheckedChange={(v) => set("smsNotifications", v)} />
            </div>

            <div className="pt-4 border-t">
              <Button size="sm" onClick={handleSaveChanges} disabled={isSaving} className="w-full">
                {isSaving ? (
                  <><RefreshCw className="h-4 w-4 mr-2 animate-spin" /> Saving…</>
                ) : (
                  <><Save className="h-4 w-4 mr-2" /> Save Changes</>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}