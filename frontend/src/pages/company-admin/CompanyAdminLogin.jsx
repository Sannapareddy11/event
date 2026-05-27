import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useRole } from "@/contexts/RoleContext";
import { authAPI } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AppFooter } from "@/components/layout/AppFooter";
import { Eye, EyeOff, Building2 } from "lucide-react";

export default function CompanyAdminLogin() {
  const { setRole, setUser } = useRole();
  const navigate = useNavigate();
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState("");
  const [showPwd,  setShowPwd]  = useState(false);

  useEffect(() => {
    const root = document.getElementById("root");
    root?.classList.add("login-page");
    return () => root?.classList.remove("login-page");
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    if (!email.trim()) { setError("Email is required"); return; }
    if (!password) { setError("Password is required"); return; }
    setLoading(true);
    try {
      const data = await authAPI.login(email.trim(), password);
      if (data.user.role !== "admin") {
        setError("Access denied. This login is for Company Admins only.");
        setLoading(false);
        return;
      }
      localStorage.setItem("token", data.token);
      setUser(data.user);
      setRole(data.user.role);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Login failed. Check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-muted/30 p-4">
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-primary/10">
            <Building2 className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold">Company Admin Portal</h1>
          <p className="text-muted-foreground text-sm">Ultrakey IT Event Management Platform</p>
        </div>
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Company Admin Sign In</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-5">
              {error && (
                <div className="rounded-md bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive">{error}</div>
              )}
              <div className="space-y-2">
                <Label>Email</Label>
                <Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="admin@yourcompany.com" required />
              </div>
              <div className="space-y-2">
                <Label>Password</Label>
                <div className="relative">
                  <Input type={showPwd ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" className="pr-10" required />
                  <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>{loading ? "Signing in…" : "Sign In as Company Admin"}</Button>
              <p className="text-center text-sm text-muted-foreground">
                Not a company admin?{" "}
                <Link to="/login" className="font-medium text-primary hover:underline">Individual Login</Link>
                {" · "}
                <Link to="/login" className="font-medium text-primary hover:underline">Super Admin</Link>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
      <AppFooter />
    </div>
  );
}
