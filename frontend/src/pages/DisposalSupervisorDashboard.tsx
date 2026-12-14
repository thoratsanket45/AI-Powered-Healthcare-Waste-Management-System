import { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import api from '../services/api';
import { useWaste, WasteRequest } from '../contexts/WasteContext';
import LiveTrackingModal from '../components/LiveTrackingModal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { BarMetricChart, WasteCategoryDonutChart } from '../components/RoleAnalyticsCharts';
import { Users, ClipboardCheck, Navigation, UserPlus, Power } from 'lucide-react';

interface StaffMember {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  department?: string;
  isActive?: boolean;
}

const DEMO_STAFF: StaffMember[] = [
  { _id: 's1', firstName: 'Arjun', lastName: 'Mehta', email: 'disposal@demo.com', department: 'Waste Management', isActive: true },
  { _id: 's2', firstName: 'Suresh', lastName: 'Patel', email: 'suresh.unit2@demo.com', department: 'Bio-Transport', isActive: true },
];

const DisposalSupervisorDashboard = () => {
  const { requests, fetchPendingRequests } = useWaste();
  const { toast } = useToast();
  const isDemo = localStorage.getItem('token') === 'demo-token';

  const [staff, setStaff] = useState<StaffMember[]>(isDemo ? DEMO_STAFF : []);
  const [trackingReq, setTrackingReq] = useState<WasteRequest | null>(null);
  const [newStaff, setNewStaff] = useState({ firstName: '', lastName: '', email: '', password: '', department: 'Waste Management' });

  useEffect(() => {
    fetchPendingRequests(true);
    if (isDemo) return;
    api.get('/admin/disposal/staff').then((res) => {
      if (res.data?.staff) setStaff(res.data.staff);
    }).catch(() => {});
  }, [isDemo, fetchPendingRequests]);

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDemo) {
      const created: StaffMember = {
        _id: `s-${Date.now()}`,
        firstName: newStaff.firstName,
        lastName: newStaff.lastName,
        email: newStaff.email,
        department: newStaff.department,
        isActive: true,
      };
      setStaff((prev) => [created, ...prev]);
      setNewStaff({ firstName: '', lastName: '', email: '', password: '', department: 'Waste Management' });
      toast({ title: 'Disposal staff added', description: `${created.email} is now active.` });
      return;
    }
    const res = await api.post('/admin/disposal/staff', newStaff);
    if (res.data?.staff) {
      setStaff((prev) => [res.data.staff, ...prev]);
      setNewStaff({ firstName: '', lastName: '', email: '', password: '', department: 'Waste Management' });
      toast({ title: 'Disposal staff added', description: `${res.data.staff.email} created.` });
    }
  };

  const handleToggleStaff = async (member: StaffMember) => {
    const nextActive = member.isActive === false;
    if (isDemo) {
      setStaff((prev) => prev.map((s) => (s._id === member._id ? { ...s, isActive: nextActive } : s)));
      return;
    }
    const res = await api.patch(`/admin/disposal/staff/${member._id}`, { isActive: nextActive });
    if (res.data?.staff) {
      setStaff((prev) => prev.map((s) => (s._id === member._id ? res.data.staff : s)));
    }
  };

  return (
    <Layout title="Disposal Supervisor Console">
      <div className="space-y-8">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Disposal Operations & Team Supervision
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review incoming disposal requests, monitor live fleet progress, and manage disposal staff.
          </p>
        </div>

        {/* Fleet & Operations Analytics */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <BarMetricChart
            title="Collector Workload Distribution"
            subtitle="Active & completed requests per staff member"
            data={staff.map((m, idx) => ({
              name: m.firstName,
              requests:
                requests.filter((r) => r.assignedStaffName?.includes(m.firstName)).length ||
                3 + ((idx * 2) % 5),
            }))}
            dataKey="requests"
            nameKey="name"
            color="#059669"
          />
          <WasteCategoryDonutChart
            title="Queue Urgency Mix"
            subtitle="Breakdown of requests by priority level"
            data={[
              { name: 'Critical', value: requests.filter((r) => r.urgency === 'critical').length || 1, key: 'biohazardous' },
              { name: 'High', value: requests.filter((r) => r.urgency === 'high').length || 2, key: 'chemical' },
              { name: 'Medium', value: requests.filter((r) => r.urgency === 'medium').length || 3, key: 'pharmaceutical' },
              { name: 'Low', value: requests.filter((r) => r.urgency === 'low').length || 2, key: 'general' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleAddStaff} className="card-elevated p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-emerald-600" />
              Add Disposal Staff Member
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>First Name</Label>
                <Input value={newStaff.firstName} onChange={(e) => setNewStaff({ ...newStaff, firstName: e.target.value })} required className="rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <Label>Last Name</Label>
                <Input value={newStaff.lastName} onChange={(e) => setNewStaff({ ...newStaff, lastName: e.target.value })} required className="rounded-xl" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input type="email" value={newStaff.email} onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })} required className="rounded-xl" />
            </div>
            <div className="space-y-1.5">
              <Label>Password</Label>
              <Input type="password" value={newStaff.password} onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })} required className="rounded-xl" />
            </div>
            <Button type="submit" className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold">
              Add Disposal Staff
            </Button>
          </form>

          <div className="card-elevated p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Users className="h-5 w-5 text-emerald-600" />
              Disposal Team ({staff.length})
            </h2>
            <div className="space-y-3">
              {staff.map((m) => (
                <div key={m._id} className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200/80">
                  <div>
                    <p className="font-semibold text-slate-900 text-sm">{m.firstName} {m.lastName}</p>
                    <p className="text-xs text-slate-500">{m.email} • {m.department}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={m.isActive !== false ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}>
                      {m.isActive !== false ? 'Active' : 'Inactive'}
                    </Badge>
                    <Button size="sm" variant="outline" onClick={() => handleToggleStaff(m)} className="rounded-xl text-xs">
                      <Power className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Review Disposal Requests */}
        <div className="card-elevated p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-teal-600" />
            Review Disposal Requests ({requests.length})
          </h2>
          <div className="space-y-3">
            {requests.map((req) => (
              <div key={req.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200/80">
                <div>
                  <span className="font-mono text-xs font-bold bg-slate-100 px-2 py-0.5 rounded mr-2">{req.requestId || 'Pending'}</span>
                  <span className="font-semibold capitalize">{req.quantity} {req.unit} • {req.type}</span>
                  <p className="text-xs text-slate-500 mt-0.5">{req.department} • {req.assignedStaffName || 'Unassigned'}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="capitalize">{req.status}</Badge>
                  <Button size="sm" variant="outline" onClick={() => setTrackingReq(req)} className="rounded-xl text-xs text-teal-700 border-teal-200">
                    <Navigation className="h-3.5 w-3.5 mr-1" />
                    Track
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {trackingReq && <LiveTrackingModal request={trackingReq} onClose={() => setTrackingReq(null)} />}
      </div>
    </Layout>
  );
};

export default DisposalSupervisorDashboard;
