import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, UserRole, getDashboardPathForRole, getRoleDisplayName } from '../contexts/AuthContext';
import { authService } from '../services/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { ShieldCheck, Mail, Lock, ArrowLeft, Eye, EyeOff, Loader2 } from 'lucide-react';

const DEMO_LIST: { role: UserRole; email: string; label: string }[] = [
  { role: 'super_admin', email: 'superadmin@demo.com', label: 'Super Admin' },
  { role: 'hospital_admin', email: 'hospitaladmin@demo.com', label: 'Hospital Admin' },
  { role: 'medical', email: 'medical@demo.com', label: 'Medical Staff' },
  { role: 'disposal_supervisor', email: 'supervisor@demo.com', label: 'Disposal Supervisor' },
  { role: 'disposal', email: 'disposal@demo.com', label: 'Disposal Staff' },
];

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<UserRole>('medical');
  const [loading, setLoading] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [resetOtpSent, setResetOtpSent] = useState(false);
  const [resetOtp, setResetOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await login(email, password, role);
      toast({
        title: "Login successful",
        description: "Welcome back to AI-Powered Healthcare Waste Management System!",
      });
      navigate(getDashboardPathForRole(role));
    } catch (error: unknown) {
      const axiosErr = error as { response?: { data?: { message?: string } }; message?: string };
      const msg = axiosErr?.response?.data?.message || axiosErr?.message || "Please check your credentials and try again.";
      toast({
        title: "Login failed",
        description: msg,
        variant: "destructive",
      });
    }

    setLoading(false);
  };

  const handleDemoLogin = async (demoRole: UserRole, demoEmail: string) => {
    const demoPass = 'demo1234';
    setRole(demoRole);
    setEmail(demoEmail);
    setPassword(demoPass);
    setLoading(true);
    try {
      await login(demoEmail, demoPass, demoRole);
      toast({
        title: "Demo login active",
        description: `Signed in as Demo ${getRoleDisplayName(demoRole)}.`,
      });
      navigate(getDashboardPathForRole(demoRole));
    } finally {
      setLoading(false);
    }
  };

  const handleSendResetOtp = async () => {
    if (!email) {
      toast({ title: "Email required", description: "Enter your account email first.", variant: "destructive" });
      return;
    }
    setResetLoading(true);
    try {
      const res = await authService.sendResetOtp(email);
      setResetOtpSent(true);
      toast({
        title: "Reset OTP Sent",
        description: res.devOtp
          ? `Dev mode (SMTP not configured): Your OTP is ${res.devOtp}`
          : res.message,
      });
    } catch (error: unknown) {
      const axiosErr = error as { response?: { data?: { message?: string } } };
      toast({
        title: "Error",
        description: axiosErr?.response?.data?.message || "Failed to send reset OTP.",
        variant: "destructive",
      });
    } finally {
      setResetLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetLoading(true);
    try {
      await authService.resetPasswordWithOtp({ email, otp: resetOtp, newPassword });
      toast({ title: "Password updated", description: "You can now sign in with your new password." });
      setForgotMode(false);
      setResetOtpSent(false);
      setResetOtp('');
      setNewPassword('');
    } catch (error: unknown) {
      const axiosErr = error as { response?: { data?: { message?: string } } };
      toast({
        title: "Reset failed",
        description: axiosErr?.response?.data?.message || "Invalid or expired OTP.",
        variant: "destructive",
      });
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 bg-grid-pattern flex flex-col justify-center items-center px-4 py-12 relative">
      <div className="absolute inset-0 bg-gradient-to-br from-teal-50/70 via-transparent to-emerald-50/70 pointer-events-none" />

      <div className="relative w-full max-w-md">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 mb-6 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to home
        </Link>

        <div className="bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200/80 shadow-xl shadow-slate-200/50 p-8">
          <div className="text-center mb-7">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-600 flex items-center justify-center text-white shadow-md mb-4">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Sign in to AI-Powered Healthcare Waste Management System
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Role-based access control portal
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-slate-700 font-medium">Role</Label>
              <Select value={role} onValueChange={(v) => setRole(v as UserRole)}>
                <SelectTrigger className="h-11 rounded-xl border-slate-200 focus:ring-teal-500">
                  <SelectValue placeholder="Select your role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="super_admin">Super Admin</SelectItem>
                  <SelectItem value="hospital_admin">Hospital Admin</SelectItem>
                  <SelectItem value="medical">Medical Staff</SelectItem>
                  <SelectItem value="disposal_supervisor">Disposal Staff Supervisor</SelectItem>
                  <SelectItem value="disposal">Disposal Staff</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-slate-700 font-medium">
                Email Address
              </Label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="name@hospital.org"
                  className="pl-10 h-11 rounded-xl border-slate-200 focus-visible:ring-teal-500"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-slate-700 font-medium">
                  Password
                </Label>
                <button
                  type="button"
                  onClick={() => setForgotMode((prev) => !prev)}
                  className="text-xs font-semibold text-teal-600 hover:underline"
                >
                  {forgotMode ? 'Back to Sign In' : 'Forgot password?'}
                </button>
              </div>
              {!forgotMode && (
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="Enter your password"
                    className="pl-10 pr-10 h-11 rounded-xl border-slate-200 focus-visible:ring-teal-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              )}
            </div>

            {!forgotMode ? (
              <Button
                type="submit"
                className="w-full h-11 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold shadow-sm"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  'Sign In'
                )}
              </Button>
            ) : (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <p className="text-xs font-semibold text-slate-700">
                  Reset Password via Email OTP
                </p>
                {!resetOtpSent ? (
                  <Button
                    type="button"
                    onClick={handleSendResetOtp}
                    disabled={resetLoading}
                    className="w-full h-10 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
                  >
                    {resetLoading ? 'Sending OTP...' : 'Send Reset OTP to Email'}
                  </Button>
                ) : (
                  <>
                    <Input
                      type="text"
                      maxLength={6}
                      value={resetOtp}
                      onChange={(e) => setResetOtp(e.target.value)}
                      placeholder="Enter 6-digit OTP"
                      className="h-10 rounded-xl font-mono text-center tracking-widest bg-white"
                    />
                    <Input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new password (min 6 chars)"
                      className="h-10 rounded-xl bg-white"
                    />
                    <Button
                      type="button"
                      onClick={handleResetPassword}
                      disabled={resetLoading}
                      className="w-full h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                    >
                      {resetLoading ? 'Updating...' : 'Verify OTP & Update Password'}
                    </Button>
                  </>
                )}
              </div>
            )}
          </form>

          {/* 5-Role Quick Demo Access */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 text-center mb-3">
              Quick Demo Access (Password: demo1234)
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {DEMO_LIST.map((item) => (
                <Button
                  key={item.role}
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={loading}
                  onClick={() => handleDemoLogin(item.role, item.email)}
                  className="rounded-xl border-teal-200 bg-teal-50/40 text-teal-700 hover:bg-teal-100/70 text-xs font-semibold"
                >
                  {item.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="mt-5 pt-5 border-t border-slate-100 text-center">
            <p className="text-sm text-slate-600">
              Don't have an account?{' '}
              <Link to="/register" className="text-teal-600 font-semibold hover:text-teal-700 hover:underline">
                Register here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
