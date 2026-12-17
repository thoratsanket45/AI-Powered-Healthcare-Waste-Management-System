import { useState, useEffect, useCallback } from 'react';
import Layout from '../components/Layout';
import { useAuth } from '../contexts/AuthContext';
import { useWaste, WasteRequest, TrackingStage } from '../contexts/WasteContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import ProcessRequestModal from '../components/ProcessRequestModal';
import LiveTrackingModal from '../components/LiveTrackingModal';
import { BarMetricChart, WasteCategoryDonutChart } from '../components/RoleAnalyticsCharts';
import { useToast } from '@/hooks/use-toast';
import {
  CheckCircle2,
  Clock,
  Truck,
  BarChart3,
  Loader2,
  Scale,
  ShieldCheck,
  ArrowRight,
  Navigation,
  MapPin,
  Building2,
  User as UserIcon,
} from 'lucide-react';

const NEXT_STAGE_MAP: Record<string, { stage: TrackingStage; label: string } | undefined> = {
  accepted: { stage: 'en_route', label: 'Head to Dept (En Route)' },
  en_route: { stage: 'picked_up', label: 'Confirm Pickup' },
  picked_up: { stage: 'in_transit', label: 'In Transit to Facility' },
};

const STAGE_BADGE_LABELS: Record<string, string> = {
  accepted: 'Assigned',
  en_route: 'En Route',
  picked_up: 'Picked Up',
  in_transit: 'In Transit',
  disposed: 'Disposed',
};

