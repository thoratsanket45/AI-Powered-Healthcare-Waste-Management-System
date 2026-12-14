import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { WasteRequest, TrackingStage } from '../contexts/WasteContext';
import { MapPin, Gauge, Route } from 'lucide-react';

interface LiveStreetMapProps {
  request: WasteRequest;
  heightClass?: string;
}

const DISPATCH_COORDS: [number, number] = [19.0685, 72.8695];
const HOSPITAL_COORDS: [number, number] = [19.0760, 72.8777];
const FACILITY_COORDS: [number, number] = [19.0850, 72.8880];

export const LiveStreetMap: React.FC<LiveStreetMapProps> = ({
  request,
  heightClass = 'h-72 sm:h-80',
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const vehicleMarkerRef = useRef<L.Marker | null>(null);
  const activeRouteRef = useRef<L.Polyline | null>(null);

  const stage: TrackingStage =
    request.trackingStage ||
    (request.status === 'completed'
      ? 'disposed'
      : request.status === 'in-progress' || request.status === 'processing'
      ? 'accepted'
      : 'requested');

  const vehicleLat = request.currentLocation?.lat ?? (stage === 'requested' ? DISPATCH_COORDS[0] : HOSPITAL_COORDS[0]);
  const vehicleLng = request.currentLocation?.lng ?? (stage === 'requested' ? DISPATCH_COORDS[1] : HOSPITAL_COORDS[1]);
  const speedKmh = request.currentLocation?.speedKmh ?? (stage === 'en_route' || stage === 'in_transit' ? 34 : 0);
  const distanceKm = request.currentLocation?.distanceRemainingKm;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [vehicleLat, vehicleLng],
      zoom: 14,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    // Full planned route (dashed)
    L.polyline([DISPATCH_COORDS, HOSPITAL_COORDS, FACILITY_COORDS], {
      color: '#64748b',
      weight: 4,
      dashArray: '8, 8',
      opacity: 0.65,
    }).addTo(map);

    // Active traveled route (solid teal)
    activeRouteRef.current = L.polyline([DISPATCH_COORDS, [vehicleLat, vehicleLng]], {
      color: '#0d9488',
      weight: 5,
      opacity: 0.95,
    }).addTo(map);

    // Static waypoint markers
    const createDotIcon = (color: string, label: string) =>
      L.divIcon({
        className: 'custom-waypoint-icon',
        html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);">
          <div style="width:14px;height:14px;border-radius:9999px;background:${color};border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>
          <span style="margin-top:4px;background:rgba(15,23,42,0.88);color:#fff;font-size:10px;font-weight:700;padding:2px 6px;border-radius:6px;white-space:nowrap;">${label}</span>
        </div>`,
        iconSize: [0, 0],
      });

    L.marker(DISPATCH_COORDS, { icon: createDotIcon('#0d9488', 'Dispatch Hub') }).addTo(map);
    L.marker(HOSPITAL_COORDS, { icon: createDotIcon('#f59e0b', request.department || 'Hospital') }).addTo(map);
    L.marker(FACILITY_COORDS, { icon: createDotIcon('#10b981', 'Treatment Plant') }).addTo(map);

    // Live moving vehicle marker
    const vehicleIcon = L.divIcon({
      className: 'custom-vehicle-icon',
      html: `<div style="position:relative;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;">
        <div style="position:absolute;width:36px;height:36px;border-radius:9999px;background:rgba(20,184,166,0.3);animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite;"></div>
        <div style="width:28px;height:28px;border-radius:9999px;background:#0f766e;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;color:#fff;font-size:13px;">🚐</div>
      </div>`,
      iconSize: [0, 0],
    });

    vehicleMarkerRef.current = L.marker([vehicleLat, vehicleLng], { icon: vehicleIcon, zIndexOffset: 1000 }).addTo(map);

    map.fitBounds(L.latLngBounds([DISPATCH_COORDS, HOSPITAL_COORDS, FACILITY_COORDS]), {
      padding: [36, 36],
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      vehicleMarkerRef.current = null;
      activeRouteRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update vehicle position in real time when coordinates change
  useEffect(() => {
    if (!mapRef.current || !vehicleMarkerRef.current || !activeRouteRef.current) return;

    const nextLatLng: [number, number] = [vehicleLat, vehicleLng];
    vehicleMarkerRef.current.setLatLng(nextLatLng);

    const progress = request.progressPercent ?? 10;
    if (progress <= 60) {
      activeRouteRef.current.setLatLngs([DISPATCH_COORDS, nextLatLng]);
    } else {
      activeRouteRef.current.setLatLngs([DISPATCH_COORDS, HOSPITAL_COORDS, nextLatLng]);
    }

    mapRef.current.panTo(nextLatLng, { animate: true, duration: 0.8 });
  }, [vehicleLat, vehicleLng, request.progressPercent]);

  return (
    <div className="relative rounded-2xl border border-slate-200 overflow-hidden shadow-md bg-slate-900">
      {/* Top Floating Telemetry Pills */}
      <div className="absolute top-3 left-3 right-3 z-[400] flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/90 backdrop-blur-md text-white text-xs font-semibold shadow-md border border-slate-700/70">
          <span
            className={`h-2 w-2 rounded-full ${
              stage === 'disposed' ? 'bg-emerald-400' : 'bg-teal-400 animate-pulse'
            }`}
          />
          {stage === 'en_route'
            ? `Travelling to ${request.department}`
            : stage === 'in_transit'
            ? 'In Transit to Treatment Plant'
            : stage === 'disposed'
            ? 'Delivered & Disposed'
            : stage === 'picked_up'
            ? 'Waste Collected'
            : stage === 'accepted'
            ? 'Collector Assigned'
            : 'Awaiting Collector'}
        </div>

        <div className="flex items-center gap-2">
          {speedKmh > 0 && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 text-slate-900 text-xs font-bold shadow-md">
              <Gauge className="h-3.5 w-3.5 text-teal-600" />
              {speedKmh} km/h
            </div>
          )}
          {typeof distanceKm === 'number' && stage !== 'disposed' && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 text-slate-900 text-xs font-bold shadow-md">
              <Route className="h-3.5 w-3.5 text-teal-600" />
              {distanceKm} km left
            </div>
          )}
          <div className="px-3.5 py-1.5 rounded-full bg-teal-600 text-white text-xs font-extrabold shadow-md tabular-nums">
            {stage === 'disposed'
              ? 'Delivered'
              : stage === 'requested'
              ? 'Assigning...'
              : `${request.etaMinutes ?? 5} min ETA`}
          </div>
        </div>
      </div>

      {/* Real Leaflet Map Container */}
      <div ref={mapContainerRef} className={`w-full ${heightClass}`} />

      {/* Bottom Live Location Footer */}
      <div className="bg-slate-950 px-4 py-2.5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <div className="flex items-center gap-2">
          <MapPin className="h-3.5 w-3.5 text-teal-400 shrink-0" />
          <span className="font-medium text-white">
            {request.currentLocation?.label || `${request.department} Waste Station`}
          </span>
        </div>
        <span className="font-mono text-[11px] text-slate-400">
          GPS: {vehicleLat.toFixed(4)}, {vehicleLng.toFixed(4)}
        </span>
      </div>
    </div>
  );
};
