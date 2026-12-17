import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  wasteRequestService,
  WasteRequestData,
  TrackingStage,
  TrackingEvent,
  TrackingLocation,
} from '../services/api';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from './AuthContext';
import { calculateRequestEnvironmentalImpact } from '../lib/environmentalScore';

export type { TrackingStage, TrackingEvent, TrackingLocation };

export interface WasteRequest {
  id: string;
  requestId?: string;
  type: 'biohazardous' | 'pharmaceutical' | 'chemical' | 'general';
  quantity: number;
  unit: string;
  department: string;
  urgency: 'low' | 'medium' | 'high' | 'critical';
  instructions: string;
  status: 'pending' | 'processing' | 'completed' | 'in-progress';
  trackingStage?: TrackingStage;
  assignedStaffName?: string;
  vehicleId?: string;
  etaMinutes?: number;
  progressPercent?: number;
  currentLocation?: TrackingLocation;
  trackingHistory?: TrackingEvent[];
  createdBy: string;
  createdByName?: string;
  createdByEmail?: string;
  hospitalName?: string;
  createdAt: Date;
  assignedTo?: string;
  completedAt?: Date;
  disposalMethod?: string;
  disposalLocation?: string;
  environmentalImpact?: {
    carbonFootprint?: number;
    costEstimate?: number;
    recyclingPotential?: number;
    ecoScore?: number;
    slaMet?: boolean;
    weightKg?: number;
  };
}

interface WasteContextType {
  requests: WasteRequest[];
  loading: boolean;
  error: string | null;
  addRequest: (request: Omit<WasteRequest, 'id' | 'createdAt' | 'status' | 'requestId'>) => Promise<void>;
  updateRequestStatus: (id: string, status: WasteRequest['status'], updates?: Partial<WasteRequest>) => Promise<WasteRequest>;
  updateTrackingStage: (
    id: string,
    payload: {
      trackingStage: TrackingStage;
      locationLabel?: string;
      etaMinutes?: number;
      progressPercent?: number;
      lat?: number;
      lng?: number;
      speedKmh?: number;
      heading?: number;
      distanceRemainingKm?: number;
      note?: string;
    }
  ) => Promise<WasteRequest>;
  subscribeToLiveTracking: (id: string) => () => void;
  startLiveTripSimulation: (id: string, leg: 'to_hospital' | 'to_facility') => void;
  stopLiveTripSimulation: (id: string) => void;
  activeSimulatedIds: Record<string, boolean>;
  refreshSingleRequest: (id: string) => Promise<WasteRequest | null>;
  getRequestsByUser: (userId: string) => WasteRequest[];
  getPendingRequests: () => WasteRequest[];
  fetchRequests: () => Promise<void>;
  fetchPendingRequests: (forceRefresh?: boolean) => Promise<void>;
}

const WasteContext = createContext<WasteContextType | undefined>(undefined);

export const useWaste = () => {
  const context = useContext(WasteContext);
  if (context === undefined) {
    throw new Error('useWaste must be used within a WasteProvider');
  }
  return context;
};

const isDemoMode = () => localStorage.getItem('token') === 'demo-token';

const DEMO_STORAGE_KEY = 'demoWasteRequests';

