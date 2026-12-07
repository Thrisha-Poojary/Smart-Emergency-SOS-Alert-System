import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  Droplets,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  RefreshCw,
  ShieldAlert,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { SosButton } from '../components/SosButton';
import { useAuth } from '../context/AuthContext';
import { useSos } from '../hooks/useSos';
import { ApiError, alertsApi, contactsApi } from '../services/api';
import type { Alert } from '../types/alert';

export function DashboardPage() {
  const { user, demoMode, refreshProfile } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [contactCount, setContactCount] = useState<number | null>(null);

  const [activeAlert, setActiveAlert] = useState<Alert | null>(null);
  const [alertLoading, setAlertLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState<'RESOLVED' | 'CANCELLED' | null>(null);
  const [alertFeedback, setAlertFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const { sosState, requestConfirm, cancel, confirm, reset } = useSos(demoMode);

  const loadDashboardData = useCallback(async () => {
    setAlertLoading(true);
    try {
      const [contactsRes, alertsRes] = await Promise.allSettled([
        contactsApi.list(),
        alertsApi.list(),
      ]);

      if (contactsRes.status === 'fulfilled') {
        setContactCount(contactsRes.value.data?.contacts.length ?? 0);
      }
      if (alertsRes.status === 'fulfilled') {
        const currentActive =
          alertsRes.value.data?.alerts.find((a) => a.status === 'ACTIVE') ?? null;
        setActiveAlert(currentActive);
      }
    } finally {
      setAlertLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Keep Active Alert Banner in sync as soon as a new SOS succeeds
  useEffect(() => {
    if (sosState.phase === 'success') {
      setActiveAlert({
        ...sosState.result.alert,
        notifications: sosState.result.notifications,
      });
      setAlertFeedback(null);
    }
  }, [sosState]);

  if (!user) return null;

  const handleRefreshProfile = async () => {
    setRefreshing(true);
    setProfileNotice(null);
    const updated = await refreshProfile();
    setRefreshing(false);
    if (updated) {
      setProfileNotice(`Verified from protected API at ${new Date().toLocaleTimeString()}`);
    }
  };

  const handleRequestSos = () => {
    if (activeAlert) {
      setAlertFeedback({
        type: 'error',
        text: `Alert #${activeAlert.id} is already active. Please resolve or cancel it first.`,
      });
      return;
    }
    setAlertFeedback(null);
    requestConfirm();
  };

  const handleUpdateActiveAlert = async (status: 'RESOLVED' | 'CANCELLED') => {
    if (!activeAlert) return;
    setUpdatingStatus(status);
    setAlertFeedback(null);

    try {
      await alertsApi.updateStatus(activeAlert.id, status);
      setActiveAlert(null);
      reset();
      setAlertFeedback({
        type: 'success',
        text:
          status === 'RESOLVED'
            ? `Alert #${activeAlert.id} marked as resolved.`
            : `Alert #${activeAlert.id} has been cancelled.`,
      });
    } catch (err) {
      setAlertFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to update alert status.',
      });
    } finally {
      setUpdatingStatus(null);
    }
  };

  const noContacts = contactCount === 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
      {/* Demo Mode Notice */}
      {demoMode && (
        <div className="mb-5 flex flex-col justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div>
              <p className="text-sm font-semibold text-red-900">
                Demo Mode Enabled (Safe Testing)
              </p>
              <p className="text-xs text-red-700">
                SOS alerts are saved in MySQL without sending real emails. Location is only
                requested once when you confirm SOS.
              </p>
            </div>
          </div>
          <span className="w-fit rounded-full bg-white px-3 py-1 text-xs font-bold text-red-700 ring-1 ring-red-200">
            SAFE MODE
          </span>
        </div>
      )}

      {/* No contacts warning */}
      {noContacts && (
        <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-yellow-200 bg-yellow-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Users className="mt-0.5 h-5 w-5 shrink-0 text-yellow-700" />
            <div>
              <p className="text-sm font-semibold text-yellow-900">No emergency contacts saved</p>
              <p className="text-xs text-yellow-800">
                Add at least one trusted contact so your SOS alerts have someone to notify.
              </p>
            </div>
          </div>
          <Link
            to="/contacts"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-yellow-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-yellow-700 sm:w-auto"
          >
            Add Contacts
          </Link>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: SOS Panel */}
        <section className="rounded-2xl border border-red-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-2">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Welcome, {user.full_name}</h1>
            <p className="mt-1 text-sm text-slate-600">
              Press the SOS button below to trigger an alert and notify your saved contacts.
            </p>
          </div>

          {/* Feedback after resolving/cancelling */}
          {alertFeedback && (
            <div
              className={`mt-4 flex items-center gap-2 rounded-xl border p-3.5 text-xs font-medium ${
                alertFeedback.type === 'success'
                  ? 'border-blue-200 bg-blue-50 text-blue-900'
                  : 'border-red-200 bg-red-50 text-red-800'
              }`}
            >
              {alertFeedback.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-600" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
              )}
              <span>{alertFeedback.text}</span>
            </div>
          )}

          {/* Active Alert Banner */}
          {!alertLoading && activeAlert && (
            <div className="mt-5 rounded-2xl border border-red-300 bg-red-50 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-bold text-white">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                    ACTIVE ALERT #{activeAlert.id}
                  </span>
                  {activeAlert.is_demo && (
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-red-200">
                      DEMO
                    </span>
                  )}
                </div>
                <span className="inline-flex items-center gap-1 text-xs text-red-800">
                  <Clock className="h-3.5 w-3.5" />
                  {new Date(activeAlert.triggered_at).toLocaleString()}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-red-900">
                {activeAlert.location_status === 'AVAILABLE' && activeAlert.maps_link ? (
                  <a
                    href={activeAlert.maps_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    Open Google Maps Location
                  </a>
                ) : (
                  <span>
                    Location:{' '}
                    {activeAlert.location_status === 'PERMISSION_DENIED'
                      ? 'Permission denied'
                      : 'Unavailable'}
                  </span>
                )}

                {activeAlert.notifications && (
                  <span>
                    • {activeAlert.notifications.length} contact notification
                    {activeAlert.notifications.length !== 1 ? 's' : ''} logged
                  </span>
                )}
              </div>

              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => handleUpdateActiveAlert('RESOLVED')}
                  disabled={updatingStatus !== null}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-green-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-green-700 disabled:opacity-60"
                >
                  {updatingStatus === 'RESOLVED' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  Mark Resolved
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdateActiveAlert('CANCELLED')}
                  disabled={updatingStatus !== null}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-60"
                >
                  {updatingStatus === 'CANCELLED' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5" />
                  )}
                  Cancel Alert
                </button>
                <Link
                  to="/alerts"
                  className="inline-flex items-center justify-center gap-1 text-xs font-semibold text-blue-700 hover:underline sm:ml-auto"
                >
                  View in Alert History
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-col items-center rounded-2xl border border-red-100 bg-gradient-to-br from-red-50 to-white px-4 py-8 text-center sm:py-10">
            <SosButton
              sosState={sosState}
              hasActiveAlert={Boolean(activeAlert)}
              onRequest={handleRequestSos}
              onConfirm={confirm}
              onCancel={cancel}
              onReset={reset}
            />
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Link
              to="/contacts"
              className="group rounded-xl border border-blue-200 bg-blue-50/50 p-4 transition hover:bg-blue-50"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-blue-900">
                  <Users className="h-4 w-4 text-blue-600" />
                  Emergency Contacts
                </div>
                <ArrowRight className="h-4 w-4 text-blue-600 transition group-hover:translate-x-0.5" />
              </div>
              <p className="mt-1.5 text-xs text-slate-600">
                {contactCount === null
                  ? 'Manage your trusted contacts.'
                  : `${contactCount} trusted ${contactCount === 1 ? 'contact' : 'contacts'} saved.`}
              </p>
            </Link>

            <Link
              to="/alerts"
              className="group rounded-xl border border-blue-200 bg-blue-50/50 p-4 transition hover:bg-blue-50"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-blue-900">
                  <Bell className="h-4 w-4 text-blue-600" />
                  Alert History
                </div>
                <ArrowRight className="h-4 w-4 text-blue-600 transition group-hover:translate-x-0.5" />
              </div>
              <p className="mt-1.5 text-xs text-slate-600">
                View, resolve, or cancel your past SOS alerts.
              </p>
            </Link>
          </div>
        </section>

        {/* Right: Profile Summary */}
        <aside className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-blue-600" />
              <h2 className="text-lg font-bold text-slate-900">Your Profile</h2>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleRefreshProfile}
                disabled={refreshing}
                className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                Verify
              </button>
              <Link
                to="/profile"
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </Link>
            </div>
          </div>

          <dl className="mt-5 space-y-3 text-sm">
            <div className="rounded-xl bg-slate-50 p-3">
              <dt className="text-xs font-medium text-slate-500">Full Name</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">{user.full_name}</dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Mail className="h-3.5 w-3.5 text-blue-600" /> Email
              </dt>
              <dd className="mt-0.5 break-all font-medium text-slate-900">{user.email}</dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Phone className="h-3.5 w-3.5 text-blue-600" /> Phone
              </dt>
              <dd className="mt-0.5 font-medium text-slate-900">{user.phone}</dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Droplets className="h-3.5 w-3.5 text-red-600" /> Blood Group
              </dt>
              <dd className="mt-0.5 font-medium text-slate-900">
                {user.blood_group || 'Not added'}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-blue-600" /> Address
              </dt>
              <dd className="mt-0.5 font-medium text-slate-900">{user.address || 'Not added'}</dd>
            </div>
            {user.medical_notes && (
              <div className="rounded-xl bg-red-50/60 p-3">
                <dt className="text-xs font-medium text-red-800">Medical Notes</dt>
                <dd className="mt-0.5 text-xs text-slate-800">{user.medical_notes}</dd>
              </div>
            )}
          </dl>

          {profileNotice && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs font-medium text-blue-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-600" />
              <span>{profileNotice}</span>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
