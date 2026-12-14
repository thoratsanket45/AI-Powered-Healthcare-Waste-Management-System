import * as React from 'react';
import { useWaste } from '../contexts/WasteContext';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { X, Loader2, Truck, CheckCircle2 } from 'lucide-react';

const DISPOSAL_METHODS = {
  biohazardous: [
    'Autoclave and Shred',
    'Incineration',
    'Chemical Treatment',
    'Irradiation'
  ],
  pharmaceutical: [
    'High-Temperature Incineration',
    'Controlled Substance Destruction',
    'Return to Manufacturer',
    'Chemical Neutralization'
  ],
  chemical: [
    'Chemical Neutralization',
    'Secure Landfill',
    'Incineration',
    'Distillation Recovery'
  ],
  general: [
    'Autoclave and Landfill',
    'Shredding and Landfill',
    'Recycling',
    'Standard Disposal'
  ]
};

const getWasteTypeStyle = (type: string): string => {
  switch (type) {
    case 'biohazardous': return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'pharmaceutical': return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'chemical': return 'bg-purple-50 text-purple-700 border-purple-200';
    case 'general': return 'bg-slate-100 text-slate-700 border-slate-200';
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

interface ProcessRequestModalProps {
  requestId: string;
  onClose: () => void;
  onProcessComplete: (requestId: string, success: boolean) => void;
  actionType: 'process' | 'complete';
}

function ProcessRequestModal(props: ProcessRequestModalProps) {
  const { requestId, onClose, onProcessComplete, actionType } = props;

  const { requests, updateRequestStatus } = useWaste();
  const { user } = useAuth();
  const { toast } = useToast();

  const [isLoading, setIsLoading] = React.useState(false);
  const [isModalReady, setIsModalReady] = React.useState(false);
  const [modalError, setModalError] = React.useState<string | null>(null);
  const [formData, setFormData] = React.useState({
    disposalMethod: '',
    disposalLocation: '',
    notes: ''
  });

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setIsModalReady(true);
    }, 100);

    return () => {
      clearTimeout(timer);
    };
  }, [requestId, requests]);

  React.useEffect(() => {
    setModalError(null);
  }, [requestId]);

  const request = requests.find(r => r.id === requestId);

  const handleStartProcessing = async () => {
    if (!request) return;

    try {
      setIsLoading(true);
      setModalError(null);

      await updateRequestStatus(requestId, 'in-progress', {
        assignedTo: user?.id
      });

      toast({
        title: "Request accepted",
        description: "You have started processing this disposal request.",
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to start processing';
      setModalError(message);
      toast({
        title: "Error",
        description: "Failed to start processing the request. Please try again.",
        variant: "destructive",
      });
      onProcessComplete(requestId, false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleComplete = async () => {
    if (!request) return;

    if (!formData.disposalMethod || !formData.disposalLocation) {
      toast({
        title: "Missing information",
        description: "Please fill in the disposal method and location.",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsLoading(true);
      setModalError(null);

      await updateRequestStatus(requestId, 'completed', {
        disposalMethod: formData.disposalMethod,
        disposalLocation: formData.disposalLocation,
        assignedTo: user?.id
      });

      toast({
        title: "Request completed",
        description: "The waste disposal has been marked as completed.",
      });

      onProcessComplete(requestId, true);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to complete request';
      setModalError(message);
      toast({
        title: "Error",
        description: "Failed to complete the request. Please try again.",
        variant: "destructive",
      });
      onProcessComplete(requestId, false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleModalClose = () => {
    if (!isLoading) {
      onClose();
    } else {
      toast({
        title: "Processing in progress",
        description: "Please wait until the current operation completes.",
      });
    }
  };

  if (!request) {
    return null;
  }

  if (!isModalReady) {
    return (
      <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
        <div className="bg-white p-6 rounded-2xl shadow-xl flex items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
          <p className="text-sm font-medium text-slate-700">Loading request details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              {actionType === 'process' ? <Truck className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {actionType === 'process' ? 'Process Disposal Request' : 'Complete Disposal Request'}
              </h2>
              <p className="text-xs text-slate-500">
                {actionType === 'process'
                  ? 'Review and accept the waste disposal request'
                  : 'Enter certified disposal details to complete the request'}
              </p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={handleModalClose} disabled={isLoading} className="rounded-lg text-slate-400 hover:text-slate-600">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="p-6 space-y-6">
          {modalError && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-700">
              {modalError}
            </div>
          )}

          {/* Request Details */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/70">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              Request Details
            </h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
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
              <div className="col-span-2">
                <p className="text-xs text-slate-500">Created</p>
                <p className="font-medium text-slate-800">{request.createdAt.toLocaleString()}</p>
              </div>
              {request.instructions && (
                <div className="col-span-2 bg-white p-3 rounded-lg border border-slate-200/70">
                  <p className="text-xs text-slate-500 mb-1">Special Instructions</p>
                  <p className="font-medium text-slate-800 whitespace-pre-line">{request.instructions}</p>
                </div>
              )}
            </div>
          </div>

          {request.status === 'pending' ? (
            <div className="space-y-4">
              <p className="text-sm text-slate-600">
                Click "Start Processing" to accept this request and begin disposal procedures.
              </p>
              <Button
                onClick={handleStartProcessing}
                className="w-full h-11 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Starting...
                  </>
                ) : (
                  'Start Processing'
                )}
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="disposalMethod" className="text-slate-700 font-medium">Disposal Method *</Label>
                <Select
                  value={formData.disposalMethod}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, disposalMethod: value }))}
                  disabled={isLoading}
                >
                  <SelectTrigger className="h-11 rounded-xl border-slate-200">
                    <SelectValue placeholder="Select disposal method" />
                  </SelectTrigger>
                  <SelectContent>
                    {DISPOSAL_METHODS[request.type].map((method) => (
                      <SelectItem key={method} value={method}>
                        {method}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="disposalLocation" className="text-slate-700 font-medium">Disposal Location *</Label>
                <Input
                  id="disposalLocation"
                  value={formData.disposalLocation}
                  onChange={(e) => setFormData(prev => ({ ...prev, disposalLocation: e.target.value }))}
                  disabled={isLoading}
                  placeholder="Enter disposal facility or location"
                  className="h-11 rounded-xl border-slate-200"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="notes" className="text-slate-700 font-medium">Additional Notes</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  disabled={isLoading}
                  placeholder="Enter any additional notes about the disposal process"
                  rows={3}
                  className="rounded-xl border-slate-200"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button type="button" variant="outline" onClick={handleModalClose} disabled={isLoading} className="rounded-xl">
                  Cancel
                </Button>
                <Button
                  onClick={handleComplete}
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Completing...
                    </>
                  ) : (
                    'Mark as Completed'
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ProcessRequestModal;
