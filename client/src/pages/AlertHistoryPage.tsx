import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MapPin,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { ApiError, alertsApi } from '../services/api';
import type { Alert, AlertNotification } from '../types/alert';

type AlertFilter = 'ALL' | 'ACTIVE' | 'RESOLVED' | 'CANCELLED';

function StatusBadge({ status }: { status: Alert['status'] }) {
  if (status === 'ACTIVE') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-800 ring-1 ring-red-200">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-600" />
        ACTIVE
      </span>
    );
  }
  if (status === 'RESOLVED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-bold text-green-800">
        <CheckCircle2 className="h-3 w-3" /> RESOLVED
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600">
      <XCircle className="h-3 w-3" /> CANCELLED
    </span>
  );
}

function DemoBadge({ isDemo }: { isDemo: boolean }) {
  if (isDemo) {
    return (
      <span className="rounded-full bg-yellow-50 px-2.5 py-0.5 text-xs font-semibold text-yellow-800 ring-1 ring-yellow-200">
        DEMO
      </span>
    );
  }
  return (
    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-800 ring-1 ring-blue-200">
      LIVE
    </span>
  );
}

function NotificationStatusBadge({ status }: { status: AlertNotification['delivery_status'] }) {
  if (status === 'SIMULATED') {
    return (
      <span className="rounded-full bg-yellow-100 px-2.5 py-0.5 text-xs font-semibold text-yellow-800">
        Simulated (Demo)
      </span>
    );
  }
  if (status === 'ACCEPTED_BY_SMTP') {
    return (
      <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800">
        Accepted by SMTP
      </span>
    );
  }
  return (
    <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-800">
      Failed
    </span>
  );
}

function LocationLabel({
  status,
  mapsLink,
}: {
  status: Alert['location_status'];
  mapsLink: string | null;
}) {
  if (status === 'AVAILABLE' && mapsLink) {
    return (
      <a
        href={mapsLink}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
      >
        <MapPin className="h-3.5 w-3.5" /> View on Google Maps
      </a>
    );
  }
  if (status === 'PERMISSION_DENIED') {
    return <span className="text-xs text-slate-600">Location permission denied</span>;
  }
  return <span className="text-xs text-slate-600">Location unavailable</span>;
}