const getInitialDemoRequests = (): WasteRequest[] => {
  const saved = localStorage.getItem(DEMO_STORAGE_KEY);
  if (saved) {
    try {
      return (JSON.parse(saved) as Array<WasteRequest & { createdAt: string; completedAt?: string }>).map((r) => ({
        ...r,
        createdAt: new Date(r.createdAt),
        completedAt: r.completedAt ? new Date(r.completedAt) : undefined,
      }));
    } catch {
      // fall through to seed
    }
  }

  const now = Date.now();
  const seed: WasteRequest[] = [
    {
      id: 'demo-req-1',
      requestId: 'HWM-2026-001',
      type: 'biohazardous',
      quantity: 12.5,
      unit: 'kg',
      department: 'ICU',
      urgency: 'high',
      instructions: 'Double-bagged infectious dressings and sharps container.',
      status: 'in-progress',
      trackingStage: 'en_route',
      assignedStaffName: 'Arjun Mehta',
      vehicleId: 'MED-UNIT-04',
      etaMinutes: 5,
      progressPercent: 50,
      currentLocation: {
        label: 'Approaching ICU Pickup Zone',
        lat: 19.0748,
        lng: 72.876,
        updatedAt: new Date(now - 2 * 60000),
      },
      trackingHistory: [
        { stage: 'requested', label: 'Pickup Requested', note: 'Submitted from ICU', timestamp: new Date(now - 15 * 60000) },
        { stage: 'accepted', label: 'Collector Assigned', note: 'Assigned to Arjun Mehta (MED-UNIT-04)', timestamp: new Date(now - 10 * 60000) },
        { stage: 'en_route', label: 'Collector En Route', note: 'Approaching ICU Pickup Zone', timestamp: new Date(now - 3 * 60000) },
      ],
      createdBy: 'demo-medical-1',
      assignedTo: 'demo-disposal-1',
      createdAt: new Date(now - 15 * 60000),
    },
    {
      id: 'demo-req-2',
      requestId: 'HWM-2026-002',
      type: 'pharmaceutical',
      quantity: 4,
      unit: 'boxes',
      department: 'Pharmacy',
      urgency: 'medium',
      instructions: 'Expired antibiotic vials sealed in tamper-proof bin.',
      status: 'pending',
      trackingStage: 'requested',
      etaMinutes: 15,
      progressPercent: 10,
      currentLocation: {
        label: 'Pharmacy Waste Station',
        lat: 19.076,
        lng: 72.8777,
        updatedAt: new Date(now - 8 * 60000),
      },
      trackingHistory: [
        { stage: 'requested', label: 'Pickup Requested', note: 'Submitted from Pharmacy', timestamp: new Date(now - 8 * 60000) },
      ],
      createdBy: 'demo-medical-1',
      createdAt: new Date(now - 8 * 60000),
    },
    {
      id: 'demo-req-3',
      requestId: 'HWM-2026-003',
      type: 'general',
      quantity: 18,
      unit: 'kg',
      department: 'Emergency',
      urgency: 'low',
      instructions: 'Non-hazardous packaging and general clinical waste.',
      status: 'completed',
      trackingStage: 'disposed',
      assignedStaffName: 'Arjun Mehta',
      vehicleId: 'MED-UNIT-04',
      etaMinutes: 0,
      progressPercent: 100,
      disposalMethod: 'Autoclave and Landfill',
      disposalLocation: 'Central Bio-Treatment Facility',
      completedAt: new Date(now - 2 * 3600000),
      environmentalImpact: {
        carbonFootprint: 3.42,
        costEstimate: 90,
        recyclingPotential: 0.7,
      },
      currentLocation: {
        label: 'Central Bio-Treatment Facility',
        lat: 19.085,
        lng: 72.888,
        updatedAt: new Date(now - 2 * 3600000),
      },
      trackingHistory: [
        { stage: 'requested', label: 'Pickup Requested', note: 'Submitted from Emergency', timestamp: new Date(now - 4 * 3600000) },
        { stage: 'accepted', label: 'Collector Assigned', note: 'Assigned to Arjun Mehta', timestamp: new Date(now - 3.5 * 3600000) },
        { stage: 'en_route', label: 'Collector En Route', note: 'Heading to Emergency', timestamp: new Date(now - 3.2 * 3600000) },
        { stage: 'picked_up', label: 'Waste Picked Up', note: 'Collected from Emergency', timestamp: new Date(now - 2.8 * 3600000) },
        { stage: 'in_transit', label: 'In Transit to Facility', note: 'En route to Central Bio-Treatment Facility', timestamp: new Date(now - 2.4 * 3600000) },
        { stage: 'disposed', label: 'Safely Disposed', note: 'Autoclave and Landfill at Central Bio-Treatment Facility', timestamp: new Date(now - 2 * 3600000) },
      ],
      createdBy: 'demo-medical-1',
      assignedTo: 'demo-disposal-1',
      createdAt: new Date(now - 4 * 3600000),
    },
  ];

  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(seed));
  return seed;
};

const saveDemoRequests = (reqs: WasteRequest[]) => {
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(reqs));
};

