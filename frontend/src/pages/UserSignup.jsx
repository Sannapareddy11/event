import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useRole, ROLE_PATHS } from "@/contexts/RoleContext";
import { authAPI } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AppFooter } from "@/components/layout/AppFooter";
import { Eye, EyeOff } from "lucide-react";

export default function UserSignup() {
  const { setRole, setUser } = useRole();
  const navigate = useNavigate();

  const [form, setForm] = useState({ 
    firstName: "", 
    lastName: "", 
    email: "", 
    password: "", 
    confirmPassword: "" 
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const validate = () => {
    const e = {};
    
    if (!form.firstName.trim()) e.firstName = "First name is required";
    else if (form.firstName.trim().length < 2) e.firstName = "First name must be at least 2 characters";

    if (!form.lastName.trim()) e.lastName = "Last name is required";
    else if (form.lastName.trim().length < 2) e.lastName = "Last name must be at least 2 characters";

    if (!form.email.trim()) e.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Enter a valid email address";

    if (!form.password) e.password = "Password is required";
    else if (form.password.length < 8) e.password = "At least 8 characters";
    else if (!/[A-Z]/.test(form.password)) e.password = "At least one uppercase letter";
    else if (!/[0-9]/.test(form.password)) e.password = "At least one number";

    if (!form.confirmPassword) e.confirmPassword = "Please confirm your password";
    else if (form.password !== form.confirmPassword) e.confirmPassword = "Passwords do not match";

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (field, value) => {
    setForm(p => ({ ...p, [field]: value }));
    setErrors(p => ({ ...p, [field]: "" }));
    setServerError("");
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    setServerError("");
    try {
      const fullName = `${form.firstName.trim()} ${form.lastName.trim()}`;
      // Register as individual user
      await authAPI.register(fullName, form.email.trim().toLowerCase(), form.password, "individual");
      // Auto-login after signup
      const data = await authAPI.login(form.email.trim().toLowerCase(), form.password);
      localStorage.setItem("token", data.token);
      setUser(data.user);
      setRole(data.user.role);
      navigate(ROLE_PATHS[data.user.role] || "/dashboard");
    } catch (err) {
      setServerError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-muted/30 p-4">
      <div className="w-full max-w-lg space-y-6">
        {/* Logo + title */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl overflow-hidden">
            <img src="/Ultrakey_fav.png" alt="Ultrakey Logo" className="h-full w-full object-cover" />
          </div>
          <h1 className="text-2xl font-bold">Ultrakey It</h1>
          <p className="text-muted-foreground text-sm">Create your individual account</p>
        </div>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Sign Up as Individual</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSignup} className="space-y-4">
              {serverError && (
                <div className="rounded-md bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive">
                  {serverError}
                </div>
              )}

              {/* First Name */}
              <div className="space-y-2">
                <Label>First Name <span className="text-red-500">*</span></Label>
                <Input
                  value={form.firstName}
                  onChange={e => handleChange("firstName", e.target.value)}
                  placeholder="Enter your first name"
                  className={errors.firstName ? "border-red-500" : ""}
                />
                {errors.firstName && <p className="text-xs text-red-500">{errors.firstName}</p>}
              </div>

              {/* Last Name */}
              <div className="space-y-2">
                <Label>Last Name <span className="text-red-500">*</span></Label>
                <Input
                  value={form.lastName}
                  onChange={e => handleChange("lastName", e.target.value)}
                  placeholder="Enter your last name"
                  className={errors.lastName ? "border-red-500" : ""}
                />
                {errors.lastName && <p className="text-xs text-red-500">{errors.lastName}</p>}
              </div>

              {/* Email */}
              <div className="space-y-2">
                <Label>Email Address <span className="text-red-500">*</span></Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={e => handleChange("email", e.target.value.toLowerCase())}
                  placeholder="Enter your Mail ID"
                  className={errors.email ? "border-red-500" : ""}
                />
                {errors.email && <p className="text-xs text-red-500">{errors.email}</p>}
              </div>

              {/* Password */}
              <div className="space-y-2">
                <Label>Password <span className="text-red-500">*</span></Label>
                <div className="relative">
                  <Input
                    type={showPwd ? "text" : "password"}
                    value={form.password}
                    onChange={e => handleChange("password", e.target.value)}
                    placeholder="Min 8 chars, 1 uppercase, 1 number"
                    className={`pr-10 ${errors.password ? "border-red-500" : ""}`}
                  />
                  <button type="button" onClick={() => setShowPwd(!showPwd)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && <p className="text-xs text-red-500">{errors.password}</p>}
              </div>

              {/* Confirm Password */}
              <div className="space-y-2">
                <Label>Confirm Password <span className="text-red-500">*</span></Label>
                <div className="relative">
                  <Input
                    type={showConfirm ? "text" : "password"}
                    value={form.confirmPassword}
                    onChange={e => handleChange("confirmPassword", e.target.value)}
                    placeholder="Re-enter password"
                    className={`pr-10 ${errors.confirmPassword ? "border-red-500" : ""}`}
                  />
                  <button type="button" onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.confirmPassword && <p className="text-xs text-red-500">{errors.confirmPassword}</p>}
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Creating account…" : "Create Account"}
              </Button>

              <p className="text-center text-sm text-muted-foreground">
                Already have an account?{" "}
                <Link to="/login" className="font-medium text-primary hover:underline">
                  Sign in
                </Link>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
      <AppFooter />
    </div>
  );
}
