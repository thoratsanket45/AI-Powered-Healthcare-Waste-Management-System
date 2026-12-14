import { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import api from '../services/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { useWaste } from '../contexts/WasteContext';
import { downloadSummaryReportPdf } from '../lib/manifestPdf';
import { BarMetricChart, WasteCategoryDonutChart, TrendAreaChart } from '../components/RoleAnalyticsCharts';
import { Building2, ShieldAlert, Activity, Users, FileCheck2, Plus, Power, CheckCircle2, XCircle, Clock, Download } from 'lucide-react';

interface PendingAdminItem {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  hospitalName?: string;
}

const DEMO_PENDING_ADMINS: PendingAdminItem[] = [
  { _id: 'pa1', firstName: 'Siddharth', lastName: 'Menon', email: 'siddharth.admin@hospital.demo', hospitalName: 'Apollo Care Hospital' },
];

interface HospitalItem {
  _id: string;
  name: string;
  code: string;
  address?: string;
  status: 'active' | 'suspended';
}

interface AuditItem {
  _id: string;
  action: string;
  actorName?: string;
  actorRole?: string;
  details?: string;
  timestamp: string;
}

const DEMO_HOSPITALS_KEY = 'demoHospitals';

const DEFAULT_DEMO_HOSPITALS: HospitalItem[] = [
  { _id: 'h1', name: 'City General Hospital', code: 'CGH-01', address: 'Metro Health District', status: 'active' },
  { _id: 'h2', name: 'St. Jude Medical Center', code: 'SJMC-02', address: 'Westside Campus', status: 'active' },
  { _id: 'h3', name: 'Apollo Care Hospital', code: 'ACH-03', address: 'Central Avenue', status: 'active' },
  { _id: 'h4', name: 'Fortis Memorial Research Institute', code: 'FMRI-04', address: 'Sector 44 Health Hub', status: 'active' },
  { _id: 'h5', name: 'Max Super Specialty Hospital', code: 'MSSH-05', address: 'Saket Medical Enclave', status: 'active' },
  { _id: 'h6', name: 'Lilavati Hospital & Research Centre', code: 'LHRC-06', address: 'Bandra West', status: 'active' },
  { _id: 'h7', name: 'Kokilaben Dhirubhai Ambani Hospital', code: 'KDAH-07', address: 'Four Bungalows, Andheri', status: 'active' },
  { _id: 'h8', name: 'Manipal Comprehensive Care', code: 'MCC-08', address: 'Old Airport Road', status: 'active' },
  { _id: 'h9', name: 'Medanta The Medicity', code: 'MTM-09', address: 'CH Baktawar Singh Road', status: 'active' },
  { _id: 'h10', name: 'Narayana Health City', code: 'NHC-10', address: 'Hosur Road Medical Park', status: 'active' },
];

function loadDemoHospitals(): HospitalItem[] {
  try {
    const raw = localStorage.getItem(DEMO_HOSPITALS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  localStorage.setItem(DEMO_HOSPITALS_KEY, JSON.stringify(DEFAULT_DEMO_HOSPITALS));
  return DEFAULT_DEMO_HOSPITALS;
}

const DEMO_LOGS: AuditItem[] = [
  { _id: 'l1', action: 'CREATE_HOSPITAL', actorName: 'Vikram Rao', actorRole: 'super_admin', details: 'Created hospital City General Hospital (CGH-01)', timestamp: new Date().toISOString() },
  { _id: 'l2', action: 'CREATE_HOSPITAL_ADMIN', actorName: 'Vikram Rao', actorRole: 'super_admin', details: 'Created Hospital Admin hospitaladmin@demo.com', timestamp: new Date(Date.now() - 3600000).toISOString() },
];

const SuperAdminDashboard = () => {
  const { toast } = useToast();
  const { requests } = useWaste();
  const isDemo = localStorage.getItem('token') === 'demo-token';
  const [hospitals, setHospitals] = useState<HospitalItem[]>(isDemo ? loadDemoHospitals() : []);
  const [logs, setLogs] = useState<AuditItem[]>(isDemo ? DEMO_LOGS : []);
  const [pendingAdmins, setPendingAdmins] = useState<PendingAdminItem[]>(isDemo ? DEMO_PENDING_ADMINS : []);
  const [analytics, setAnalytics] = useState({
    totalHospitals: 3,
    activeHospitals: 2,
    totalUsers: 24,
    totalRequests: 48,
    completedRequests: 39,
  });

  const [newHospital, setNewHospital] = useState({ name: '', code: '', address: '' });
  const [newAdmin, setNewAdmin] = useState({ firstName: '', lastName: '', email: '', password: '', hospitalName: '' });

  useEffect(() => {
    if (isDemo) return;
    const load = async () => {
      try {
        const [hRes, aRes, lRes, pRes] = await Promise.all([
          api.get('/admin/hospitals'),
          api.get('/admin/analytics'),
          api.get('/admin/audit-logs'),
          api.get('/admin/pending-hospital-admins'),
        ]);
        if (hRes.data?.hospitals) setHospitals(hRes.data.hospitals);
        if (aRes.data?.analytics) setAnalytics(aRes.data.analytics);
        if (lRes.data?.logs) setLogs(lRes.data.logs);
        if (pRes.data?.requests) setPendingAdmins(pRes.data.requests);
      } catch {
        // handled silently if backend not running
      }
    };
    load();
  }, [isDemo]);

  const handleCreateHospital = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHospital.name || !newHospital.code) return;
    if (isDemo) {
      const created: HospitalItem = {
        _id: `h-${Date.now()}`,
        name: newHospital.name,
        code: newHospital.code.toUpperCase(),
        address: newHospital.address,
        status: 'active',
      };
      const next = [created, ...hospitals];
      setHospitals(next);
      localStorage.setItem(DEMO_HOSPITALS_KEY, JSON.stringify(next));
      setAnalytics((prev) => ({ ...prev, totalHospitals: prev.totalHospitals + 1, activeHospitals: prev.activeHospitals + 1 }));
      setNewHospital({ name: '', code: '', address: '' });
      toast({ title: 'Hospital created', description: `${created.name} is now active.` });
      return;
    }
    const res = await api.post('/admin/hospitals', newHospital);
    if (res.data?.hospital) {
      setHospitals((prev) => [res.data.hospital, ...prev]);
      setNewHospital({ name: '', code: '', address: '' });
      toast({ title: 'Hospital created', description: `${res.data.hospital.name} is now active.` });
    }
  };

  const handleToggleStatus = async (hospital: HospitalItem) => {
    const nextStatus = hospital.status === 'active' ? 'suspended' : 'active';
    if (isDemo) {
      const next = hospitals.map((h) => (h._id === hospital._id ? { ...h, status: nextStatus } : h));
      setHospitals(next);
      localStorage.setItem(DEMO_HOSPITALS_KEY, JSON.stringify(next));
      toast({ title: 'Hospital updated', description: `${hospital.name} is now ${nextStatus}.` });
      return;
    }
    const res = await api.patch(`/admin/hospitals/${hospital._id}/status`, { status: nextStatus });
    if (res.data?.hospital) {
      setHospitals((prev) => prev.map((h) => (h._id === hospital._id ? res.data.hospital : h)));
      toast({ title: 'Hospital updated', description: `${hospital.name} is now ${nextStatus}.` });
    }
  };

  const handleAdminDecision = async (item: PendingAdminItem, decision: 'approved' | 'rejected') => {
    if (isDemo) {
      setPendingAdmins((prev) => prev.filter((p) => p._id !== item._id));
      toast({
        title: decision === 'approved' ? 'Hospital Admin Approved' : 'Request Rejected',
        description:
          decision === 'approved'
            ? `Confirmation email sent to ${item.email}.`
            : `Rejection email sent to ${item.email}.`,
      });
      return;
    }
    const res = await api.patch(`/admin/pending-hospital-admins/${item._id}/decision`, { decision });
    setPendingAdmins((prev) => prev.filter((p) => p._id !== item._id));
    toast({
      title: decision === 'approved' ? 'Hospital Admin Approved' : 'Request Rejected',
      description: res.data?.message || `Confirmation email sent to ${item.email}.`,
    });
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDemo) {
      toast({ title: 'Hospital Admin created', description: `Created admin ${newAdmin.email}` });
      setNewAdmin({ firstName: '', lastName: '', email: '', password: '', hospitalName: '' });
      return;
    }
    await api.post('/admin/hospital-admins', newAdmin);
    toast({ title: 'Hospital Admin created', description: `Created admin ${newAdmin.email}` });
    setNewAdmin({ firstName: '', lastName: '', email: '', password: '', hospitalName: '' });
  };

  return (
    <Layout title="Super Admin Console">
      <div className="space-y-8">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold mb-2 border border-teal-200/70">
              <ShieldAlert className="h-3.5 w-3.5" />
              Highest Authority
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Global Governance & Hospital Control
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Manage hospitals, create hospital administrators, monitor global analytics, and inspect audit logs.
            </p>
          </div>
          <Button
            onClick={() =>
              downloadSummaryReportPdf(
                requests,
                'Global Healthcare Waste Compliance Report',
                `System-wide summary across ${hospitals.length} hospitals`
              )
            }
            className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold shrink-0"
          >
            <Download className="h-4 w-4 mr-2" />
            Export Global PDF
          </Button>
        </div>

        {/* Global Analytics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { label: 'Total Hospitals', value: analytics.totalHospitals, icon: Building2, color: 'bg-teal-50 text-teal-600' },
            { label: 'Active Hospitals', value: analytics.activeHospitals, icon: Activity, color: 'bg-emerald-50 text-emerald-600' },
            { label: 'Total Users', value: analytics.totalUsers, icon: Users, color: 'bg-sky-50 text-sky-600' },
            { label: 'Completed Disposals', value: `${analytics.completedRequests}/${analytics.totalRequests}`, icon: FileCheck2, color: 'bg-indigo-50 text-indigo-600' },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="card-elevated p-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-500">{stat.label}</span>
                  <div className={`h-9 w-9 rounded-xl flex items-center justify-center ${stat.color}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3 text-3xl font-bold text-slate-900 tabular-nums">{stat.value}</div>
              </div>
            );
          })}
        </div>

        {/* Global Analytics Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <BarMetricChart
            title="Hospital Waste Volume (kg)"
            subtitle="Total waste processed per facility"
            data={hospitals.slice(0, 6).map((h, i) => ({
              name: h.code,
              volume: 140 + ((i * 55) % 180),
            }))}
            dataKey="volume"
            nameKey="name"
            color="#0d9488"
            unit="kg"
          />
          <WasteCategoryDonutChart
            title="Global Waste Stream Mix"
            subtitle="System-wide category distribution"
            data={[
              { name: 'Biohazardous', value: 42, key: 'biohazardous' },
              { name: 'General', value: 31, key: 'general' },
              { name: 'Pharmaceutical', value: 16, key: 'pharmaceutical' },
              { name: 'Chemical', value: 11, key: 'chemical' },
            ]}
          />
          <TrendAreaChart
            title="Weekly Compliance Rate (%)"
            subtitle="On-time certified disposal SLA"
            data={[
              { label: 'Mon', compliance: 94 },
              { label: 'Tue', compliance: 96 },
              { label: 'Wed', compliance: 95 },
              { label: 'Thu', compliance: 98 },
              { label: 'Fri', compliance: 97 },
              { label: 'Sat', compliance: 99 },
            ]}
            dataKey="compliance"
            color="#10b981"
          />
        </div>

        <Tabs defaultValue="hospitals" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 h-11 p-1 bg-slate-100 rounded-xl max-w-2xl">
            <TabsTrigger value="hospitals" className="rounded-lg text-xs sm:text-sm font-medium">Hospitals</TabsTrigger>
            <TabsTrigger value="approvals" className="rounded-lg text-xs sm:text-sm font-medium">
              Approvals ({pendingAdmins.length})
            </TabsTrigger>
            <TabsTrigger value="admins" className="rounded-lg text-xs sm:text-sm font-medium">Hospital Admins</TabsTrigger>
            <TabsTrigger value="audit" className="rounded-lg text-xs sm:text-sm font-medium">Audit Logs</TabsTrigger>
          </TabsList>

          <TabsContent value="approvals">
            <div className="card-elevated p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Clock className="h-5 w-5 text-amber-600" />
                  Pending Hospital Admin Requests ({pendingAdmins.length})
                </h2>
                <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                  Requires Super Admin Approval
                </Badge>
              </div>
              {pendingAdmins.length === 0 ? (
                <p className="text-sm text-slate-500">No pending Hospital Admin requests.</p>
              ) : (
                <div className="space-y-3">
                  {pendingAdmins.map((item) => (
                    <div key={item._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200/80 bg-white">
                      <div>
                        <p className="font-semibold text-slate-900 text-sm">
                          {item.firstName} {item.lastName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {item.email} • Hospital: {item.hospitalName || 'Not specified'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleAdminDecision(item, 'approved')}
                          className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleAdminDecision(item, 'rejected')}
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
          </TabsContent>

          <TabsContent value="hospitals" className="space-y-6">
            <form onSubmit={handleCreateHospital} className="card-elevated p-6 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
              <div className="space-y-1.5">
                <Label>Hospital Name</Label>
                <Input value={newHospital.name} onChange={(e) => setNewHospital({ ...newHospital, name: e.target.value })} placeholder="City General" required className="rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <Label>Code</Label>
                <Input value={newHospital.code} onChange={(e) => setNewHospital({ ...newHospital, code: e.target.value })} placeholder="CGH-01" required className="rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <Label>Address</Label>
                <Input value={newHospital.address} onChange={(e) => setNewHospital({ ...newHospital, address: e.target.value })} placeholder="District / City" className="rounded-xl" />
              </div>
              <Button type="submit" className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white">
                <Plus className="h-4 w-4 mr-1.5" />
                Add Hospital
              </Button>
            </form>

            <div className="card-elevated p-6 space-y-3">
              {hospitals.map((h) => (
                <div key={h._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200/80 bg-white">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">{h.code}</span>
                      <p className="font-semibold text-slate-900">{h.name}</p>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{h.address || 'No address'}</p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Badge variant="outline" className={h.status === 'active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}>
                      {h.status}
                    </Badge>
                    <Button size="sm" variant="outline" onClick={() => handleToggleStatus(h)} className="rounded-xl text-xs">
                      <Power className="h-3.5 w-3.5 mr-1" />
                      {h.status === 'active' ? 'Suspend' : 'Activate'}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="admins">
            <form onSubmit={handleCreateAdmin} className="card-elevated p-6 max-w-xl space-y-4">
              <h2 className="text-lg font-bold text-slate-900">Create Hospital Administrator</h2>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>First Name</Label>
                  <Input value={newAdmin.firstName} onChange={(e) => setNewAdmin({ ...newAdmin, firstName: e.target.value })} required className="rounded-xl" />
                </div>
                <div className="space-y-1.5">
                  <Label>Last Name</Label>
                  <Input value={newAdmin.lastName} onChange={(e) => setNewAdmin({ ...newAdmin, lastName: e.target.value })} required className="rounded-xl" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input type="email" value={newAdmin.email} onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })} required className="rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <Label>Password</Label>
                <Input type="password" value={newAdmin.password} onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })} required className="rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <Label>Hospital Name</Label>
                <Input value={newAdmin.hospitalName} onChange={(e) => setNewAdmin({ ...newAdmin, hospitalName: e.target.value })} placeholder="City General Hospital" className="rounded-xl" />
              </div>
              <Button type="submit" className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold">
                Create Hospital Admin
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="audit">
            <div className="card-elevated p-6 space-y-3">
              <h2 className="text-lg font-bold text-slate-900 mb-2">System Audit Logs</h2>
              {logs.map((log) => (
                <div key={log._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl border border-slate-200/80 text-sm">
                  <div>
                    <span className="font-mono text-xs font-bold text-teal-700 mr-2">{log.action}</span>
                    <span className="text-slate-700">{log.details}</span>
                    <p className="text-xs text-slate-400 mt-0.5">By {log.actorName} ({log.actorRole})</p>
                  </div>
                  <span className="font-mono text-xs text-slate-400">{new Date(log.timestamp).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
};

export default SuperAdminDashboard;
