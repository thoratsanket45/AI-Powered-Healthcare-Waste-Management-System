import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, UserRole, getDashboardPathForRole } from '../contexts/AuthContext';
import { authService } from '../services/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { ShieldCheck, Mail, Lock, ArrowLeft, Loader2, Eye, EyeOff } from 'lucide-react';

interface HospitalOption {
  _id: string;
  name: string;
  code: string;
}

const Register = () => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<UserRole>('medical');
  const [department, setDepartment] = useState('');
  const [hospitalId, setHospitalId] = useState('');
  const [hospitals, setHospitals] = useState<HospitalOption[]>([]);
  const [pendingMessage, setPendingMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    authService
      .getActiveHospitals()
      .then((res) => {
        if (res.success && Array.isArray(res.hospitals) && res.hospitals.length > 0) {
          setHospitals(res.hospitals);
          return;
        }
        throw new Error('No hospitals');
      })
      .catch(() => {
        try {
          const raw = localStorage.getItem('demoHospitals');
          if (raw) {
            const parsed = JSON.parse(raw) as Array<{ _id: string; name: string; code: string; status: string }>;
            setHospitals(parsed.filter((h) => h.status === 'active'));
            return;
          }
        } catch {
          // ignore
        }
        setHospitals([
          { _id: 'h1', name: 'City General Hospital', code: 'CGH-01' },
          { _id: 'h2', name: 'St. Jude Medical Center', code: 'SJMC-02' },
          { _id: 'h3', name: 'Apollo Care Hospital', code: 'ACH-03' },
          { _id: 'h4', name: 'Fortis Memorial Research Institute', code: 'FMRI-04' },
          { _id: 'h5', name: 'Max Super Specialty Hospital', code: 'MSSH-05' },
          { _id: 'h6', name: 'Lilavati Hospital & Research Centre', code: 'LHRC-06' },
          { _id: 'h7', name: 'Kokilaben Dhirubhai Ambani Hospital', code: 'KDAH-07' },
          { _id: 'h8', name: 'Manipal Comprehensive Care', code: 'MCC-08' },
          { _id: 'h9', name: 'Medanta The Medicity', code: 'MTM-09' },
          { _id: 'h10', name: 'Narayana Health City', code: 'NHC-10' },
        ]);
      });
  }, []);

  const departments = [
    'Emergency', 'ICU', 'Surgery', 'Oncology', 'Cardiology',
    'Pediatrics', 'Radiology', 'Laboratory', 'Pharmacy', 'Waste Management'
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const selectedHospital = hospitals.find((h) => h._id === hospitalId);
      if ((role === 'medical' || role === 'hospital_admin') && !selectedHospital) {
        toast({
          title: "Hospital required",
          description: "Please select a hospital from the list.",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      const result = await register(
        firstName,
        lastName,
        email,
        password,
        role,
        department,
        selectedHospital?._id,
        selectedHospital?.name
      );
      if (result.pendingApproval) {
        setPendingMessage(
          result.message ||
            'Your registration request has been sent for admin approval. You will receive an email once approved.'
        );
        toast({
          title: "Awaiting Admin Approval",
          description: "Your request has been submitted. You will receive a confirmation email once approved.",
        });
      } else {
        toast({
          title: "Registration successful",
          description: "Welcome to AI-Powered Healthcare Waste Management System!",
        });
        navigate(getDashboardPathForRole(role));
      }
    } catch (error: unknown) {
      const axiosErr = error as { response?: { data?: { message?: string } } };
      toast({
        title: "Registration failed",
        description: axiosErr?.response?.data?.message || "Could not create account. Please try again.",
        variant: "destructive",
      });
    }

    setLoading(false);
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
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Create your account
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Join AI-Powered Healthcare Waste Management System to streamline healthcare waste operations
            </p>
          </div>

          {pendingMessage ? (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-4">
              <div className="mx-auto h-12 w-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xl">
                ✓
              </div>
              <h2 className="text-lg font-bold text-emerald-900">Registration Request Submitted</h2>
              <p className="text-sm text-emerald-800 leading-relaxed">{pendingMessage}</p>
              <Link to="/login" className="block">
                <Button className="w-full h-11 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold">
                  Go to Sign In
                </Button>
              </Link>
            </div>
          ) : (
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

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="firstName" className="text-slate-700 font-medium">
                  First Name
                </Label>
                <Input
                  id="firstName"
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                  placeholder="Jane"
                  className="h-11 rounded-xl border-slate-200 focus-visible:ring-teal-500"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lastName" className="text-slate-700 font-medium">
                  Last Name
                </Label>
                <Input
                  id="lastName"
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                  placeholder="Doe"
                  className="h-11 rounded-xl border-slate-200 focus-visible:ring-teal-500"
                />
              </div>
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
              <Label htmlFor="password" className="text-slate-700 font-medium">
                Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Create a strong password"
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
            </div>

            {(role === 'medical' || role === 'hospital_admin') && (
              <div className="space-y-1.5">
                <Label htmlFor="hospital" className="text-slate-700 font-medium">
                  Hospital *
                </Label>
                <Select value={hospitalId} onValueChange={setHospitalId}>
                  <SelectTrigger className="h-11 rounded-xl border-slate-200 focus:ring-teal-500">
                    <SelectValue placeholder="Select your hospital" />
                  </SelectTrigger>
                  <SelectContent>
                    {hospitals.map((hosp) => (
                      <SelectItem key={hosp._id} value={hosp._id}>
                        {hosp.name} ({hosp.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {role === 'medical' && (
              <div className="space-y-1.5">
                <Label htmlFor="department" className="text-slate-700 font-medium">
                  Department
                </Label>
                <Select value={department} onValueChange={setDepartment}>
                  <SelectTrigger className="h-11 rounded-xl border-slate-200 focus:ring-teal-500">
                    <SelectValue placeholder="Select your department" />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((dept) => (
                      <SelectItem key={dept} value={dept}>
                        {dept}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <Button
              type="submit"
              className="w-full h-11 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold shadow-sm mt-2"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating Account...
                </>
              ) : (
                'Create Account'
              )}
            </Button>
          </form>
          )}

          <div className="mt-6 pt-6 border-t border-slate-100 text-center">
            <p className="text-sm text-slate-600">
              Already have an account?{' '}
              <Link to="/login" className="text-teal-600 font-semibold hover:text-teal-700 hover:underline">
                Sign in here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
