import React, { useEffect, useState } from 'react';
import { WasteRequest, TrackingStage, useWaste } from '../contexts/WasteContext';
import { LiveStreetMap } from './LiveStreetMap';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  X,
  Truck,
  CheckCircle2,
  Clock,
  Navigation,
  RefreshCw,
  ShieldCheck,
  Building2,
  Factory,
  UserCheck,
} from 'lucide-react';

interface LiveTrackingModalProps {
  request: WasteRequest;
  onClose: () => void;
}

const STAGES: { key: TrackingStage; title: string; subtitle: string }[] = [
  { key: 'requested', title: 'Pickup Requested', subtitle: 'Waiting for nearest disposal unit' },
  { key: 'accepted', title: 'Collector Assigned', subtitle: 'Disposal specialist accepted request' },
  { key: 'en_route', title: 'En Route to Department', subtitle: 'Unit heading to pickup zone' },
  { key: 'picked_up', title: 'Waste Collected & Sealed', subtitle: 'Secured in containment unit' },
  { key: 'in_transit', title: 'In Transit to Facility', subtitle: 'Transporting to treatment plant' },
  { key: 'disposed', title: 'Safely Disposed', subtitle: 'Certified treatment completed' },
];

const STAGE_PROGRESS: Record<TrackingStage, number> = {
  requested: 10,
  accepted: 25,
  en_route: 50,
  picked_up: 70,
  in_transit: 85,
  disposed: 100,
};

const LiveTrackingModal: React.FC<LiveTrackingModalProps> = ({ request: initialRequest, onClose }) => {
  const { requests, refreshSingleRequest, subscribeToLiveTracking } = useWaste();
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Always read the latest version from context if available
  const request = requests.find((r) => r.id === initialRequest.id) || initialRequest;

  const currentStage: TrackingStage =
    request.trackingStage ||
    (request.status === 'completed'
      ? 'disposed'
      : request.status === 'in-progress' || request.status === 'processing'
      ? 'accepted'
      : 'requested');

  const stageIndex = STAGES.findIndex((s) => s.key === currentStage);
  const progress = request.progressPercent ?? STAGE_PROGRESS[currentStage] ?? 10;

  // Real-time SSE / cross-tab subscription + 4s fallback refresh
  useEffect(() => {
    const unsubscribe = subscribeToLiveTracking(initialRequest.id);
    const interval = setInterval(() => {
      refreshSingleRequest(initialRequest.id);
    }, 4000);
    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, [initialRequest.id, refreshSingleRequest, subscribeToLiveTracking]);

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    await refreshSingleRequest(initialRequest.id);
    setIsRefreshing(false);
  };

  const etaText =
    currentStage === 'disposed'
      ? 'Completed'
      : currentStage === 'requested'
      ? 'Assigning unit...'
      : request.etaMinutes !== undefined
      ? `${request.etaMinutes} min ETA`
      : 'Live';

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto">
        {/* Top Uber-Style Live Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 sticky top-0 bg-white/95 backdrop-blur-md z-10">
          <div className="flex items-center gap-3">
            <div className="relative h-10 w-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-sm">
              <Navigation className="h-5 w-5" />
              {currentStage !== 'disposed' && (
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 border-2 border-white" />
                </span>
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">Live Waste Tracking</h2>
                <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                  {request.requestId || 'ID Pending'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {request.quantity} {request.unit} • <span className="capitalize">{request.type}</span> • {request.department}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              className="rounded-xl text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="rounded-lg text-slate-400 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Real-Time Interactive Leaflet Street Map */}
          <LiveStreetMap request={request} heightClass="h-64 sm:h-72" />

          {/* Assigned Collector / Vehicle Card */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 flex items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="h-12 w-12 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
                {request.assignedStaffName ? <UserCheck className="h-6 w-6" /> : <Truck className="h-6 w-6" />}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Assigned Disposal Unit
                </p>
                <p className="text-sm font-bold text-slate-900 truncate">
                  {request.assignedStaffName || 'Matching nearest certified collector...'}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  {request.vehicleId && (
                    <Badge variant="outline" className="font-mono text-[11px] bg-white">
                      {request.vehicleId}
                    </Badge>
                  )}
                  <span className="text-xs text-slate-500 capitalize">
                    Urgency: <strong className="text-slate-700">{request.urgency}</strong>
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-center p-4 rounded-xl bg-teal-50/70 border border-teal-200/70">
              <div className="flex items-center justify-between text-xs font-semibold text-teal-800 mb-1.5">
                <span>Journey Progress</span>
                <span className="tabular-nums">{progress}%</span>
              </div>
              <div className="w-full bg-teal-100 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-teal-500 to-emerald-500 h-full rounded-full transition-all duration-700"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>

          {/* Step-by-Step Vertical Timeline */}
          <div className="rounded-xl border border-slate-200/80 p-5 bg-white">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">
              Live Chain-of-Custody Timeline
            </h3>

            <div className="space-y-4">
              {STAGES.map((stage, idx) => {
                const isDone = idx < stageIndex || currentStage === 'disposed';
                const isCurrent = idx === stageIndex && currentStage !== 'disposed';
                const historyEntry = request.trackingHistory
                  ?.slice()
                  .reverse()
                  .find((h) => h.stage === stage.key);

                return (
                  <div key={stage.key} className="flex items-start gap-3.5 relative">
                    {/* Connector line */}
                    {idx < STAGES.length - 1 && (
                      <div
                        className={`absolute left-[13px] top-7 w-0.5 h-6 ${
                          isDone ? 'bg-emerald-400' : 'bg-slate-200'
                        }`}
                      />
                    )}

                    {/* Step Icon */}
                    <div
                      className={`h-7 w-7 rounded-full flex items-center justify-center shrink-0 border-2 transition-colors ${
                        isDone
                          ? 'bg-emerald-500 border-emerald-500 text-white'
                          : isCurrent
                          ? 'bg-teal-50 border-teal-500 text-teal-600'
                          : 'bg-slate-50 border-slate-200 text-slate-400'
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : isCurrent ? (
                        <Clock className="h-3.5 w-3.5 animate-pulse" />
                      ) : idx === 2 ? (
                        <Building2 className="h-3.5 w-3.5" />
                      ) : idx === 5 ? (
                        <Factory className="h-3.5 w-3.5" />
                      ) : (
                        <ShieldCheck className="h-3.5 w-3.5" />
                      )}
                    </div>

                    {/* Step Text */}
                    <div className="flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-1">
                      <div>
                        <p
                          className={`text-sm font-semibold ${
                            isDone || isCurrent ? 'text-slate-900' : 'text-slate-400'
                          }`}
                        >
                          {stage.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {historyEntry?.note || stage.subtitle}
                        </p>
                      </div>
                      {historyEntry?.timestamp && (
                        <span className="font-mono text-[11px] text-slate-400 shrink-0">
                          {new Date(historyEntry.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveTrackingModal;
