import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  ShieldCheck,
  Recycle,
  Users,
  BarChart3,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Stethoscope,
  Truck,
} from 'lucide-react';

const Index = () => {
  const features = [
    {
      icon: ShieldCheck,
      title: 'Regulatory Compliance',
      description: 'Aligned with biomedical waste protocols and automated audit-ready safety logs.',
      color: 'text-rose-600 bg-rose-50 border-rose-100',
    },
    {
      icon: Sparkles,
      title: 'AI Waste Classification',
      description: 'Upload waste imagery for instant category detection and treatment recommendations.',
      color: 'text-teal-600 bg-teal-50 border-teal-100',
    },
    {
      icon: Users,
      title: 'Seamless Coordination',
      description: 'Real-time handoff between hospital medical teams and certified disposal staff.',
      color: 'text-sky-600 bg-sky-50 border-sky-100',
    },
    {
      icon: BarChart3,
      title: 'Environmental Impact',
      description: 'Track carbon footprint, recycling potential, and sustainability metrics live.',
      color: 'text-emerald-600 bg-emerald-50 border-emerald-100',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-teal-600 to-emerald-600 flex items-center justify-center text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900">AI-Powered Healthcare Waste Management System</span>
          </Link>

          <div className="flex items-center gap-3">
            <Link to="/login">
              <Button variant="ghost" className="text-slate-600 hover:text-slate-900 font-medium">
                Sign In
              </Button>
            </Link>
            <Link to="/register">
              <Button className="bg-teal-600 hover:bg-teal-700 text-white rounded-xl shadow-sm">
                Get Started
                <ArrowRight className="h-4 w-4 ml-1.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-grid-pattern border-b border-slate-200/60">
        <div className="absolute inset-0 bg-gradient-to-b from-teal-50/60 via-white/70 to-slate-50 pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-24 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-50 border border-teal-200/80 text-teal-800 text-xs font-semibold mb-6 shadow-xs">
            <Sparkles className="h-3.5 w-3.5 text-teal-600" />
            AI-Powered Clinical Waste Intelligence
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 max-w-4xl mx-auto leading-[1.12]">
            Safer, Smarter{' '}
            <span className="bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent">
              Healthcare Waste
            </span>{' '}
            Management
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Classify biomedical waste with AI, coordinate pickups between medical and disposal teams,
            and maintain effortless regulatory compliance.
          </p>

          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link to="/register">
              <Button size="lg" className="h-12 px-7 rounded-xl bg-teal-600 hover:bg-teal-700 text-white shadow-md hover:shadow-lg transition-all text-base font-semibold">
                Create Free Account
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </Link>
            <Link to="/login">
              <Button size="lg" variant="outline" className="h-12 px-7 rounded-xl border-slate-300 bg-white/80 hover:bg-white text-slate-700 text-base font-semibold">
                Sign In to Portal
              </Button>
            </Link>
          </div>

          {/* Highlight Strip */}
          <div className="mt-14 max-w-3xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
            {[
              { label: 'AI Classification', value: 'Instant Image Triage' },
              { label: 'Workflow Status', value: 'Live Pickup Tracking' },
              { label: 'Staff Certification', value: 'Built-in WHO Training' },
            ].map((item) => (
              <div
                key={item.label}
                className="bg-white/90 backdrop-blur-sm border border-slate-200/80 rounded-2xl px-5 py-4 shadow-xs"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
                  {item.label}
                </p>
                <p className="mt-1 text-sm font-bold text-slate-800">{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">
            Built for Modern Healthcare Facilities
          </h2>
          <p className="mt-3 text-slate-600">
            Everything clinical and waste-handling teams need to segregate, track, and certify disposal safely.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="card-elevated p-6 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div
                  className={`h-12 w-12 rounded-xl border flex items-center justify-center mb-5 ${feature.color}`}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">{feature.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{feature.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Role Selection */}
      <section className="py-16 bg-white border-t border-slate-200/70">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              Choose Your Role
            </h2>
            <p className="mt-3 text-slate-600">
              Dedicated workspaces tailored to your daily responsibilities.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Medical Staff Card */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-8 hover:border-teal-300 hover:bg-white hover:shadow-lg transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-11 w-11 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center">
                    <Stethoscope className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">Medical Staff</h3>
                    <p className="text-sm text-slate-500">Generate and track disposal requests</p>
                  </div>
                </div>

                <ul className="space-y-3 my-6 text-sm text-slate-700">
                  {[
                    'Create & prioritize waste disposal requests',
                    'Analyze waste photos with AI recommendations',
                    'Track pickup status in real time',
                    'Complete WHO training & earn certification',
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link to="/register">
                <Button className="w-full h-11 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold">
                  Join as Medical Staff
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </Link>
            </div>

            {/* Disposal Staff Card */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-8 hover:border-emerald-300 hover:bg-white hover:shadow-lg transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-11 w-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <Truck className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">Disposal Staff</h3>
                    <p className="text-sm text-slate-500">Process and complete disposal workflows</p>
                  </div>
                </div>

                <ul className="space-y-3 my-6 text-sm text-slate-700">
                  {[
                    'Accept & process incoming hospital requests',
                    'Record certified treatment & disposal methods',
                    'Monitor daily weights and compliance rates',
                    'Maintain end-to-end environmental metrics',
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link to="/register">
                <Button className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold">
                  Join as Disposal Staff
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto py-8 border-t border-slate-200 bg-slate-50 text-center text-sm text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold text-slate-700">
            <Recycle className="h-4 w-4 text-teal-600" />
            <span>AI-Powered Healthcare Waste Management System</span>
          </div>
          <p>Safe, compliant, and sustainable biomedical waste operations.</p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
