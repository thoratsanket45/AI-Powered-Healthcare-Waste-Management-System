import React from 'react';
import { WasteRequest } from '../contexts/WasteContext';
import { useAuth } from '../contexts/AuthContext';
import { downloadWasteManifestPdf } from '../lib/manifestPdf';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { X, CheckCircle2, Leaf, Download } from 'lucide-react';

const getWasteTypeStyle = (type: string): string => {
  switch (type) {
    case 'biohazardous': return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'pharmaceutical': return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'chemical': return 'bg-purple-50 text-purple-700 border-purple-200';
    case 'general': return 'bg-slate-100 text-slate-700 border-slate-200';
    default: return 'bg-slate-100 text-slate-700 border-slate-200';
  }
};

const getStatusStyle = (status: string) => {
  switch (status) {
    case 'pending': return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'in-progress': return 'bg-sky-50 text-sky-700 border-sky-200';
    case 'completed': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    default: return 'bg-slate-100 text-slate-700 border-slate-200';
  }
};

const getUrgencyStyle = (urgency: string): string => {
  switch (urgency) {
    case 'low': return 'bg-slate-100 text-slate-700 border-slate-200';
    case 'medium': return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'high': return 'bg-orange-50 text-orange-700 border-orange-200';
    case 'critical': return 'bg-rose-50 text-rose-700 border-rose-200';
    default: return 'bg-slate-100 text-slate-700 border-slate-200';
  }
};

interface CompletedRequestDetailsModalProps {
  request: WasteRequest;
  onClose: () => void;
}

const CompletedRequestDetailsModal: React.FC<CompletedRequestDetailsModalProps> = ({ request, onClose }) => {
  const { user } = useAuth();
  if (!request) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Completed Request Details</h2>
              <p className="text-xs text-slate-500">Certified disposal record and environmental impact</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} className="rounded-lg text-slate-400 hover:text-slate-600">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="p-6 space-y-5">
          {/* Request Summary */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/70">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              Request Summary
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">Request ID</p>
                <p className="font-mono font-semibold text-slate-900">{request.requestId || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">Status</p>
                <Badge variant="outline" className={`capitalize ${getStatusStyle(request.status)}`}>
                  {request.status}
                </Badge>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">Waste Type</p>
                <Badge variant="outline" className={`capitalize ${getWasteTypeStyle(request.type)}`}>
                  {request.type}
                </Badge>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">Urgency</p>
                <Badge variant="outline" className={`capitalize ${getUrgencyStyle(request.urgency)}`}>
                  {request.urgency}
                </Badge>
              </div>
              <div>
                <p className="text-xs text-slate-500">Quantity</p>
                <p className="font-semibold text-slate-900">{request.quantity} {request.unit}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Department</p>
                <p className="font-semibold text-slate-900">{request.department}</p>
              </div>
              <div className="col-span-1 md:col-span-2">
                <p className="text-xs text-slate-500">Created At</p>
                <p className="font-medium text-slate-800">{new Date(request.createdAt).toLocaleString()}</p>
              </div>
              {request.instructions && (
                <div className="col-span-1 md:col-span-2 bg-white p-3 rounded-lg border border-slate-200/70">
                  <p className="text-xs text-slate-500 mb-1">Special Instructions</p>
                  <p className="font-medium text-slate-800 whitespace-pre-line">{request.instructions}</p>
                </div>
              )}
            </div>
          </div>

          {/* Completion Details */}
          <div className="p-4 bg-emerald-50/70 rounded-xl border border-emerald-200/70">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-3">
              Completion Details
            </h3>
            {request.status === 'completed' && request.completedAt ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="col-span-1 md:col-span-2">
                  <p className="text-xs text-emerald-700/80">Completed At</p>
                  <p className="font-semibold text-slate-900">{new Date(request.completedAt).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-xs text-emerald-700/80">Disposal Method</p>
                  <p className="font-semibold text-slate-900">{request.disposalMethod || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-emerald-700/80">Disposal Location</p>
                  <p className="font-semibold text-slate-900">{request.disposalLocation || 'N/A'}</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-600">Request is not yet completed.</p>
            )}
          </div>

          {/* Environmental Impact */}
          {request.environmentalImpact &&
            (request.environmentalImpact.carbonFootprint ||
              request.environmentalImpact.costEstimate ||
              request.environmentalImpact.recyclingPotential !== undefined) && (
              <div className="p-4 bg-sky-50/70 rounded-xl border border-sky-200/70">
                <div className="flex items-center gap-1.5 mb-3">
                  <Leaf className="h-4 w-4 text-sky-700" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-sky-700">
                    Environmental Impact
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  {request.environmentalImpact.carbonFootprint !== undefined && (
                    <div className="bg-white/80 p-3 rounded-lg border border-sky-100">
                      <p className="text-xs text-slate-500">Carbon Footprint</p>
                      <p className="font-bold text-slate-900 mt-0.5 tabular-nums">
                        {request.environmentalImpact.carbonFootprint.toFixed(2)} kg CO2e
                      </p>
                    </div>
                  )}
                  {request.environmentalImpact.costEstimate !== undefined && (
                    <div className="bg-white/80 p-3 rounded-lg border border-sky-100">
                      <p className="text-xs text-slate-500">Cost Estimate</p>
                      <p className="font-bold text-slate-900 mt-0.5 tabular-nums">
                        ${request.environmentalImpact.costEstimate.toFixed(2)}
                      </p>
                    </div>
                  )}
                  {request.environmentalImpact.recyclingPotential !== undefined && (
                    <div className="bg-white/80 p-3 rounded-lg border border-sky-100">
                      <p className="text-xs text-slate-500">Recycling Potential</p>
                      <p className="font-bold text-slate-900 mt-0.5 tabular-nums">
                        {(request.environmentalImpact.recyclingPotential * 100).toFixed(0)}%
                      </p>
                    </div>
                  )}
                  {request.environmentalImpact.ecoScore !== undefined && (
                    <div className="bg-white/80 p-3 rounded-lg border border-sky-100">
                      <p className="text-xs text-slate-500">Eco Score</p>
                      <p className="font-bold text-emerald-700 mt-0.5 tabular-nums">
                        {request.environmentalImpact.ecoScore}/100
                      </p>
                    </div>
                  )}
                  {request.environmentalImpact.slaMet !== undefined && (
                    <div className="bg-white/80 p-3 rounded-lg border border-sky-100">
                      <p className="text-xs text-slate-500">SLA Compliance</p>
                      <p className={`font-bold mt-0.5 ${request.environmentalImpact.slaMet ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {request.environmentalImpact.slaMet ? 'On Time' : 'Overdue'}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => downloadWasteManifestPdf(request, user?.hospitalName)}
              className="rounded-xl border-teal-200 bg-teal-50/60 text-teal-700 hover:bg-teal-100 font-semibold"
            >
              <Download className="h-4 w-4 mr-2" />
              Download Manifest PDF
            </Button>
            <Button onClick={onClose} className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white">
              Close
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompletedRequestDetailsModal;
