import { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useWaste } from '../contexts/WasteContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { BarMetricChart, WasteCategoryDonutChart } from '../components/RoleAnalyticsCharts';
import { downloadSummaryReportPdf } from '../lib/manifestPdf';
import { Users, ClipboardList, UserPlus, Building2, CheckCircle2, XCircle, Clock, Download } from 'lucide-react';

interface HospitalUser {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  userType: string;
  department?: string;
  hospitalName?: string;
}

const DEMO_USERS: HospitalUser[] = [
  { _id: 'u1', firstName: 'Priya', lastName: 'Sharma', email: 'medical@demo.com', userType: 'medical_staff', department: 'ICU' },
  { _id: 'u2', firstName: 'Karan', lastName: 'Verma', email: 'karan.icu@demo.com', userType: 'medical_staff', department: 'Surgery' },
];

const DEMO_PENDING_MEDICAL: HospitalUser[] = [
  { _id: 'pm1', firstName: 'Neha', lastName: 'Kulkarni', email: 'neha.med@hospital.demo', userType: 'medical_staff', department: 'Pediatrics', hospitalName: 'City General Hospital' },
];

const HospitalAdminDashboard = () => {
  const { user } = useAuth();
  const { requests, fetchRequests } = useWaste();
  const { toast } = useToast();
  const isDemo = localStorage.getItem('token') === 'demo-token';

  const [users, setUsers] = useState<HospitalUser[]>(isDemo ? DEMO_USERS : []);
  const [pendingStaff, setPendingStaff] = useState<HospitalUser[]>(isDemo ? DEMO_PENDING_MEDICAL : []);
  const [newUser, setNewUser] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    userType: 'medical_staff',
    department: 'ICU',
  });

  useEffect(() => {
    fetchRequests();
    if (isDemo) return;
    api.get('/admin/hospital/users').then((res) => {
      if (res.data?.users) setUsers(res.data.users);
    }).catch(() => {});
    api.get('/admin/hospital/pending-medical-staff').then((res) => {
      if (res.data?.requests) setPendingStaff(res.data.requests);
    }).catch(() => {});
  }, [isDemo, fetchRequests]);

  const handleStaffDecision = async (member: HospitalUser, decision: 'approved' | 'rejected') => {
    if (isDemo) {
      setPendingStaff((prev) => prev.filter((p) => p._id !== member._id));
      if (decision === 'approved') {
        setUsers((prev) => [member, ...prev]);
      }
      toast({
        title: decision === 'approved' ? 'Medical Staff Approved' : 'Request Rejected',
        description:
          decision === 'approved'
            ? `Confirmation email sent to ${member.email}.`
            : `Rejection email sent to ${member.email}.`,
      });
      return;
    }

    try {
      const res = await api.patch(`/admin/hospital/pending-medical-staff/${member._id}/decision`, { decision });
      setPendingStaff((prev) => prev.filter((p) => p._id !== member._id));
      if (decision === 'approved') {
        setUsers((prev) => [member, ...prev]);
      }
      toast({
        title: decision === 'approved' ? 'Medical Staff Approved' : 'Request Rejected',
        description: res.data?.message || `Account status updated for ${member.email}.`,
      });
    } catch (error: unknown) {
      const axiosErr = error as { response?: { data?: { message?: string } } };
      toast({
        title: 'Action failed',
        description: axiosErr?.response?.data?.message || 'Could not update approval status. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDemo) {
      const created: HospitalUser = {
        _id: `u-${Date.now()}`,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        email: newUser.email,
        userType: newUser.userType,
        department: newUser.department,
      };
      setUsers((prev) => [created, ...prev]);
      setNewUser({ firstName: '', lastName: '', email: '', password: '', userType: 'medical_staff', department: 'ICU' });
      toast({ title: 'User added', description: `${created.email} assigned to ${created.department}.` });
      return;
    }
    const res = await api.post('/admin/hospital/users', newUser);
    if (res.data?.user) {
      setUsers((prev) => [res.data.user, ...prev]);
      setNewUser({ firstName: '', lastName: '', email: '', password: '', userType: 'medical_staff', department: 'ICU' });
      toast({ title: 'User added', description: `${res.data.user.email} created.` });
    }
  };

  return (
    <Layout title="Hospital Admin Console">
      <div className="space-y-8">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold mb-2 border border-teal-200/70">
              <Building2 className="h-3.5 w-3.5" />
              {user?.hospitalName || 'Hospital Administration'}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Hospital Users & Waste Oversight
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Manage staff within your hospital, assign departments and roles, and view all waste requests.
            </p>
          </div>
          <Button
            onClick={() =>
              downloadSummaryReportPdf(
                requests,
                `${user?.hospitalName || 'Hospital'} Compliance Manifest`,
                'Official Biomedical Waste Summary Report'
              )
            }
            className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold shrink-0"
          >
            <Download className="h-4 w-4 mr-2" />
            Export Compliance PDF
          </Button>
        </div>

        {/* Pending Medical Staff Registration Approvals */}
        <div className="card-elevated p-6 border-amber-200/80 bg-amber-50/20 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Clock className="h-5 w-5 text-amber-600" />
              Pending Medical Staff Approvals ({pendingStaff.length})
            </h2>
            <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
              Email Verified Requests
            </Badge>
          </div>
          {pendingStaff.length === 0 ? (
            <p className="text-sm text-slate-500">No pending medical staff registration requests.</p>
          ) : (
            <div className="space-y-3">
              {pendingStaff.map((member) => (
                <div key={member._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-amber-200/70 bg-white">
                  <div>
                    <p className="font-semibold text-slate-900 text-sm">
                      {member.firstName} {member.lastName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {member.email} • Dept: {member.department || 'General'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      onClick={() => handleStaffDecision(member, 'approved')}
                      className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleStaffDecision(member, 'rejected')}
                      className="rounded-xl border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold"
                    >
                      <XCircle className="h-3.5 w-3.5 mr-1" />
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Hospital Analytics */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <BarMetricChart
            title="Department Waste Generation (kg)"
            subtitle="Volume by clinical department"
            data={(() => {
              const deptMap: Record<string, number> = {};
              requests.forEach((r) => {
                const d = r.department || 'General';
                deptMap[d] = (deptMap[d] || 0) + r.quantity;
              });
              const entries = Object.entries(deptMap).map(([name, kg]) => ({ name, kg: Number(kg.toFixed(1)) }));
              return entries.length > 0
                ? entries
                : [
                    { name: 'ICU', kg: 32 },
                    { name: 'Emergency', kg: 24 },
                    { name: 'Surgery', kg: 19 },
                    { name: 'Pharmacy', kg: 12 },
                  ];
            })()}
            dataKey="kg"
            nameKey="name"
            color="#0284c7"
            unit="kg"
          />
          <WasteCategoryDonutChart
            title="Hospital Waste Category Breakdown"
            subtitle="Share of requests by waste type"
            data={[
              { name: 'Biohazardous', value: requests.filter((r) => r.type === 'biohazardous').length || 4, key: 'biohazardous' },
              { name: 'Pharmaceutical', value: requests.filter((r) => r.type === 'pharmaceutical').length || 2, key: 'pharmaceutical' },
              { name: 'Chemical', value: requests.filter((r) => r.type === 'chemical').length || 1, key: 'chemical' },
              { name: 'General', value: requests.filter((r) => r.type === 'general').length || 3, key: 'general' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Add User Form */}
          <form onSubmit={handleCreateUser} className="card-elevated p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-teal-600" />
              Add Hospital Staff
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>First Name</Label>
                <Input value={newUser.firstName} onChange={(e) => setNewUser({ ...newUser, firstName: e.target.value })} required className="rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <Label>Last Name</Label>
                <Input value={newUser.lastName} onChange={(e) => setNewUser({ ...newUser, lastName: e.target.value })} required className="rounded-xl" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input type="email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} required className="rounded-xl" />
            </div>
            <div className="space-y-1.5">
              <Label>Password</Label>
              <Input type="password" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} required className="rounded-xl" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Select value={newUser.userType} onValueChange={(v) => setNewUser({ ...newUser, userType: v })}>
                  <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="medical_staff">Medical Staff</SelectItem>
                    <SelectItem value="disposal_supervisor">Disposal Supervisor</SelectItem>
                    <SelectItem value="disposal_staff">Disposal Staff</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Department</Label>
                <Input value={newUser.department} onChange={(e) => setNewUser({ ...newUser, department: e.target.value })} className="rounded-xl" />
              </div>
            </div>
            <Button type="submit" className="w-full rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold">
              Create & Assign User
            </Button>
          </form>

          {/* Hospital Users List */}
          <div className="card-elevated p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Users className="h-5 w-5 text-teal-600" />
              Hospital Staff ({users.length})
            </h2>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {users.map((u) => (
                <div key={u._id} className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200/80">
                  <div>
                    <p className="font-semibold text-slate-900 text-sm">{u.firstName} {u.lastName}</p>
                    <p className="text-xs text-slate-500">{u.email} • {u.department || 'General'}</p>
                  </div>
                  <Badge variant="outline" className="capitalize text-xs">{u.userType.replace('_', ' ')}</Badge>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* All Hospital Waste Requests */}
        <div className="card-elevated p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-teal-600" />
            All Hospital Waste Requests ({requests.length})
          </h2>
          <div className="space-y-2.5">
            {requests.map((r) => (
              <div key={r.id} className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200/80 text-sm">
                <div>
                  <span className="font-mono text-xs font-bold bg-slate-100 px-2 py-0.5 rounded mr-2">{r.requestId || 'Pending'}</span>
                  <span className="font-semibold capitalize">{r.quantity} {r.unit} • {r.type}</span>
                  <p className="text-xs text-slate-500 mt-0.5">{r.department}</p>
                </div>
                <Badge variant="outline" className="capitalize">{r.status}</Badge>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default HospitalAdminDashboard;