const DEMO_STAGE_DEFAULTS: Record<TrackingStage, { label: string; eta: number; progress: number; loc: string }> = {
  requested: { label: 'Pickup Requested', eta: 15, progress: 10, loc: 'Awaiting Collector Assignment' },
  accepted: { label: 'Collector Assigned', eta: 12, progress: 25, loc: 'Dispatch Bay • Preparing Containment Unit' },
  en_route: { label: 'Collector En Route', eta: 5, progress: 50, loc: 'Approaching Hospital Pickup Zone' },
  picked_up: { label: 'Waste Picked Up', eta: 8, progress: 70, loc: 'Collected & Sealed from Department' },
  in_transit: { label: 'In Transit to Facility', eta: 4, progress: 85, loc: 'En Route to Certified Treatment Facility' },
  disposed: { label: 'Safely Disposed', eta: 0, progress: 100, loc: 'Certified Treatment Facility' },
};

const inferTrackingStage = (data: WasteRequestData): TrackingStage => {
  if (data.trackingStage) return data.trackingStage;
  if (data.status === 'completed') return 'disposed';
  if (data.status === 'processing') return 'accepted';
  return 'requested';
};

export const WasteProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [requests, setRequests] = useState<WasteRequest[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const { user } = useAuth();

  const [lastFetchTime, setLastFetchTime] = useState<number>(0);
  const CACHE_DURATION = 10000;

  const mapRequestData = useCallback((data: WasteRequestData): WasteRequest => {
    const populatedCreator =
      data.createdBy && typeof data.createdBy === 'object' ? data.createdBy : undefined;
    const creatorId =
      typeof data.createdBy === 'string'
        ? data.createdBy
        : populatedCreator?._id || populatedCreator?.id || '';
    const creatorName =
      data.createdByName ||
      (populatedCreator
        ? `${populatedCreator.firstName || ''} ${populatedCreator.lastName || ''}`.trim()
        : undefined);
    const creatorEmail = data.createdByEmail || populatedCreator?.email;
    const resolvedHospitalName = data.hospitalName || populatedCreator?.hospitalName;

    return {
      id: data._id || data.id,
      requestId: data.requestId,
      type: data.wasteType as WasteRequest['type'],
      quantity: data.quantity,
      unit: data.unit,
      department: data.department,
      urgency: data.urgency as WasteRequest['urgency'],
      instructions: data.instructions || '',
      status: data.status === 'processing' ? 'in-progress' : (data.status as WasteRequest['status']),
      trackingStage: inferTrackingStage(data),
      assignedStaffName: data.assignedStaffName,
      vehicleId: data.vehicleId,
      etaMinutes: data.etaMinutes,
      progressPercent: data.progressPercent,
      currentLocation: data.currentLocation,
      trackingHistory: data.trackingHistory,
      createdBy: creatorId,
      createdByName: creatorName,
      createdByEmail: creatorEmail,
      hospitalName: resolvedHospitalName,
      createdAt: new Date(data.createdAt),
      assignedTo: data.assignedTo,
      completedAt: data.completedAt ? new Date(data.completedAt) : undefined,
      disposalMethod: data.disposalMethod,
      disposalLocation: data.disposalLocation,
      environmentalImpact: data.environmentalImpact,
    };
  }, []);

  const fetchRequests = useCallback(async () => {
    if (isDemoMode()) {
      setRequests(getInitialDemoRequests());
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response =
        user?.role === 'hospital_admin' || user?.role === 'super_admin'
          ? await wasteRequestService.getHospitalRequests()
          : user?.role === 'disposal_supervisor'
          ? await wasteRequestService.getAllDisposalRequests()
          : await wasteRequestService.getMyRequests();
      if (response.success && response.requests) {
        const mappedRequests = response.requests.map(mapRequestData);
        setRequests(mappedRequests);
      } else {
        setError(response.message || 'Failed to fetch requests');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'An error occurred while fetching requests';
      setError(msg);
      toast({
        title: "Error",
        description: msg || 'Failed to load waste requests',
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast, mapRequestData, user?.role]);

  const fetchPendingRequests = useCallback(async (forceRefresh = false) => {
    if (isDemoMode()) {
      setRequests(getInitialDemoRequests());
      return;
    }
    const now = Date.now();
    if (!forceRefresh && now - lastFetchTime < CACHE_DURATION) {
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response =
        user?.role === 'disposal_supervisor' || user?.role === 'super_admin'
          ? await wasteRequestService.getAllDisposalRequests()
          : await wasteRequestService.getPendingRequests();
      if (response.success && response.requests) {
        const mappedRequests = response.requests.map(mapRequestData);
        setRequests(mappedRequests);
        setLastFetchTime(now);
      } else {
        setError(response.message || 'Failed to fetch pending requests');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'An error occurred while fetching pending requests';
      setError(msg);
      toast({
        title: "Error",
        description: msg || 'Failed to load pending waste requests',
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast, lastFetchTime, CACHE_DURATION, mapRequestData, user?.role]);

  useEffect(() => {
    if (user) {
      if (user.role === 'medical' || user.role === 'hospital_admin' || user.role === 'super_admin') {
        fetchRequests();
      } else if (user.role === 'disposal' || user.role === 'disposal_supervisor') {
        fetchPendingRequests();
      }
    }
  }, [user, fetchRequests, fetchPendingRequests]);

  const addRequest = async (request: Omit<WasteRequest, 'id' | 'createdAt' | 'status' | 'requestId'>) => {
    if (isDemoMode()) {
      const current = getInitialDemoRequests();
      const now = new Date();
      const newReq: WasteRequest = {
        ...request,
        id: `demo-req-${Date.now()}`,
        requestId: `HWM-2026-${String(current.length + 1).padStart(3, '0')}`,
        status: 'pending',
        trackingStage: 'requested',
        etaMinutes: 15,
        progressPercent: 10,
        currentLocation: { label: `${request.department} Waste Station`, lat: 19.076, lng: 72.8777, updatedAt: now },
        trackingHistory: [{ stage: 'requested', label: 'Pickup Requested', note: `Submitted from ${request.department}`, timestamp: now }],
        createdAt: now,
      };
      const updated = [newReq, ...current];
      saveDemoRequests(updated);
      setRequests(updated);
      return;
    }
    setLoading(true);
    try {
      const requestData = {
        wasteType: request.type,
        quantity: request.quantity,
        unit: request.unit,
        department: request.department,
        urgency: request.urgency,
        instructions: request.instructions
      };

      const response = await wasteRequestService.createRequest(requestData);

      if (response.success && response.request) {
        const newRequest = mapRequestData(response.request);
        setRequests(prev => [newRequest, ...prev]);
        return;
      } else {
        throw new Error(response.message || 'Failed to create request');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'An error occurred';
      toast({
        title: "Error creating request",
        description: msg,
        variant: "destructive",
      });
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateRequestStatus = async (id: string, status: WasteRequest['status'], updates?: Partial<WasteRequest>) => {
    if (isDemoMode()) {
      const current = getInitialDemoRequests();
      const now = new Date();
      let updatedReq: WasteRequest | undefined;
      const next = current.map((req) => {
        if (req.id !== id) return req;
        if (status === 'in-progress') {
          updatedReq = {
            ...req,
            status: 'in-progress',
            trackingStage: 'accepted',
            assignedTo: 'demo-disposal-1',
            assignedStaffName: 'Arjun Mehta',
            vehicleId: 'MED-UNIT-04',
            etaMinutes: 12,
            progressPercent: 25,
            currentLocation: { label: 'Dispatch Bay • Preparing Containment Unit', lat: 19.0725, lng: 72.8735, updatedAt: now },
            trackingHistory: [...(req.trackingHistory || []), { stage: 'accepted', label: 'Collector Assigned', note: 'Assigned to Arjun Mehta (MED-UNIT-04)', timestamp: now }],
          };
          return updatedReq;
        }
        updatedReq = {
          ...req,
          status: 'completed',
          trackingStage: 'disposed',
          disposalMethod: updates?.disposalMethod,
          disposalLocation: updates?.disposalLocation,
          completedAt: now,
          etaMinutes: 0,
          progressPercent: 100,
          environmentalImpact: calculateRequestEnvironmentalImpact({
            wasteType: req.type,
            quantity: req.quantity,
            unit: req.unit,
            disposalMethod: updates?.disposalMethod,
            urgency: req.urgency,
            createdAt: req.createdAt,
            completedAt: now,
          }),
          currentLocation: { label: updates?.disposalLocation || 'Certified Treatment Facility', lat: 19.085, lng: 72.888, updatedAt: now },
          trackingHistory: [...(req.trackingHistory || []), { stage: 'disposed', label: 'Safely Disposed', note: `${updates?.disposalMethod} at ${updates?.disposalLocation}`, timestamp: now }],
        };
        return updatedReq;
      });
      saveDemoRequests(next);
      setRequests(next);
      return updatedReq!;
    }
    try {
      let response;

      if (status === 'in-progress') {
        response = await wasteRequestService.assignRequest(id);
      } else if (status === 'completed' && updates) {
        response = await wasteRequestService.completeRequest(id, {
          disposalMethod: updates.disposalMethod || '',
          disposalLocation: updates.disposalLocation || ''
        });
      } else {
        throw new Error('Invalid status update');
      }

      if (response.success && response.request) {
        const updatedRequest = mapRequestData(response.request);
        setRequests(prev => prev.map(request =>
          request.id === id ? updatedRequest : request
        ));

        if (user?.role === 'medical') {
          fetchRequests();
        } else if (user?.role === 'disposal') {
          fetchPendingRequests(true);
        }

        return updatedRequest;
      } else {
        throw new Error(response.message || 'Failed to update request status');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update request status';
      toast({
        title: "Error",
        description: msg,
        variant: "destructive",
      });
      throw err;
    }
  };

  const updateTrackingStage = useCallback(async (
    id: string,
    payload: {
      trackingStage: TrackingStage;
      locationLabel?: string;
      etaMinutes?: number;
      progressPercent?: number;
      lat?: number;
      lng?: number;
      speedKmh?: number;
      heading?: number;
      distanceRemainingKm?: number;
      note?: string;
    }
  ) => {
    if (isDemoMode()) {
      const current = getInitialDemoRequests();
      const now = new Date();
      const info = DEMO_STAGE_DEFAULTS[payload.trackingStage];
      let updatedReq: WasteRequest | undefined;
      const next = current.map((req) => {
        if (req.id !== id) return req;
        const lastEvent = req.trackingHistory?.[req.trackingHistory.length - 1];
        const shouldAppendHistory = !lastEvent || lastEvent.stage !== payload.trackingStage || Boolean(payload.note);
        updatedReq = {
          ...req,
          trackingStage: payload.trackingStage,
          etaMinutes: payload.etaMinutes ?? info.eta,
          progressPercent: payload.progressPercent ?? info.progress,
          currentLocation: {
            label: payload.locationLabel || info.loc,
            lat: payload.lat ?? req.currentLocation?.lat ?? 19.075,
            lng: payload.lng ?? req.currentLocation?.lng ?? 72.877,
            speedKmh: payload.speedKmh ?? (payload.trackingStage === 'en_route' || payload.trackingStage === 'in_transit' ? 34 : 0),
            heading: payload.heading ?? 45,
            distanceRemainingKm: payload.distanceRemainingKm ?? (payload.trackingStage === 'disposed' ? 0 : 1.4),
            updatedAt: now,
          },
          trackingHistory: shouldAppendHistory
            ? [
                ...(req.trackingHistory || []),
                { stage: payload.trackingStage, label: info.label, note: payload.note || payload.locationLabel || info.loc, timestamp: now },
              ]
            : req.trackingHistory,
        };
        return updatedReq;
      });
      saveDemoRequests(next);
      setRequests(next);
      return updatedReq!;
    }
    try {
      const response = await wasteRequestService.updateTracking(id, payload);
      if (response.success && response.request) {
        const updatedRequest = mapRequestData(response.request);
        setRequests(prev => prev.map(req => (req.id === id ? updatedRequest : req)));
        return updatedRequest;
      } else {
        throw new Error(response.message || 'Failed to update tracking');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Could not update live tracking status';
      toast({
        title: "Tracking update failed",
        description: msg,
        variant: "destructive",
      });
      throw err;
    }
  }, [mapRequestData, toast]);

  const simTimersRef = useRef<Record<string, number>>({});
  const [activeSimulatedIds, setActiveSimulatedIds] = useState<Record<string, boolean>>({});

  const stopLiveTripSimulation = useCallback((id: string) => {
    if (simTimersRef.current[id]) {
      window.clearInterval(simTimersRef.current[id]);
      delete simTimersRef.current[id];
    }
    setActiveSimulatedIds(prev => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  }, []);

  const startLiveTripSimulation = useCallback((id: string, leg: 'to_hospital' | 'to_facility') => {
    stopLiveTripSimulation(id);

    // Real GPS route waypoints: Dispatch Hub -> Hospital -> Treatment Facility
    const waypoints =
      leg === 'to_hospital'
        ? [
            { lat: 19.0685, lng: 72.8695, label: 'Departed Dispatch Hub' },
            { lat: 19.0702, lng: 72.8712, label: 'On Western Express Hwy' },
            { lat: 19.0721, lng: 72.8734, label: 'Passing Bandra Medical Junction' },
            { lat: 19.0738, lng: 72.8752, label: 'Turning onto Hospital Ave' },
            { lat: 19.0751, lng: 72.8766, label: '500m from Hospital Gate' },
            { lat: 19.0760, lng: 72.8777, label: 'Arrived at Hospital Pickup Bay' },
          ]
        : [
            { lat: 19.0760, lng: 72.8777, label: 'Departed Hospital Pickup Bay' },
            { lat: 19.0782, lng: 72.8799, label: 'Heading North on Bio-Corridor' },
            { lat: 19.0804, lng: 72.8822, label: 'Crossing Eastern Link Rd' },
            { lat: 19.0826, lng: 72.8848, label: 'Approaching Treatment Zone' },
            { lat: 19.0850, lng: 72.8880, label: 'Arrived at Certified Treatment Plant' },
          ];

    let step = 0;
    setActiveSimulatedIds(prev => ({ ...prev, [id]: true }));

    const emitStep = () => {
      const pt = waypoints[step];
      const total = waypoints.length - 1;
      const ratio = step / total;
      const progressPercent = leg === 'to_hospital' ? Math.round(25 + ratio * 35) : Math.round(70 + ratio * 25);
      const etaMinutes = Math.max(1, Math.round((1 - ratio) * 6));
      const distanceRemainingKm = Number(((1 - ratio) * 2.4).toFixed(2));
      const nextPt = waypoints[Math.min(step + 1, total)];
      const heading = Math.round(Math.atan2(nextPt.lng - pt.lng, nextPt.lat - pt.lat) * (180 / Math.PI));

      updateTrackingStage(id, {
        trackingStage: leg === 'to_hospital' ? 'en_route' : 'in_transit',
        locationLabel: pt.label,
        lat: pt.lat,
        lng: pt.lng,
        speedKmh: step === total ? 0 : 32 + (step % 3) * 4,
        heading,
        distanceRemainingKm,
        etaMinutes: step === total ? 0 : etaMinutes,
        progressPercent,
      }).catch(() => {});

      if (step >= total) {
        stopLiveTripSimulation(id);
      } else {
        step += 1;
      }
    };

    emitStep();
    simTimersRef.current[id] = window.setInterval(emitStep, 2000);
  }, [stopLiveTripSimulation, updateTrackingStage]);

  const subscribeToLiveTracking = useCallback((id: string) => {
    if (isDemoMode()) {
      const onStorage = (e: StorageEvent) => {
        if (e.key === DEMO_STORAGE_KEY) {
          setRequests(getInitialDemoRequests());
        }
      };
      window.addEventListener('storage', onStorage);
      return () => window.removeEventListener('storage', onStorage);
    }

    const url = wasteRequestService.getTrackingStreamUrl(id);
    const es = new EventSource(url);
    es.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        if (parsed?.request) {
          const mapped = mapRequestData(parsed.request);
          setRequests(prev => prev.map(r => (r.id === id ? mapped : r)));
        }
      } catch {
        // ignore malformed heartbeat/payload
      }
    };
    return () => {
      es.close();
    };
  }, [mapRequestData]);

  const refreshSingleRequest = useCallback(async (id: string): Promise<WasteRequest | null> => {
    if (isDemoMode()) {
      const current = getInitialDemoRequests();
      setRequests(current);
      return current.find((r) => r.id === id) || null;
    }
    try {
      const response = await wasteRequestService.getRequestById(id);
      if (response.success && response.request) {
        const mapped = mapRequestData(response.request);
        setRequests(prev => prev.map(req => (req.id === id ? mapped : req)));
        return mapped;
      }
      return null;
    } catch {
      return null;
    }
  }, [mapRequestData]);

  const getRequestsByUser = (userId: string) => {
    return requests.filter(request => request.createdBy === userId);
  };

  const getPendingRequests = () => {
    return requests.filter(request => request.status === 'pending');
  };

  return (
    <WasteContext.Provider value={{
      requests,
      loading,
      error,
      addRequest,
      updateRequestStatus,
      updateTrackingStage,
      subscribeToLiveTracking,
      startLiveTripSimulation,
      stopLiveTripSimulation,
      activeSimulatedIds,
      refreshSingleRequest,
      getRequestsByUser,
      getPendingRequests,
      fetchRequests,
      fetchPendingRequests
    }}>
      {children}
    </WasteContext.Provider>
  );
};
