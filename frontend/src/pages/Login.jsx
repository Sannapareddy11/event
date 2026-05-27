import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useRole, ROLE_PATHS } from "@/contexts/RoleContext";
import { authAPI } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AppFooter } from "@/components/layout/AppFooter";
import { Eye, EyeOff } from "lucide-react";

export default function Login() {
  const { setRole, setUser } = useRole();
  const navigate = useNavigate();
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState("");
  const [showPwd,  setShowPwd]  = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotError, setForgotError] = useState("");
  const [forgotSuccess, setForgotSuccess] = useState("");
  const [forgotSending, setForgotSending] = useState(false);

  // OTP reset flow (step 1 send code, step 2 set new password)
  const [forgotStep, setForgotStep] = useState(1);
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otpDev, setOtpDev] = useState("");

  // Field-specific errors
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    const root = document.getElementById("root");
    root?.classList.add("login-page");
    return () => root?.classList.remove("login-page");
  }, []);

  const validateEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  const validateOtp = (value) => /^\d{6}$/.test(value);
  const validateNewPassword = (pwd) => {
    if (!pwd) return "Password is required";
    if (pwd.length < 8) return "Password must be at least 8 characters";
    if (!/[A-Z]/.test(pwd)) return "Password must contain at least one uppercase letter";
    if (!/[0-9]/.test(pwd)) return "Password must contain at least one number";
    return "";
  };

  const handleEmailBlur = () => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail) {
      setEmailError("Email is required");
    } else if (!validateEmail(trimmedEmail)) {
      setEmailError("Please enter a valid email address (e.g., user@example.com)");
    } else {
      setEmailError("");
    }
  };

  const handlePasswordBlur = () => {
    if (!password) {
      setPasswordError("Password is required");
    } else {
      setPasswordError("");
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setEmailError("");
    setPasswordError("");

    const trimmedEmail = email.trim().toLowerCase();
    let hasError = false;

    if (!trimmedEmail) {
      setEmailError("Email is required");
      hasError = true;
    } else if (!validateEmail(trimmedEmail)) {
      setEmailError("Please enter a valid email address (e.g., user@example.com)");
      hasError = true;
    }

    if (!password) {
      setPasswordError("Password is required");
      hasError = true;
    }

    if (hasError) return;

    setLoading(true);
    try {
      const data = await authAPI.login(trimmedEmail, password);
      localStorage.setItem("token", data.token);
      setUser(data.user);
      setRole(data.user.role);
      navigate(ROLE_PATHS[data.user.role] || "/dashboard");
    } catch (err) {
      setError(err.message || "Invalid email or password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-muted/30 p-4">
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl overflow-hidden">
            <img src="/Ultrakey_fav.png" alt="Ultrakey Logo" className="h-full w-full object-cover" />
          </div>
          <h1 className="text-2xl font-bold">Ultrakey It</h1>
          <p className="text-muted-foreground text-sm">Multi-Tenant Event Management Platform</p>
        </div>
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-lg text-center">Sign In</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-5">
              {error && (
                <div className="rounded-md bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive">{error}</div>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={e => { setEmail(e.target.value); setEmailError(""); }}
                  onBlur={handleEmailBlur}
                  placeholder="Enter Mail ID"
                  autoComplete="email"
                  className={emailError ? "border-destructive" : ""}
                  aria-invalid={!!emailError}
                  aria-describedby={emailError ? "email-error" : undefined}
                />
                {emailError && (
                  <p id="email-error" className="text-xs text-destructive mt-1">{emailError}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPwd ? "text" : "password"}
                    value={password}
                    onChange={e => { setPassword(e.target.value); setPasswordError(""); }}
                    onBlur={handlePasswordBlur}
                    placeholder="••••••••"
                    className={`pr-10 ${passwordError ? "border-destructive" : ""}`}
                    autoComplete="current-password"                    
                    aria-invalid={!!passwordError}
                    aria-describedby={passwordError ? "password-error" : undefined}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd(!showPwd)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {passwordError && (
                  <p id="password-error" className="text-xs text-destructive mt-1">{passwordError}</p>
                )}
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span />
                <Link
                  to="/forgot-password"
                  className="text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Signing in…" : "Sign In"}
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                New company?{" "}
                <Link to="/signup" className="font-medium text-primary hover:underline">sign up</Link>
              </p>
              <p className="text-center text-sm text-muted-foreground">
                Individual user?{" "}
                <Link to="/user-signup" className="font-medium text-primary hover:underline">sign up</Link>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
      <AppFooter />

      {/* Forgot Password inline modal */}
      {showForgot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="bg-background rounded-lg shadow-lg w-full max-w-md border">
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <h2 className="text-sm font-semibold">Forgot Password</h2>
              <button
                type="button"
                onClick={() => {
                  setShowForgot(false);
                  setForgotError("");
                  setForgotSuccess("");
                  setForgotSending(false);
                  setForgotStep(1);
                  setOtp("");
                  setNewPassword("");
                  setConfirmPassword("");
                  setOtpDev("");
                  setError("");
                  setEmailError("");
                  setPasswordError("");
                }}
                className="text-muted-foreground hover:text-foreground"
              >
                ✕
              </button>
            </div>
            <form
              className="px-4 py-3 space-y-3"
              onSubmit={async (e) => {
                e.preventDefault();
                setForgotError("");
                setForgotSuccess("");

                // Step 1: send OTP
                if (forgotStep === 1) {
                  const value = forgotEmail.trim().toLowerCase();
                  if (!value) { setForgotError("Please enter your registered email address"); return; }
                  if (!validateEmail(value)) { setForgotError("Please enter a valid email address (e.g., user@example.com)"); return; }
                  setForgotSending(true);
                  try {
                    const resp = await authAPI.forgotPassword(value);
                    // If SMTP is not configured, backend returns token (dev-mode). We show it so you can test.
                    setOtpDev(resp?.token ? String(resp.token) : "");
                    setForgotStep(2);
                  } catch (err) {
                    setForgotError(err.message || "Unable to send reset code. Please check if the email is registered.");
                  } finally {
                    setForgotSending(false);
                  }
                  return;
                }

                // Step 2: verify OTP + update password
                if (forgotStep === 2) {
                  const otpVal = otp.trim();
                  if (!validateOtp(otpVal)) { setForgotError("Please enter the 6-digit verification code sent to your email"); return; }

                  const pwdErr = validateNewPassword(newPassword);
                  if (pwdErr) { setForgotError(pwdErr); return; }
                  if (newPassword !== confirmPassword) { setForgotError("New password and confirm password do not match"); return; }

                  setForgotSending(true);
                  try {
                    await authAPI.resetPassword(otpVal, newPassword);
                    setForgotSuccess("Password updated successfully. You can now sign in with your new password.");
                    setTimeout(() => setShowForgot(false), 1500);
                    // reset local step state for next time
                    setForgotStep(1);
                    setOtp("");
                    setNewPassword("");
                    setConfirmPassword("");
                    setOtpDev("");
                  } catch (err) {
                    setForgotError(err.message || "Unable to reset password. The verification code may be invalid or expired. Please try again.");
                  } finally {
                    setForgotSending(false);
                  }
                }
              }}
            >
              {forgotError && (
                <div className="rounded-md bg-destructive/10 border border-destructive/20 px-3 py-2 text-xs text-destructive">
                  {forgotError}
                </div>
              )}
              {forgotSuccess && (
                <div className="rounded-md bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-700">
                  {forgotSuccess}
                </div>
              )}

              {/* Step 1 */}
              {forgotStep === 1 && (
                <div className="space-y-1.5">
                  <Label className="text-xs">Registered Email</Label>
                  <Input
                    type="email"
                    value={forgotEmail}
                    onChange={e => setForgotEmail(e.target.value)}
                    placeholder="Enter Your Mail ID"
                    autoComplete="email"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    We’ll send a 6-digit reset code to this email if it exists.
                  </p>
                </div>
              )}

              {/* Step 2 */}
              {forgotStep === 2 && (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Enter 6-digit Code</Label>
                    <Input
                      value={otp}
                      onChange={e => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="123456"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                    />
                    {otpDev ? (
                      <p className="text-[11px] text-muted-foreground">
                        Dev OTP (from API): <span className="font-mono">{otpDev}</span>
                      </p>
                    ) : (
                      <p className="text-[11px] text-muted-foreground">
                        Code expires soon. Please enter it quickly.
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">New Password</Label>
                    <Input
                      type="password"
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      autoComplete="new-password"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Confirm Password</Label>
                    <Input
                      type="password"
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      autoComplete="new-password"
                    />
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-1">
                {forgotStep === 1 ? (
                  <Button type="submit" size="sm" className="flex-1" disabled={forgotSending}>
                    {forgotSending ? "Sending…" : "Send Code"}
                  </Button>
                ) : (
                  <Button type="submit" size="sm" className="flex-1" disabled={forgotSending}>
                    {forgotSending ? "Updating…" : "Update Password"}
                  </Button>
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    setShowForgot(false);
                    setForgotError("");
                    setForgotSuccess("");
                    setForgotStep(1);
                    setOtp("");
                    setNewPassword("");
                    setConfirmPassword("");
                    setOtpDev("");
                    setError("");
                    setEmailError("");
                    setPasswordError("");
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
