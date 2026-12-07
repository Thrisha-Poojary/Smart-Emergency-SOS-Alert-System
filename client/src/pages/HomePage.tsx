import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  MapPin,
  Server,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/api';
import type { HealthData } from '../types/auth';

export function HomePage() {
  const { user } = useAuth();
  const [health, setHealth] = useState<HealthData | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const handleCheckHealth = async () => {
    setChecking(true);
    setHealthError(null);
    try {
      const response = await authApi.getHealth();
      setHealth(response.data ?? null);
    } catch {
      setHealthError('Could not reach the backend server. Ensure the server is running on port 5000.');
      setHealth(null);
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
      <section className="rounded-3xl border border-blue-100 bg-white p-8 shadow-sm sm:p-12">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1 text-xs font-semibold text-blue-700">
            <ShieldAlert className="h-3.5 w-3.5" />
            Smart Emergency SOS &amp; Alert System
          </span>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Fast, Secure Help When Every Second Counts
          </h1>

          <p className="mt-4 text-base leading-relaxed text-slate-600">
            Create your secure account, manage trusted emergency contacts, and share one-tap SOS
            alerts with location privacy and safe Demo Mode testing.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                >
                  Create Free Account
                </Link>
                <Link
                  to="/login"
                  className="rounded-xl border border-blue-200 bg-white px-6 py-3 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
                >
                  Sign In
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-3">
          <div className="rounded-2xl border border-blue-100 bg-slate-50/70 p-5">
            <Lock className="h-6 w-6 text-blue-600" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">Protected Accounts</h2>
            <p className="mt-1 text-sm text-slate-600">
              Passwords hashed with bcrypt and sessions secured using HttpOnly JWT cookies.
            </p>
          </div>

          <div className="rounded-2xl border border-blue-100 bg-slate-50/70 p-5">
            <Users className="h-6 w-6 text-blue-600" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">Trusted Contacts</h2>
            <p className="mt-1 text-sm text-slate-600">
              Keep your own private list of emergency contacts ready for quick notification.
            </p>
          </div>

          <div className="rounded-2xl border border-red-100 bg-red-50/40 p-5">
            <MapPin className="h-6 w-6 text-red-600" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">Privacy-First SOS</h2>
            <p className="mt-1 text-sm text-slate-600">
              Location is only requested on SOS trigger—never tracked in the background.
            </p>
          </div>
        </div>
      </section>

      {/* Preserved Phase 1 Backend & MySQL Connectivity Check */}
      <section className="mt-8 rounded-2xl border border-blue-100 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-slate-900">System Health Check</h2>
            <p className="text-xs text-slate-500">
              Verify that the Express API and MySQL database are reachable.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCheckHealth}
            disabled={checking}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 disabled:opacity-60"
          >
            <Server className="h-4 w-4" />
            {checking ? 'Checking...' : 'Test Backend & MySQL'}
          </button>
        </div>

        {health && (
          <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50/50 p-4 text-xs text-slate-700">
            <div className="flex items-center gap-2 font-semibold text-blue-900">
              <CheckCircle2 className="h-4 w-4 text-blue-600" />
              API Running ({health.environment}) — Demo Mode Default:{' '}
              {health.demoModeDefault ? 'Enabled' : 'Disabled'}
            </div>
            <p className="mt-1">
              <strong>MySQL Status:</strong>{' '}
              {health.database.connected ? 'Connected' : `Disconnected (${health.database.message})`}
            </p>
          </div>
        )}

        {healthError && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
            <span>{healthError}</span>
          </div>
        )}
      </section>
    </div>
  );
}
