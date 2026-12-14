import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import { useWaste, WasteRequest, TrackingStage } from '../contexts/WasteContext';
import { useAuth } from '../contexts/AuthContext';
import { LiveStreetMap } from '../components/LiveStreetMap';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Navigation,
  RefreshCw,
  Truck,
  CheckCircle2,
  Clock,
  PackageCheck,
  Building2,
  Factory,
  UserCheck,
} from 'lucide-react';

const TRACKER_STEPS: { key: TrackingStage; label: string; short: string }[] = [
  { key: 'requested', label: 'Pending', short: 'Pending' },
  { key: 'accepted', label: 'Assigned', short: 'Assigned' },
  { key: 'en_route', label: 'On the Way', short: 'On the Way' },
  { key: 'picked_up', label: 'Collected', short: 'Collected' },
  { key: 'in_transit', label: 'In Transit', short: 'In Transit' },
  { key: 'disposed', label: 'Delivered', short: 'Delivered' },
];

const STAGE_PROGRESS: Record<TrackingStage, number> = {
  requested: 10,
  accepted: 25,
  en_route: 50,
  picked_up: 70,
  in_transit: 85,
  disposed: 100,
};

function getStageBadgeStyle(stage: TrackingStage): string {
  switch (stage) {
    case 'requested':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'accepted':
    case 'en_route':
      return 'bg-teal-50 text-teal-700 border-teal-200';
    case 'picked_up':
    case 'in_transit':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    case 'disposed':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

const LiveTrackingPage: React.FC = () => {
  const { user } = useAuth();
  const { requests, fetchRequests, fetchPendingRequests, refreshSingleRequest, subscribeToLiveTracking } = useWaste();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    if (user?.role === 'disposal' || user?.role === 'disposal_supervisor') {
      fetchPendingRequests(true);
    } else {
      fetchRequests();
    }
  }, [user?.role, fetchRequests, fetchPendingRequests]);

  const selectedRequest: WasteRequest | undefined =
    requests.find((r) => r.id === selectedId) || requests[0];

  // Real-time SSE / cross-tab subscription + 4s fallback refresh
  useEffect(() => {
    if (!selectedRequest?.id) return;
    const unsubscribe = subscribeToLiveTracking(selectedRequest.id);
    const interval = setInterval(() => {
      refreshSingleRequest(selectedRequest.id);
    }, 4000);
    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, [selectedRequest?.id, refreshSingleRequest, subscribeToLiveTracking]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    if (user?.role === 'disposal') {
      await fetchPendingRequests(true);
    } else {
      await fetchRequests();
    }
    setIsRefreshing(false);
  };

  const currentStage: TrackingStage =
    selectedRequest?.trackingStage ||
    (selectedRequest?.status === 'completed'
      ? 'disposed'
      : selectedRequest?.status === 'in-progress' || selectedRequest?.status === 'processing'
      ? 'accepted'
      : 'requested');

  const stageIndex = TRACKER_STEPS.findIndex((s) => s.key === currentStage);
  const progress = selectedRequest?.progressPercent ?? STAGE_PROGRESS[currentStage] ?? 10;
  const vehiclePos = getVehiclePosition(progress);

  return (
    <Layout title="Live Waste Collection Tracking">
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold mb-2 border border-teal-200/70">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Live GPS & Chain-of-Custody
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Live Waste Collection Tracker
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Track disposal staff, active pickups, and delivery status in real time.
            </p>
          </div>

          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="rounded-xl self-start sm:self-center"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh Live Map
          </Button>
        </div>

        {requests.length === 0 ? (
          <div className="card-elevated p-12 text-center">
            <Navigation className="h-10 w-10 text-slate-300 mx-auto mb-3" />
            <p className="text-base font-semibold text-slate-700">No waste collection requests to track yet.</p>
            <p className="text-sm text-slate-500 mt-1">
              Create a disposal request from your dashboard to see live tracking here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column: Active Requests List */}
            <div className="card-elevated p-4 space-y-3 max-h-[680px] overflow-y-auto">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 px-2 pt-1">
                Collection Requests ({requests.length})
              </h2>

              {requests.map((req) => {
                const st: TrackingStage =
                  req.trackingStage ||
                  (req.status === 'completed'
                    ? 'disposed'
                    : req.status === 'in-progress' || req.status === 'processing'
                    ? 'accepted'
                    : 'requested');
                const isSelected = selectedRequest?.id === req.id;

                return (
                  <button
                    key={req.id}
                    onClick={() => setSelectedId(req.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-all ${
                      isSelected
                        ? 'border-teal-500 bg-teal-50/50 shadow-xs'
                        : 'border-slate-200/80 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="font-mono text-xs font-bold text-slate-700">
                        {req.requestId || 'Pending ID'}
                      </span>
                      <Badge variant="outline" className={`text-[11px] ${getStageBadgeStyle(st)}`}>
                        {TRACKER_STEPS.find((s) => s.key === st)?.label || st}
                      </Badge>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 capitalize">
                      {req.quantity} {req.unit} • {req.type}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {req.department} • {req.assignedStaffName ? `Collector: ${req.assignedStaffName}` : 'Awaiting collector'}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Right 2 Columns: Live Map + Domino's-Style Tracker */}
            {selectedRequest && (
              <div className="lg:col-span-2 space-y-6">
                {/* Domino's-Style Horizontal Progress Tracker */}
                <div className="card-elevated p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                    <div>
                      <span className="font-mono text-xs font-semibold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-md">
                        {selectedRequest.requestId || 'LIVE'}
                      </span>
                      <h2 className="text-lg font-bold text-slate-900 mt-2">
                        {TRACKER_STEPS[stageIndex]?.label} — {selectedRequest.department}
                      </h2>
                    </div>
                    <div className="text-right">
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-900 text-white text-xs font-bold tabular-nums">
                        <Clock className="h-3.5 w-3.5 text-teal-400" />
                        {currentStage === 'disposed'
                          ? 'Delivered'
                          : currentStage === 'requested'
                          ? 'Assigning...'
                          : `${selectedRequest.etaMinutes ?? 8} min ETA`}
                      </span>
                    </div>
                  </div>

                  {/* Domino's-style 6-step horizontal bar */}
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {TRACKER_STEPS.map((step, idx) => {
                      const done = idx < stageIndex || currentStage === 'disposed';
                      const active = idx === stageIndex && currentStage !== 'disposed';
                      return (
                        <div key={step.key} className="flex flex-col items-center text-center">
                          <div
                            className={`w-full h-2 rounded-full mb-2 transition-all ${
                              done
                                ? 'bg-emerald-500'
                                : active
                                ? 'bg-teal-500 animate-pulse'
                                : 'bg-slate-200'
                            }`}
                          />
                          <span
                            className={`text-[11px] font-semibold ${
                              done || active ? 'text-slate-900' : 'text-slate-400'
                            }`}
                          >
                            {step.short}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Real-Time Interactive Leaflet Street Map */}
                <LiveStreetMap request={selectedRequest} heightClass="h-72 sm:h-80" />

                {/* Collector & Status Details */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="card-elevated p-4 flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                      {selectedRequest.assignedStaffName ? <UserCheck className="h-5 w-5" /> : <Truck className="h-5 w-5" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase text-slate-400">Collector</p>
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {selectedRequest.assignedStaffName || 'Assigning nearest unit'}
                      </p>
                    </div>
                  </div>

                  <div className="card-elevated p-4 flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase text-slate-400">Pickup Zone</p>
                      <p className="text-sm font-bold text-slate-900">{selectedRequest.department}</p>
                    </div>
                  </div>

                  <div className="card-elevated p-4 flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                      {currentStage === 'disposed' ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : currentStage === 'picked_up' ? (
                        <PackageCheck className="h-5 w-5" />
                      ) : (
                        <Factory className="h-5 w-5" />
                      )}
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase text-slate-400">Destination</p>
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {selectedRequest.disposalLocation || 'Treatment Facility'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default LiveTrackingPage;
