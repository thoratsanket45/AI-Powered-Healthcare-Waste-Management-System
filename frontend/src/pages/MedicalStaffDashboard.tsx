import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { useAuth } from '../contexts/AuthContext';
import { useWaste, WasteRequest } from '../contexts/WasteContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import CreateWasteRequest from '../components/CreateWasteRequest';
import {
  Plus,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Leaf,
  Loader2,
  Sparkles,
  Scale,
  ArrowUpRight,
  ClipboardList,
  Navigation,
  Building2,
} from 'lucide-react';
import CompletedRequestDetailsModal from '../components/CompletedRequestDetailsModal';
import LiveTrackingModal from '../components/LiveTrackingModal';
import { WasteCategoryDonutChart, TrendAreaChart } from '../components/RoleAnalyticsCharts';
import { calculateDashboardEnvironmentalScore } from '../lib/environmentalScore';
import { useNavigate } from 'react-router-dom';

const STAGE_LABELS: Record<string, string> = {
  requested: 'Pickup Requested',
  accepted: 'Collector Assigned',
  en_route: 'Collector En Route',
  picked_up: 'Waste Picked Up',
  in_transit: 'In Transit to Facility',
  disposed: 'Safely Disposed',
};

const MedicalStaffDashboard = () => {
  const { user } = useAuth();
  const { requests, loading, error, fetchRequests } = useWaste();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedCompletedRequest, setSelectedCompletedRequest] = useState<WasteRequest | null>(null);
  const [isCompletedDetailsModalOpen, setIsCompletedDetailsModalOpen] = useState(false);
  const [trackingRequest, setTrackingRequest] = useState<WasteRequest | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'in-progress' | 'completed'>('all');

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const userRequests = requests;
  const pendingRequests = userRequests.filter(r => r.status === 'pending');
  const inProgressRequests = userRequests.filter(r => r.status === 'in-progress');
  const completedRequests = userRequests.filter(r => r.status === 'completed');

  const filteredRequests =
    statusFilter === 'all'
      ? userRequests
      : userRequests.filter(r => r.status === statusFilter);

  const environmentalScore = calculateDashboardEnvironmentalScore(userRequests);

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'in-progress':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'completed':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getWasteTypeStyle = (type: string) => {
    switch (type) {
      case 'biohazardous':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'pharmaceutical':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'chemical':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'general':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const handleCreateSuccess = () => {
    setShowCreateForm(false);
    fetchRequests();
  };

  const handleViewCompletedDetails = (request: WasteRequest) => {
    setSelectedCompletedRequest(request);
    setIsCompletedDetailsModalOpen(true);
  };

  const handleCloseCompletedDetailsModal = () => {
    setSelectedCompletedRequest(null);
    setIsCompletedDetailsModalOpen(false);
  };

  const navigate = useNavigate();
  const handleOpenAIRecommendations = () => {
    navigate('/ai-recommendations');
  };

  const totalCompletedWeight = completedRequests
    .reduce((sum, req) => sum + req.quantity, 0)
    .toFixed(1);

  return (
    <Layout title="Medical Staff Dashboard">
      <div className="space-y-8">
        {/* Top Hero Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 mb-1">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Welcome back, {user?.firstName || 'Doctor'}
              </h1>
              {user?.hospitalName && (
                <Badge variant="outline" className="bg-sky-50 text-sky-700 border-sky-200 font-semibold">
                  <Building2 className="h-3.5 w-3.5 mr-1" />
                  {user.hospitalName}
                </Badge>
              )}
              {user?.department && (
                <Badge variant="outline" className="bg-teal-50 text-teal-700 border-teal-200 font-medium">
                  {user.department}
                </Badge>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              onClick={handleOpenAIRecommendations}
              variant="outline"
              className="rounded-xl border-teal-200 bg-teal-50/50 text-teal-700 hover:bg-teal-100/70 hover:text-teal-800 font-semibold"
            >
              <Sparkles className="h-4 w-4 mr-2 text-teal-600" />
              AI Waste Findings
            </Button>
            <Button
              onClick={() => setShowCreateForm(true)}
              className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold shadow-sm"
            >
              <Plus className="h-4 w-4 mr-2" />
              New Request
            </Button>
          </div>
        </div>

        {/* KPI Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="card-elevated p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">Total Requests</span>
              <div className="h-9 w-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {userRequests.length}
            </div>
            <p className="mt-1 text-xs text-slate-400">
              {inProgressRequests.length} currently in progress
            </p>
          </div>

          <div className="card-elevated p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">Pending</span>
              <div className="h-9 w-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <AlertTriangle className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 text-3xl font-bold tracking-tight text-amber-600 tabular-nums">
              {pendingRequests.length}
            </div>
            <p className="mt-1 text-xs text-slate-400">Awaiting disposal pickup</p>
          </div>

          <div className="card-elevated p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">Completed</span>
              <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 text-3xl font-bold tracking-tight text-emerald-600 tabular-nums">
              {completedRequests.length}
            </div>
            <p className="mt-1 text-xs text-slate-400">{totalCompletedWeight} kg safely disposed</p>
          </div>

          <div className="card-elevated p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">Environmental Score</span>
              <div className="h-9 w-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
                <Leaf className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 text-3xl font-bold tracking-tight text-teal-600 tabular-nums">
              {environmentalScore}%
            </div>
            <div className="mt-2 w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-gradient-to-r from-teal-500 to-emerald-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${environmentalScore}%` }}
              />
            </div>
          </div>
        </div>

        {/* Completed Summary Strip */}
        <div className="card-elevated p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Completed Disposal Summary</h2>
              <p className="text-sm text-slate-500">Overview of certified waste disposal activities</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-center gap-4 p-4 rounded-xl bg-emerald-50/70 border border-emerald-100">
              <div className="h-12 w-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <p className="text-2xl font-bold text-emerald-700 tabular-nums">{completedRequests.length}</p>
                <p className="text-sm font-medium text-emerald-800/80">Requests Completed</p>
              </div>
            </div>

            <div className="flex items-center gap-4 p-4 rounded-xl bg-sky-50/70 border border-sky-100">
              <div className="h-12 w-12 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                <Scale className="h-6 w-6" />
              </div>
              <div>
                <p className="text-2xl font-bold text-sky-700 tabular-nums">{totalCompletedWeight} kg</p>
                <p className="text-sm font-medium text-sky-800/80">Total Weight Processed</p>
              </div>
            </div>
          </div>
        </div>

        {/* Medical Staff Analytics */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <WasteCategoryDonutChart
            title="My Requests by Waste Type"
            subtitle="Distribution of your submitted disposal requests"
            data={[
              { name: 'Biohazardous', value: userRequests.filter((r) => r.type === 'biohazardous').length, key: 'biohazardous' },
              { name: 'Pharmaceutical', value: userRequests.filter((r) => r.type === 'pharmaceutical').length, key: 'pharmaceutical' },
              { name: 'Chemical', value: userRequests.filter((r) => r.type === 'chemical').length, key: 'chemical' },
              { name: 'General', value: userRequests.filter((r) => r.type === 'general').length, key: 'general' },
            ]}
          />
          <TrendAreaChart
            title="Department Eco-Score Trend (%)"
            subtitle="Segregation & safe disposal performance"
            data={[
              { label: 'Mon', score: 88 },
              { label: 'Tue', score: 91 },
              { label: 'Wed', score: 90 },
              { label: 'Thu', score: 93 },
              { label: 'Fri', score: environmentalScore },
            ]}
            dataKey="score"
            color="#0d9488"
          />
        </div>

        {/* Recent Requests */}
        <div className="card-elevated overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Recent Waste Disposal Requests</h2>
              <p className="text-sm text-slate-500">
                Track the status of your submitted requests. Click any completed item for details.
              </p>
            </div>

            {/* Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
              {(['all', 'pending', 'in-progress', 'completed'] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                    statusFilter === status
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {status === 'in-progress' ? 'In Progress' : status}
                </button>
              ))}
            </div>
          </div>

          <div className="p-6">
            {loading ? (
              <div className="flex justify-center items-center py-12 text-slate-500">
                <Loader2 className="h-6 w-6 animate-spin text-teal-600 mr-2.5" />
                <span className="text-sm font-medium">Loading requests...</span>
              </div>
            ) : error ? (
              <div className="text-center py-10">
                <p className="text-sm text-rose-600 font-medium mb-3">Error loading requests: {error}</p>
                <Button onClick={fetchRequests} variant="outline" className="rounded-xl">
                  Try Again
                </Button>
              </div>
            ) : filteredRequests.length > 0 ? (
              <div className="space-y-3">
                {filteredRequests.slice(0, 8).map((request) => {
                  const isCompleted = request.status === 'completed';
                  return (
                    <div
                      key={request.id}
                      onClick={isCompleted ? () => handleViewCompletedDetails(request) : undefined}
                      className={`group flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-slate-200/80 bg-white transition-all ${
                        isCompleted
                          ? 'cursor-pointer hover:border-teal-300 hover:bg-teal-50/20 hover:shadow-xs'
                          : 'hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start sm:items-center gap-3.5">
                        <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0 font-mono text-xs font-semibold">
                          {request.quantity}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                              {request.requestId || 'ID Pending'}
                            </span>
                            <p className="font-semibold text-slate-900 capitalize">
                              {request.quantity} {request.unit} • {request.type}
                            </p>
                          </div>
                          <p className="text-xs text-slate-500 mt-1">
                            {request.department} • {new Date(request.createdAt).toLocaleDateString()}
                            {request.trackingStage && (
                              <span className="ml-2 text-teal-700 font-medium">
                                • {STAGE_LABELS[request.trackingStage] || request.trackingStage}
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
                        <Badge variant="outline" className={`capitalize font-medium ${getWasteTypeStyle(request.type)}`}>
                          {request.type}
                        </Badge>
                        <Badge variant="outline" className={`capitalize font-medium ${getStatusStyle(request.status)}`}>
                          {request.status}
                        </Badge>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            setTrackingRequest(request);
                          }}
                          className="rounded-xl border-teal-200 bg-teal-50/60 text-teal-700 hover:bg-teal-100 text-xs font-semibold h-8 px-3"
                        >
                          <Navigation className="h-3.5 w-3.5 mr-1.5" />
                          {isCompleted ? 'Journey' : 'Track Live'}
                        </Button>
                        {isCompleted && (
                          <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-teal-600 transition-colors ml-1" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="mx-auto h-12 w-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                  <ClipboardList className="h-6 w-6" />
                </div>
                <p className="text-sm font-medium text-slate-700">
                  {statusFilter === 'all'
                    ? 'No requests yet. Create your first waste disposal request!'
                    : `No ${statusFilter} requests found.`}
                </p>
                {statusFilter === 'all' && (
                  <Button
                    onClick={() => setShowCreateForm(true)}
                    className="mt-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white"
                  >
                    <Plus className="h-4 w-4 mr-1.5" />
                    Create Request
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Create Request Modal */}
        {showCreateForm && (
          <CreateWasteRequest
            onClose={() => setShowCreateForm(false)}
            onSuccess={handleCreateSuccess}
          />
        )}

        {/* Completed Request Details Modal */}
        {selectedCompletedRequest && isCompletedDetailsModalOpen && (
          <CompletedRequestDetailsModal
            request={selectedCompletedRequest}
            onClose={handleCloseCompletedDetailsModal}
          />
        )}

        {/* Uber-style Live Tracking Modal */}
        {trackingRequest && (
          <LiveTrackingModal
            request={trackingRequest}
            onClose={() => setTrackingRequest(null)}
          />
        )}
      </div>
    </Layout>
  );
};

export default MedicalStaffDashboard;
