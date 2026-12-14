import { useState } from 'react';
import Layout from '../components/Layout';
import { useAuth } from '../contexts/AuthContext';
import { authService } from '../services/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { User, Shield, BarChart3, Settings, Mail, Building2, CheckCircle2 } from 'lucide-react';

const Profile = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdLoading, setPwdLoading] = useState(false);

  const fullName = user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : '';
  const initials = user
    ? `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase() || 'U'
    : 'U';

  const [formData, setFormData] = useState({
    name: fullName,
    email: user?.email || '',
    department: user?.department || ''
  });

  const handleSave = () => {
    toast({
      title: "Profile updated",
      description: "Your profile information has been saved successfully.",
    });
    setIsEditing(false);
  };

  const activityData = [
    { date: '2024-05-29', action: 'Created waste disposal request', type: 'Biohazardous' },
    { date: '2024-05-28', action: 'Completed training module', type: 'Safety Protocols' },
    { date: '2024-05-27', action: 'Updated profile information', type: 'Profile' },
    { date: '2024-05-26', action: 'Created waste disposal request', type: 'Pharmaceutical' },
  ];

  return (
    <Layout title="Profile">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Profile Header Card */}
        <div className="card-elevated p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-600 text-white text-xl font-bold flex items-center justify-center shadow-md shrink-0">
              {initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  {fullName || 'User Profile'}
                </h1>
                <Badge
                  variant="outline"
                  className={
                    user?.role === 'medical'
                      ? 'bg-teal-50 text-teal-700 border-teal-200'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }
                >
                  {user?.role === 'medical' ? 'Medical Staff' : 'Disposal Staff'}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-4 mt-1.5 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5" />
                  {user?.email}
                </span>
                {user?.hospitalName && (
                  <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                    <Building2 className="h-3.5 w-3.5 text-teal-600" />
                    {user.hospitalName}
                  </span>
                )}
                {user?.department && (
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5" />
                    {user.department}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 h-11 p-1 bg-slate-100 rounded-xl">
            <TabsTrigger value="profile" className="rounded-lg text-xs sm:text-sm font-medium">Profile</TabsTrigger>
            <TabsTrigger value="security" className="rounded-lg text-xs sm:text-sm font-medium">Security</TabsTrigger>
            <TabsTrigger value="activity" className="rounded-lg text-xs sm:text-sm font-medium">Activity</TabsTrigger>
            <TabsTrigger value="settings" className="rounded-lg text-xs sm:text-sm font-medium">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="profile">
            <div className="card-elevated p-6 space-y-6">
              <div className="flex justify-between items-center border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <User className="h-5 w-5 text-teal-600" />
                    Personal Information
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Update your personal details and contact information
                  </p>
                </div>
                <Button
                  variant={isEditing ? "outline" : "default"}
                  onClick={() => setIsEditing(!isEditing)}
                  className={isEditing ? 'rounded-xl' : 'rounded-xl bg-teal-600 hover:bg-teal-700 text-white'}
                >
                  {isEditing ? "Cancel" : "Edit"}
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <Label htmlFor="name" className="text-slate-700 font-medium">Full Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    disabled={!isEditing}
                    className="h-11 rounded-xl border-slate-200"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-slate-700 font-medium">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    disabled={!isEditing}
                    className="h-11 rounded-xl border-slate-200"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="role" className="text-slate-700 font-medium">Role</Label>
                  <div className="h-11 flex items-center">
                    <Badge
                      variant="outline"
                      className={
                        user?.role === 'medical'
                          ? 'bg-teal-50 text-teal-700 border-teal-200 px-3 py-1'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200 px-3 py-1'
                      }
                    >
                      {user?.role === 'medical' ? 'Medical Staff' : 'Disposal Staff'}
                    </Badge>
                  </div>
                </div>

                {user?.role === 'medical' && (
                  <div className="space-y-1.5">
                    <Label htmlFor="department" className="text-slate-700 font-medium">Department</Label>
                    <Input
                      id="department"
                      value={formData.department}
                      onChange={(e) => setFormData(prev => ({ ...prev, department: e.target.value }))}
                      disabled={!isEditing}
                      className="h-11 rounded-xl border-slate-200"
                    />
                  </div>
                )}
              </div>

              {isEditing && (
                <div className="flex justify-end gap-3 pt-2">
                  <Button variant="outline" onClick={() => setIsEditing(false)} className="rounded-xl">
                    Cancel
                  </Button>
                  <Button onClick={handleSave} className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white">
                    Save Changes
                  </Button>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="security">
            <div className="card-elevated p-6 space-y-6">
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Shield className="h-5 w-5 text-teal-600" />
                  Security Settings
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Manage your password and account security
                </p>
              </div>

              <div className="space-y-4 max-w-md">
                {!otpSent ? (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
                    <p className="text-sm text-slate-600">
                      To change your password securely, verify your email (<strong>{user?.email}</strong>) with a 6-digit OTP.
                    </p>
                    <Button
                      onClick={async () => {
                        if (!user?.email) return;
                        setPwdLoading(true);
                        try {
                          const res = await authService.sendResetOtp(user.email);
                          setOtpSent(true);
                          toast({
                            title: 'OTP Sent',
                            description: res.devOtp
                              ? `Dev mode (SMTP not configured): Your OTP is ${res.devOtp}`
                              : res.message,
                          });
                        } catch {
                          toast({ title: 'Failed to send OTP', description: 'Please ensure you are signed in with a registered backend account.', variant: 'destructive' });
                        } finally {
                          setPwdLoading(false);
                        }
                      }}
                      disabled={pwdLoading}
                      className="w-full h-11 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold"
                    >
                      {pwdLoading ? 'Sending OTP...' : 'Send Verification OTP to Email'}
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="space-y-1.5">
                      <Label htmlFor="otp-code">6-Digit Email OTP</Label>
                      <Input
                        id="otp-code"
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="Enter 6-digit OTP"
                        className="h-11 rounded-xl border-slate-200 font-mono text-center tracking-widest"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="new-password">New Password</Label>
                      <Input
                        id="new-password"
                        type="password"
                        value={newPwd}
                        onChange={(e) => setNewPwd(e.target.value)}
                        placeholder="Enter new password"
                        className="h-11 rounded-xl border-slate-200"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="confirm-password">Confirm New Password</Label>
                      <Input
                        id="confirm-password"
                        type="password"
                        value={confirmPwd}
                        onChange={(e) => setConfirmPwd(e.target.value)}
                        placeholder="Confirm new password"
                        className="h-11 rounded-xl border-slate-200"
                      />
                    </div>
                    <Button
                      disabled={pwdLoading}
                      onClick={async () => {
                        if (!user?.email) return;
                        if (newPwd !== confirmPwd) {
                          toast({ title: 'Passwords do not match', variant: 'destructive' });
                          return;
                        }
                        setPwdLoading(true);
                        try {
                          await authService.resetPasswordWithOtp({ email: user.email, otp: otpCode, newPassword: newPwd });
                          toast({ title: 'Password updated', description: 'Your password has been changed successfully.' });
                          setOtpSent(false);
                          setOtpCode('');
                          setNewPwd('');
                          setConfirmPwd('');
                        } catch {
                          toast({ title: 'Failed', description: 'Invalid or expired OTP.', variant: 'destructive' });
                        } finally {
                          setPwdLoading(false);
                        }
                      }}
                      className="w-full h-11 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold"
                    >
                      {pwdLoading ? 'Updating...' : 'Verify OTP & Update Password'}
                    </Button>
                  </>
                )}
              </div>

              <div className="pt-5 border-t border-slate-100">
                <h3 className="text-sm font-bold text-slate-900 mb-2">Two-Factor Authentication</h3>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200/70">
                  <p className="text-sm text-slate-600">Add an extra layer of security to your account</p>
                  <Button variant="outline" className="rounded-xl shrink-0">Enable 2FA</Button>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="activity">
            <div className="card-elevated p-6 space-y-5">
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-teal-600" />
                  Recent Activity
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Your recent actions and system interactions
                </p>
              </div>

              <div className="space-y-3">
                {activityData.map((activity, index) => (
                  <div key={index} className="flex items-center justify-between p-4 border border-slate-200/80 rounded-xl bg-white">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{activity.action}</p>
                        <p className="text-xs text-slate-500">{activity.date}</p>
                      </div>
                    </div>
                    <Badge variant="outline" className="bg-slate-50 text-slate-700 border-slate-200">
                      {activity.type}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="settings">
            <div className="card-elevated p-6 space-y-6">
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Settings className="h-5 w-5 text-teal-600" />
                  Preferences
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Customize your application preferences
                </p>
              </div>

              <div className="space-y-3">
                {[
                  { title: 'Email Notifications', desc: 'Receive updates about your requests', btn: 'Configure' },
                  { title: 'SMS Notifications', desc: 'Get text alerts for urgent requests', btn: 'Setup' },
                  { title: 'Auto-refresh Dashboard', desc: 'Automatically update request status', btn: 'Enabled' },
                ].map((pref) => (
                  <div key={pref.title} className="flex items-center justify-between p-4 rounded-xl border border-slate-200/70 bg-slate-50/50">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{pref.title}</p>
                      <p className="text-xs text-slate-500">{pref.desc}</p>
                    </div>
                    <Button variant="outline" size="sm" className="rounded-xl">{pref.btn}</Button>
                  </div>
                ))}
              </div>

              <div className="pt-5 border-t border-slate-100">
                <h3 className="text-xs font-bold uppercase tracking-wider text-rose-600 mb-3">Danger Zone</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200/70">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Export Data</p>
                      <p className="text-xs text-slate-500">Download all your account data</p>
                    </div>
                    <Button variant="outline" size="sm" className="rounded-xl">Export</Button>
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-xl border border-rose-200 bg-rose-50/40">
                    <div>
                      <p className="text-sm font-semibold text-rose-900">Delete Account</p>
                      <p className="text-xs text-rose-700/80">Permanently delete your account and data</p>
                    </div>
                    <Button variant="destructive" size="sm" className="rounded-xl">Delete</Button>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
};

export default Profile;