export function AlertHistoryPage() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [filter, setFilter] = useState<AlertFilter>('ALL');
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [actionStates, setActionStates] = useState<Record<number, boolean>>({});
  const [actionErrors, setActionErrors] = useState<Record<number, string>>({});
  const [successMessages, setSuccessMessages] = useState<Record<number, string>>({});

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    setPageError(null);
    try {
      const res = await alertsApi.list();
      setAlerts(res.data?.alerts ?? []);
    } catch (err) {
      setPageError(err instanceof ApiError ? err.message : 'Unable to load alert history.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  const handleUpdateStatus = async (alertId: number, newStatus: 'RESOLVED' | 'CANCELLED') => {
    setActionStates((prev) => ({ ...prev, [alertId]: true }));
    setActionErrors((prev) => ({ ...prev, [alertId]: '' }));
    setSuccessMessages((prev) => ({ ...prev, [alertId]: '' }));

    try {
      await alertsApi.updateStatus(alertId, newStatus);
      setSuccessMessages((prev) => ({
        ...prev,
        [alertId]: newStatus === 'RESOLVED' ? 'Alert marked as resolved.' : 'Alert cancelled.',
      }));
      await loadAlerts();
    } catch (err) {
      setActionErrors((prev) => ({
        ...prev,
        [alertId]: err instanceof ApiError ? err.message : 'Failed to update alert.',
      }));
    } finally {
      setActionStates((prev) => ({ ...prev, [alertId]: false }));
    }
  };

  const counts: Record<AlertFilter, number> = {
    ALL: alerts.length,
    ACTIVE: alerts.filter((a) => a.status === 'ACTIVE').length,
    RESOLVED: alerts.filter((a) => a.status === 'RESOLVED').length,
    CANCELLED: alerts.filter((a) => a.status === 'CANCELLED').length,
  };

  const filteredAlerts =
    filter === 'ALL' ? alerts : alerts.filter((alert) => alert.status === filter);

  const filterTabs: { key: AlertFilter; label: string }[] = [
    { key: 'ALL', label: 'All' },
    { key: 'ACTIVE', label: 'Active' },
    { key: 'RESOLVED', label: 'Resolved' },
    { key: 'CANCELLED', label: 'Cancelled' },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:py-8">
      <div className="mb-5">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Link>
      </div>

      {/* Page header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-blue-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Alert History</h1>
            <p className="text-sm text-slate-600">
              {alerts.length} total alert{alerts.length !== 1 ? 's' : ''} recorded.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={loadAlerts}
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 disabled:opacity-60 sm:w-auto"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Filter tabs */}
      {!loading && alerts.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {filterTabs.map((tab) => {
            const isSelected = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  isSelected
                    ? tab.key === 'ACTIVE'
                      ? 'bg-red-600 text-white shadow-sm'
                      : 'bg-blue-600 text-white shadow-sm'
                    : 'border border-blue-100 bg-white text-slate-700 hover:bg-blue-50'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {counts[tab.key]}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {pageError && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
          <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" /> {pageError}
        </div>
      )}

      {loading ? (
        <div className="mt-10 flex flex-col items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
          <span>Loading your alert history...</span>
        </div>
      ) : alerts.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-blue-200 bg-white p-10 text-center sm:p-12">
          <ShieldAlert className="mx-auto h-10 w-10 text-blue-400" />
          <h2 className="mt-4 text-lg font-semibold text-slate-900">No alerts yet</h2>
          <p className="mt-1 text-sm text-slate-600">
            SOS alerts you trigger will appear here with their notification status and location.
          </p>
          <Link
            to="/dashboard"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Go to Dashboard
          </Link>
        </div>
      ) : filteredAlerts.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-blue-100 bg-white p-8 text-center text-sm text-slate-600">
          No {filter.toLowerCase()} alerts found.
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {filteredAlerts.map((alert) => (
            <AlertCard
              key={alert.id}
              alert={alert}
              isActioning={!!actionStates[alert.id]}
              actionError={actionErrors[alert.id]}
              successMessage={successMessages[alert.id]}
              onUpdateStatus={handleUpdateStatus}
            />
          ))}
        </div>
      )}

      <p className="mt-6 text-center text-xs text-slate-500">
        College SEPM Prototype — Note: &ldquo;Accepted by SMTP&rdquo; means the mail server accepted
        the message for relay; it does not guarantee the contact opened or read it.
      </p>
    </div>
  );
}

function AlertCard({
  alert,
  isActioning,
  actionError,
  successMessage,
  onUpdateStatus,
}: {
  alert: Alert;
  isActioning: boolean;
  actionError?: string;
  successMessage?: string;
  onUpdateStatus: (id: number, status: 'RESOLVED' | 'CANCELLED') => void;
}) {
  const triggeredAt = new Date(alert.triggered_at);
  const resolvedAt = alert.resolved_at ? new Date(alert.resolved_at) : null;
  const notifications = alert.notifications ?? [];

  return (
    <article
      className={`rounded-2xl border bg-white p-5 shadow-sm transition ${
        alert.status === 'ACTIVE' ? 'border-red-200' : 'border-blue-100'
      }`}
    >
      {/* Header row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={alert.status} />
          <DemoBadge isDemo={alert.is_demo} />
          <span className="text-xs font-medium text-slate-500">Alert #{alert.id}</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Clock className="h-3.5 w-3.5" />
          {triggeredAt.toLocaleString()}
        </div>
      </div>

      {/* Alert details */}
      <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div className="rounded-xl bg-slate-50 p-3">
          <span className="text-xs font-medium text-slate-500">Location Sharing</span>
          <div className="mt-1">
            <LocationLabel status={alert.location_status} mapsLink={alert.maps_link} />
            {alert.accuracy_meters != null && (
              <span className="ml-2 text-xs text-slate-500">
                (±{Math.round(Number(alert.accuracy_meters))}m)
              </span>
            )}
          </div>
        </div>

        {alert.message && (
          <div className="rounded-xl bg-slate-50 p-3">
            <span className="text-xs font-medium text-slate-500">Message</span>
            <p className="mt-1 text-xs text-slate-700">{alert.message}</p>
          </div>
        )}

        {resolvedAt && (
          <div className="rounded-xl bg-slate-50 p-3">
            <span className="text-xs font-medium text-slate-500">
              {alert.status === 'RESOLVED' ? 'Resolved at' : 'Cancelled at'}
            </span>
            <p className="mt-1 text-xs text-slate-700">{resolvedAt.toLocaleString()}</p>
          </div>
        )}
      </div>

      {/* Per-contact notification statuses */}
      <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
          <Mail className="h-3.5 w-3.5 text-blue-600" />
          Contact Notifications ({notifications.length})
        </div>
        {notifications.length === 0 ? (
          <p className="mt-1.5 text-xs text-slate-500">
            No emergency contacts were saved when this alert was triggered.
          </p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {notifications.map((notif) => (
              <li
                key={notif.id}
                className="flex flex-col justify-between gap-1.5 rounded-lg bg-white px-3 py-2 text-xs ring-1 ring-slate-100 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <span className="font-semibold text-slate-800">{notif.contact_name}</span>{' '}
                  <span className="break-all text-slate-500">({notif.contact_email})</span>
                  {notif.error_message && (
                    <p className="mt-0.5 text-[11px] text-red-700">{notif.error_message}</p>
                  )}
                </div>
                <div className="shrink-0">
                  <NotificationStatusBadge status={notif.delivery_status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Action buttons for active alerts */}
      {alert.status === 'ACTIVE' && (
        <div className="mt-4 flex flex-wrap gap-2.5 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => onUpdateStatus(alert.id, 'RESOLVED')}
            disabled={isActioning}
            className="inline-flex items-center gap-1.5 rounded-xl bg-green-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-green-700 disabled:opacity-60"
          >
            {isActioning ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            Mark Resolved
          </button>
          <button
            type="button"
            onClick={() => onUpdateStatus(alert.id, 'CANCELLED')}
            disabled={isActioning}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            {isActioning ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <XCircle className="h-3.5 w-3.5" />
            )}
            Cancel Alert
          </button>
        </div>
      )}

      {actionError && <p className="mt-2 text-xs text-red-700">{actionError}</p>}
      {successMessage && <p className="mt-2 text-xs font-medium text-green-700">{successMessage}</p>}
    </article>
  );
}
