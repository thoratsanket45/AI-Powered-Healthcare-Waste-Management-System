import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useWaste } from '../contexts/WasteContext';
import api from '../services/api';
import { Button } from '@/components/ui/button';
import {
  Bell,
  AlertTriangle,
  Truck,
  CheckCircle2,
  UserCheck,
  Clock,
} from 'lucide-react';

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  type: 'urgent' | 'tracking' | 'approval' | 'completed';
  to: string;
  time: string;
}

const SLA_HOURS: Record<string, number> = {
  critical: 2,
  high: 6,
  medium: 24,
  low: 48,
};

export const NotificationBell: React.FC = () => {
  const { user } = useAuth();
  const { requests } = useWaste();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState<Record<string, boolean>>({});
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  // Poll pending approvals for Super Admin / Hospital Admin
  useEffect(() => {
    if (!user) return;
    const isDemo = localStorage.getItem('token') === 'demo-token';
    if (user.role === 'super_admin') {
      if (isDemo) {
        setPendingApprovalsCount(1);
        return;
      }
      api.get('/admin/pending-hospital-admins')
        .then((res) => setPendingApprovalsCount(res.data?.requests?.length || 0))
        .catch(() => {});
    } else if (user.role === 'hospital_admin') {
      if (isDemo) {
        setPendingApprovalsCount(1);
        return;
      }
      api.get('/admin/hospital/pending-medical-staff')
        .then((res) => setPendingApprovalsCount(res.data?.requests?.length || 0))
        .catch(() => {});
    }
  }, [user]);

  const notifications = useMemo<NotificationItem[]>(() => {
    if (!user) return [];
    const items: NotificationItem[] = [];
    const now = Date.now();

    // 1. Admin approval notifications
    if (user.role === 'super_admin' && pendingApprovalsCount > 0) {
      items.push({
        id: `approval-super-${pendingApprovalsCount}`,
        title: `${pendingApprovalsCount} Hospital Admin Approval${pendingApprovalsCount > 1 ? 's' : ''} Pending`,
        body: 'Review and approve waiting hospital administrator accounts.',
        type: 'approval',
        to: '/super-admin',
        time: 'Action needed',
      });
    }

    if (user.role === 'hospital_admin' && pendingApprovalsCount > 0) {
      items.push({
        id: `approval-hosp-${pendingApprovalsCount}`,
        title: `${pendingApprovalsCount} Medical Staff Approval${pendingApprovalsCount > 1 ? 's' : ''} Pending`,
        body: 'Email-verified medical staff are waiting for your approval.',
        type: 'approval',
        to: '/hospital-admin',
        time: 'Action needed',
      });
    }

    // 2. Request & SLA notifications
    requests.forEach((req) => {
      const elapsedHrs = (now - new Date(req.createdAt).getTime()) / 3600000;
      const slaLimit = SLA_HOURS[req.urgency] ?? 24;

      if (req.status !== 'completed' && elapsedHrs > slaLimit) {
        items.push({
          id: `sla-${req.id}`,
          title: `SLA Overdue: ${req.requestId || req.department}`,
          body: `${req.urgency.toUpperCase()} ${req.type} waste has exceeded the ${slaLimit}h SLA target.`,
          type: 'urgent',
          to: '/live-tracking',
          time: 'Overdue',
        });
      }

      if (
        (user.role === 'disposal' || user.role === 'disposal_supervisor') &&
        req.status === 'pending' &&
        (req.urgency === 'critical' || req.urgency === 'high')
      ) {
        items.push({
          id: `urgent-${req.id}`,
          title: `${req.urgency.toUpperCase()} Pickup Needed (${req.department})`,
          body: `${req.quantity} ${req.unit} ${req.type} awaiting collector assignment.`,
          type: 'urgent',
          to: user.role === 'disposal' ? '/user2' : '/supervisor',
          time: 'Priority',
        });
      }

      if (user.role === 'medical' && (req.trackingStage === 'en_route' || req.trackingStage === 'picked_up')) {
        items.push({
          id: `track-${req.id}-${req.trackingStage}`,
          title:
            req.trackingStage === 'en_route'
              ? `Collector En Route to ${req.department}`
              : `Waste Collected (${req.requestId || req.department})`,
          body:
            req.trackingStage === 'en_route'
              ? `${req.assignedStaffName || 'Disposal van'} is ${req.etaMinutes ?? 5} min away.`
              : 'Your waste has been picked up and is heading to the treatment plant.',
          type: 'tracking',
          to: '/live-tracking',
          time: 'Live',
        });
      }

      if (user.role === 'medical' && req.status === 'completed') {
        items.push({
          id: `done-${req.id}`,
          title: `Disposal Completed (${req.requestId || req.department})`,
          body: `${req.quantity} ${req.unit} ${req.type} safely disposed via ${req.disposalMethod || 'certified method'}.`,
          type: 'completed',
          to: '/user1',
          time: 'Completed',
        });
      }
    });

    return items.slice(0, 8);
  }, [user, requests, pendingApprovalsCount]);

  const unreadCount = notifications.filter((n) => !readIds[n.id]).length;

  const markAllRead = () => {
    const next: Record<string, boolean> = {};
    notifications.forEach((n) => {
      next[n.id] = true;
    });
    setReadIds(next);
  };

  const getIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'urgent':
        return <AlertTriangle className="h-4 w-4 text-rose-600" />;
      case 'tracking':
        return <Truck className="h-4 w-4 text-teal-600" />;
      case 'approval':
        return <UserCheck className="h-4 w-4 text-amber-600" />;
      case 'completed':
        return <CheckCircle2 className="h-4 w-4 text-emerald-600" />;
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setOpen((prev) => !prev)}
        className="relative rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100"
        aria-label="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 h-4 min-w-[16px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </Button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-slate-200 shadow-2xl z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
            <span className="text-sm font-bold text-slate-900">Notifications</span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-xs font-semibold text-teal-600 hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                <Clock className="h-6 w-6 text-slate-300 mx-auto mb-2" />
                You're all caught up! No new notifications.
              </div>
            ) : (
              notifications.map((item) => {
                const isRead = !!readIds[item.id];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setReadIds((prev) => ({ ...prev, [item.id]: true }));
                      setOpen(false);
                      navigate(item.to);
                    }}
                    className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors flex items-start gap-3 ${
                      isRead ? 'opacity-70' : 'bg-teal-50/20'
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">{getIcon(item.type)}</div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-slate-900 truncate">{item.title}</p>
                        <span className="text-[10px] font-semibold text-slate-400 shrink-0">{item.time}</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 leading-snug">{item.body}</p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