const DisposalStaffDashboard = () => {
  const { user } = useAuth();
  const {
    requests,
    getPendingRequests,
    fetchPendingRequests,
    updateTrackingStage,
    startLiveTripSimulation,
    stopLiveTripSimulation,
    activeSimulatedIds,
  } = useWaste();
  const { toast } = useToast();
  const [selectedRequest, setSelectedRequest] = useState<string | null>(null);
  const [processingRequestIds, setProcessingRequestIds] = useState<Record<string, boolean>>({});
  const [updatingTrackingId, setUpdatingTrackingId] = useState<string | null>(null);
  const [trackingPreviewRequest, setTrackingPreviewRequest] = useState<WasteRequest | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [selectedRequestToComplete, setSelectedRequestToComplete] = useState<string | null>(null);
  const [isCompletionModalOpen, setIsCompletionModalOpen] = useState<boolean>(false);

  const fetchData = useCallback(() => {
    if (user && user.role === 'disposal') {
      fetchPendingRequests();
    }
  }, [user, fetchPendingRequests]);

  useEffect(() => {
    fetchData();
    const intervalId = setInterval(() => {
      fetchData();
    }, 30000);
    return () => clearInterval(intervalId);
  }, [fetchData]);

  const handleModalClose = () => {
    setSelectedRequest(null);
    setIsModalOpen(false);
    if (selectedRequest) {
      setProcessingRequestIds(prev => {
        const updated = { ...prev };
        delete updated[selectedRequest];
        return updated;
      });
    }
  };

  const handleCompletionModalClose = () => {
    setSelectedRequestToComplete(null);
    setIsCompletionModalOpen(false);
  };

  const handleProcessClick = (requestId: string) => {
    setProcessingRequestIds(prev => ({ ...prev, [requestId]: true }));
    setSelectedRequest(requestId);
    setIsModalOpen(true);
  };

  const handleProcessComplete = (requestId: string, success: boolean) => {
    setProcessingRequestIds(prev => {
      const updated = { ...prev };
      delete updated[requestId];
      return updated;
    });

    if (success) {
      setSelectedRequest(null);
      setIsModalOpen(false);
    }
  };

  const handleCompleteClick = (requestId: string) => {
    setSelectedRequestToComplete(requestId);
    setIsCompletionModalOpen(true);
  };

  const handleCompletionProcessComplete = (_requestId: string, success: boolean) => {
    if (success) {
      handleCompletionModalClose();
    }
  };

  const handleAdvanceStage = async (request: WasteRequest, nextStage: TrackingStage) => {
    setUpdatingTrackingId(request.id);
    try {
      await updateTrackingStage(request.id, { trackingStage: nextStage });
      toast({
        title: 'Live tracking updated',
        description: `Status updated to ${STAGE_BADGE_LABELS[nextStage] || nextStage}`,
      });
    } finally {
      setUpdatingTrackingId(null);
    }
  };

  const handleShareGps = (request: WasteRequest) => {
    if (!navigator.geolocation) {
      toast({
        title: 'GPS unavailable',
        description: 'Your browser does not support geolocation.',
        variant: 'destructive',
      });
      return;
    }
    setUpdatingTrackingId(request.id);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await updateTrackingStage(request.id, {
            trackingStage: request.trackingStage || 'en_route',
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            locationLabel: `Live GPS (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`,
          });
          toast({
            title: 'GPS location shared',
            description: 'Medical staff can now see your updated coordinates.',
          });
        } finally {
          setUpdatingTrackingId(null);
        }
      },
      () => {
        setUpdatingTrackingId(null);
        toast({
          title: 'Location permission denied',
          description: 'Please allow location access to share live GPS.',
          variant: 'destructive',
        });
      }
    );
  };

  const pendingRequests = getPendingRequests();
  const inProgressRequests = requests.filter(r => r.status === 'in-progress');
  const completedToday = requests.filter(
    r =>
      r.status === 'completed' &&
      r.completedAt &&
      new Date(r.completedAt).toDateString() === new Date().toDateString()
  );

  const getUrgencyStyle = (urgency: string) => {
    switch (urgency) {
      case 'low':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      case 'medium':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'high':
        return 'bg-orange-50 text-orange-700 border-orange-200';
      case 'critical':
        return 'bg-rose-50 text-rose-700 border-rose-200';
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

  const completedTodayWeight = completedToday
    .reduce((sum, req) => sum + req.quantity, 0)
    .toFixed(1);

  return (
    <Layout title="Disposal Staff Dashboard">
      <div className="space-y-8">
        {/* Header */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Disposal Operations
              </h1>
              <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 font-medium">
                Live Queue
              </Badge>
            </div>
            <p className="text-sm text-slate-500">
              Welcome back, {user?.firstName} {user?.lastName}. Process incoming requests and log disposal compliance.
            </p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="card-elevated p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">Pending Requests</span>
              <div className="h-9 w-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 text-3xl font-bold tracking-tight text-amber-600 tabular-nums">
              {pendingRequests.length}
            </div>
            <p className="mt-1 text-xs text-slate-400">Ready for pickup</p>
          </div>

          <div className="card-elevated p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">In Progress</span>
              <div className="h-9 w-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
                <Truck className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 text-3xl font-bold tracking-tight text-orange-600 tabular-nums">
              {inProgressRequests.length}
            </div>
            <p className="mt-1 text-xs text-slate-400">Active disposal tasks</p>
          </div>

          <div className="card-elevated p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">Completed Today</span>
              <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 text-3xl font-bold tracking-tight text-emerald-600 tabular-nums">
              {completedToday.length}
            </div>
            <p className="mt-1 text-xs text-slate-400">{completedTodayWeight} kg processed today</p>
          </div>

          <div className="card-elevated p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">Compliance Score</span>
              <div className="h-9 w-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
                <BarChart3 className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 text-3xl font-bold tracking-tight text-teal-600 tabular-nums">
              98%
            </div>
            <div className="mt-2 w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div className="bg-gradient-to-r from-teal-500 to-emerald-500 h-full rounded-full w-[98%]" />
            </div>
          </div>
        </div>

        {/* Pending Requests */}
        <div className="card-elevated overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <h2 className="text-lg font-bold text-slate-900">Pending Disposal Requests</h2>
            <p className="text-sm text-slate-500">Requests waiting to be accepted and processed</p>
          </div>

          <div className="p-6">
            {pendingRequests.length > 0 ? (
              <div className="space-y-3">
                {pendingRequests.map((request) => (
                  <div
                    key={request.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-slate-200/80 bg-white hover:border-slate-300 transition-all"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 font-mono text-xs font-bold">
                        {request.quantity}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-slate-900 capitalize">
                            {request.quantity} {request.unit} • {request.type}
                          </p>
                          {request.requestId && (
                            <Badge variant="outline" className="bg-slate-50 text-slate-700 border-slate-200 font-mono text-[11px]">
                              {request.requestId}
                            </Badge>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 mt-1">
                          {request.hospitalName && (
                            <span className="inline-flex items-center gap-1 font-medium text-teal-700">
                              <Building2 className="h-3.5 w-3.5" />
                              {request.hospitalName}
                            </span>
                          )}
                          {(request.createdByName || request.createdByEmail) && (
                            <span className="inline-flex items-center gap-1 text-slate-700">
                              <UserIcon className="h-3.5 w-3.5 text-slate-400" />
                              {request.createdByName || 'Medical Staff'}
                              {request.createdByEmail ? ` (${request.createdByEmail})` : ''}
                            </span>
                          )}
                          <span className="text-slate-500">
                            {request.department} • {request.createdAt.toLocaleDateString()}
                          </span>
                        </div>
                        {request.instructions && (
                          <p className="text-xs text-slate-600 mt-1.5 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100">
                            <span className="font-semibold text-slate-700">Instructions:</span> {request.instructions}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
                      <Badge variant="outline" className={`capitalize font-medium ${getWasteTypeStyle(request.type)}`}>
                        {request.type}
                      </Badge>
                      <Badge variant="outline" className={`capitalize font-medium ${getUrgencyStyle(request.urgency)}`}>
                        {request.urgency}
                      </Badge>
                      <Button
                        size="sm"
                        onClick={() => handleProcessClick(request.id)}
                        className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold ml-1"
                        disabled={processingRequestIds[request.id]}
                      >
                        {processingRequestIds[request.id] ? (
                          <span className="flex items-center">
                            <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                            Processing
                          </span>
                        ) : (
                          <span className="flex items-center">
                            Process
                            <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                          </span>
                        )}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="mx-auto h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <p className="text-sm font-semibold text-slate-800">All caught up!</p>
                <p className="text-xs text-slate-500 mt-1">No pending disposal requests in the queue.</p>
              </div>
            )}
          </div>
        </div>

        {/* In Progress Requests */}
        {inProgressRequests.length > 0 && (
          <div className="card-elevated overflow-hidden border-orange-200/80">
            <div className="p-6 border-b border-orange-100 bg-orange-50/40">
              <h2 className="text-lg font-bold text-slate-900">In Progress Disposal Requests</h2>
              <p className="text-sm text-slate-600">
                Requests currently in transit or treatment, awaiting final completion log
              </p>
            </div>

            <div className="p-6 space-y-3">
              {inProgressRequests.map((request) => {
                const currentStage = request.trackingStage || 'accepted';
                const nextStep = NEXT_STAGE_MAP[currentStage];
                const isUpdating = updatingTrackingId === request.id;

                return (
                  <div
                    key={request.id}
                    className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 rounded-xl border border-orange-200/80 bg-orange-50/30"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="h-10 w-10 rounded-xl bg-orange-100 text-orange-700 flex items-center justify-center shrink-0 font-mono text-xs font-bold">
                        {request.quantity}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-slate-900 capitalize">
                            {request.quantity} {request.unit} • {request.type}
                          </p>
                          {request.requestId && (
                            <Badge variant="outline" className="bg-white text-slate-700 border-slate-200 font-mono text-[11px]">
                              {request.requestId}
                            </Badge>
                          )}
                          <Badge variant="outline" className="bg-teal-50 text-teal-700 border-teal-200 text-[11px]">
                            {STAGE_BADGE_LABELS[currentStage] || currentStage} • {request.progressPercent ?? 25}%
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 mt-1">
                          {request.hospitalName && (
                            <span className="inline-flex items-center gap-1 font-medium text-teal-700">
                              <Building2 className="h-3.5 w-3.5" />
                              {request.hospitalName}
                            </span>
                          )}
                          {(request.createdByName || request.createdByEmail) && (
                            <span className="inline-flex items-center gap-1 text-slate-700">
                              <UserIcon className="h-3.5 w-3.5 text-slate-400" />
                              {request.createdByName || 'Medical Staff'}
                              {request.createdByEmail ? ` (${request.createdByEmail})` : ''}
                            </span>
                          )}
                          <span className="text-slate-500">
                            {request.department} • {request.createdAt.toLocaleDateString()}
                          </span>
                        </div>
                        {request.instructions && (
                          <p className="text-xs text-slate-600 mt-1.5 bg-white/80 px-2.5 py-1.5 rounded-lg border border-orange-100">
                            <span className="font-semibold">Instructions:</span> {request.instructions}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 self-end lg:self-center">
                      <Badge variant="outline" className={`capitalize font-medium ${getWasteTypeStyle(request.type)}`}>
                        {request.type}
                      </Badge>
                      <Badge variant="outline" className={`capitalize font-medium ${getUrgencyStyle(request.urgency)}`}>
                        {request.urgency}
                      </Badge>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleShareGps(request)}
                        disabled={isUpdating}
                        className="rounded-xl bg-white text-slate-700 border-slate-200 hover:bg-slate-50 text-xs"
                        title="Share live browser GPS"
                      >
                        <MapPin className="h-3.5 w-3.5 mr-1" />
                        GPS
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setTrackingPreviewRequest(request)}
                        className="rounded-xl bg-white text-teal-700 border-teal-200 hover:bg-teal-50 text-xs font-semibold"
                      >
                        <Navigation className="h-3.5 w-3.5 mr-1" />
                        Live Map
                      </Button>

                      {(currentStage === 'accepted' || currentStage === 'en_route') && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            activeSimulatedIds[request.id]
                              ? stopLiveTripSimulation(request.id)
                              : startLiveTripSimulation(request.id, 'to_hospital')
                          }
                          className={`rounded-xl text-xs font-semibold ${
                            activeSimulatedIds[request.id]
                              ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                              : 'bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100'
                          }`}
                        >
                          <Truck className="h-3.5 w-3.5 mr-1" />
                          {activeSimulatedIds[request.id] ? 'Stop Live Trip' : 'Drive to Hospital'}
                        </Button>
                      )}

                      {currentStage === 'picked_up' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            activeSimulatedIds[request.id]
                              ? stopLiveTripSimulation(request.id)
                              : startLiveTripSimulation(request.id, 'to_facility')
                          }
                          className={`rounded-xl text-xs font-semibold ${
                            activeSimulatedIds[request.id]
                              ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                              : 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100'
                          }`}
                        >
                          <Truck className="h-3.5 w-3.5 mr-1" />
                          {activeSimulatedIds[request.id] ? 'Stop Transit' : 'Drive to Facility'}
                        </Button>
                      )}

                      {nextStep ? (
                        <Button
                          size="sm"
                          onClick={() => handleAdvanceStage(request, nextStep.stage)}
                          disabled={isUpdating}
                          className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold"
                        >
                          {isUpdating ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                          ) : (
                            <ArrowRight className="h-3.5 w-3.5 mr-1.5" />
                          )}
                          {nextStep.label}
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => handleCompleteClick(request.id)}
                          className="rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold"
                        >
                          Mark as Completed
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Disposal Staff Shift Analytics */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <BarMetricChart
            title="Shift Queue Breakdown"
            subtitle="Current pending, in-progress, and completed pickups"
            data={[
              { stage: 'Pending', count: pendingRequests.length },
              { stage: 'In Progress', count: inProgressRequests.length },
              { stage: 'Completed Today', count: completedToday.length },
            ]}
            dataKey="count"
            nameKey="stage"
            color="#059669"
          />
          <WasteCategoryDonutChart
            title="Active Load Waste Mix"
            subtitle="Waste types across your active & completed queue"
            data={[
              { name: 'Biohazardous', value: requests.filter((r) => r.type === 'biohazardous').length, key: 'biohazardous' },
              { name: 'Pharmaceutical', value: requests.filter((r) => r.type === 'pharmaceutical').length, key: 'pharmaceutical' },
              { name: 'Chemical', value: requests.filter((r) => r.type === 'chemical').length, key: 'chemical' },
              { name: 'General', value: requests.filter((r) => r.type === 'general').length, key: 'general' },
            ]}
          />
        </div>

        {/* Today's Summary */}
        <div className="card-elevated p-6">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-slate-900">Today's Summary</h2>
            <p className="text-sm text-slate-500">Overview of today's certified disposal activities</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center gap-4 p-4 rounded-xl bg-emerald-50/70 border border-emerald-100">
              <div className="h-11 w-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold text-emerald-700 tabular-nums">{completedToday.length}</p>
                <p className="text-xs font-medium text-emerald-800/80">Requests Completed</p>
              </div>
            </div>

            <div className="flex items-center gap-4 p-4 rounded-xl bg-sky-50/70 border border-sky-100">
              <div className="h-11 w-11 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                <Scale className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold text-sky-700 tabular-nums">{completedTodayWeight} kg</p>
                <p className="text-xs font-medium text-sky-800/80">Total Weight</p>
              </div>
            </div>

            <div className="flex items-center gap-4 p-4 rounded-xl bg-teal-50/70 border border-teal-100">
              <div className="h-11 w-11 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold text-teal-700 tabular-nums">98%</p>
                <p className="text-xs font-medium text-teal-800/80">Compliance Rate</p>
              </div>
            </div>
          </div>
        </div>

        {/* Process Request Modal */}
        {selectedRequest && isModalOpen && (
          <ProcessRequestModal
            requestId={selectedRequest}
            onClose={handleModalClose}
            onProcessComplete={handleProcessComplete}
            actionType="process"
          />
        )}

        {/* Complete Request Modal */}
        {selectedRequestToComplete && isCompletionModalOpen && (
          <ProcessRequestModal
            requestId={selectedRequestToComplete}
            onClose={handleCompletionModalClose}
            onProcessComplete={handleCompletionProcessComplete}
            actionType="complete"
          />
        )}

        {/* Live Tracking Map Preview Modal */}
        {trackingPreviewRequest && (
          <LiveTrackingModal
            request={trackingPreviewRequest}
            onClose={() => setTrackingPreviewRequest(null)}
          />
        )}
      </div>
    </Layout>
  );
};

export default DisposalStaffDashboard;
