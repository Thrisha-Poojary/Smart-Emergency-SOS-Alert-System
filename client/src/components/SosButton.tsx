import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  MapPin,
  MessageSquare,
  Navigation,
  X,
} from 'lucide-react';
import { type SosTriggerResponse } from '../services/api';
import { type SosState } from '../hooks/useSos';

interface SosButtonProps {
  sosState: SosState;
  hasActiveAlert?: boolean;
  onRequest: () => void;
  onConfirm: (message?: string) => void;
  onCancel: () => void;
  onReset: () => void;
}

export function SosButton({
  sosState,
  hasActiveAlert = false,
  onRequest,
  onConfirm,
  onCancel,
  onReset,
}: SosButtonProps) {
  const [sosMessage, setSosMessage] = useState('');

  const isLoading = sosState.phase === 'locating' || sosState.phase === 'sending';
  const isBlockedByActive = hasActiveAlert && sosState.phase === 'idle';

  return (
    <>
      {/* The always-visible SOS trigger button */}
      <div className="flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={onRequest}
          disabled={isLoading || sosState.phase === 'success' || isBlockedByActive}
          aria-label="Trigger SOS Emergency Alert"
          className={`flex h-32 w-32 items-center justify-center rounded-full text-white shadow-xl transition-all focus:outline-none focus:ring-4 focus:ring-red-300 disabled:cursor-not-allowed disabled:opacity-60 sm:h-40 sm:w-40 ${
            sosState.phase === 'success'
              ? 'bg-green-600 ring-8 ring-green-100'
              : 'bg-red-600 ring-8 ring-red-100 hover:scale-105 hover:bg-red-700 active:scale-95'
          }`}
        >
          {isLoading ? (
            <Loader2 className="h-12 w-12 animate-spin sm:h-14 sm:w-14" />
          ) : sosState.phase === 'success' ? (
            <CheckCircle2 className="h-12 w-12 sm:h-14 sm:w-14" />
          ) : (
            <span className="text-3xl font-black tracking-widest sm:text-4xl">SOS</span>
          )}
        </button>

        {!isLoading && sosState.phase !== 'success' && (
          <p className="max-w-xs text-center text-xs font-semibold text-slate-600">
            {isBlockedByActive
              ? 'Active alert in progress — resolve or cancel it above before sending a new SOS'
              : 'Tap to send emergency alert'}
          </p>
        )}
      </div>

      {/* Confirmation Modal */}
      {sosState.phase === 'confirming' && (
        <SosModal
          onClose={onCancel}
          onConfirm={onConfirm}
          sosMessage={sosMessage}
          onMessageChange={setSosMessage}
        />
      )}

      {/* Loading overlay */}
      {isLoading && (
        <div className="mt-5 rounded-2xl border border-blue-100 bg-blue-50 p-5 text-center">
          <Loader2 className="mx-auto h-7 w-7 animate-spin text-blue-600" />
          <p className="mt-2 text-sm font-semibold text-blue-900">
            {sosState.phase === 'locating'
              ? 'Requesting your location (one-time)...'
              : 'Creating emergency alert and notifying contacts...'}
          </p>
          <p className="mt-1 text-xs text-blue-700">
            {sosState.phase === 'locating'
              ? 'Your browser will ask for permission. Location is NOT tracked in the background.'
              : 'Please wait — do not close this page.'}
          </p>
        </div>
      )}

      {/* Success result */}
      {sosState.phase === 'success' && (
        <SosSuccessPanel result={sosState.result} onReset={onReset} />
      )}

      {/* Error result */}
      {sosState.phase === 'error' && (
        <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-red-900">
                {sosState.isDuplicate ? 'You already have an active alert' : 'SOS Alert Failed'}
              </p>
              <p className="mt-1 text-xs text-red-800">{sosState.message}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onReset}
            className="mt-3 text-xs font-semibold text-red-700 underline hover:text-red-900"
          >
            Dismiss
          </button>
        </div>
      )}
    </>
  );
}

function SosModal({
  onClose,
  onConfirm,
  sosMessage,
  onMessageChange,
}: {
  onClose: () => void;
  onConfirm: (message?: string) => void;
  sosMessage: string;
  onMessageChange: (val: string) => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sos-confirm-title"
    >
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
            <AlertTriangle className="h-5 w-5 text-red-700" />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            aria-label="Close confirmation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <h2 id="sos-confirm-title" className="mt-4 text-xl font-bold text-slate-900">
          Confirm Emergency SOS
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          An emergency alert will be created and your saved contacts will be notified with your
          one-time location (if you approve it).
        </p>

        <div className="mt-3 rounded-xl border border-yellow-200 bg-yellow-50 p-3 text-xs text-yellow-900">
          ⚠ <strong>College SEPM Prototype</strong>: This is not a certified emergency service.
          In a real emergency, call official services (112 / 100 / 102) first.
        </div>

        <div className="mt-4">
          <label htmlFor="sosMessage" className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <MessageSquare className="h-3.5 w-3.5" />
            Optional message for contacts
          </label>
          <textarea
            id="sosMessage"
            rows={2}
            maxLength={500}
            value={sosMessage}
            onChange={(e) => onMessageChange(e.target.value)}
            placeholder="e.g., I need help near the library building"
            className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none transition focus:border-red-400 focus:ring-2 focus:ring-red-100"
          />
        </div>

        <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-500">
          <Navigation className="h-3.5 w-3.5 text-blue-600" />
          Location will be requested after you confirm — not shared in the background.
        </div>

        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(sosMessage)}
            className="flex-1 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-red-700 active:scale-95"
          >
            🚨 Send SOS Alert
          </button>
        </div>
      </div>
    </div>
  );
}

function SosSuccessPanel({ result, onReset }: { result: SosTriggerResponse; onReset: () => void }) {
  return (
    <div className="mt-5 rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <CheckCircle2 className="h-5 w-5 text-green-600" />
        <h3 className="font-bold text-slate-900">
          {result.isDemo ? 'Demo Alert Created (Safe Simulation)' : 'Emergency Alert Sent'}
        </h3>
      </div>

      {result.isDemo && (
        <div className="mt-3 rounded-xl border border-yellow-200 bg-yellow-50 p-3 text-xs text-yellow-900">
          ✅ <strong>Demo Mode:</strong> No real emails were sent. All notifications are simulated safely.
        </div>
      )}

      <dl className="mt-4 space-y-2 text-sm">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-500 w-32">Location:</span>
          {result.locationStatus === 'AVAILABLE' && result.mapsLink ? (
            <a
              href={result.mapsLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
            >
              <MapPin className="h-3.5 w-3.5" />
              View on Google Maps
            </a>
          ) : (
            <span className="text-xs text-slate-600">
              {result.locationStatus === 'PERMISSION_DENIED'
                ? 'Permission denied — alert saved without location'
                : 'Location unavailable — alert saved without location'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-500 w-32">Contacts notified:</span>
          <span className="text-xs text-slate-700">
            {result.contactsNotified} contact{result.contactsNotified !== 1 ? 's' : ''}
          </span>
        </div>
      </dl>

      {result.notifications.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-semibold text-slate-700 mb-2">Notification log:</p>
          <ul className="space-y-1.5">
            {result.notifications.map((n) => (
              <li key={n.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs">
                <span className="text-slate-800">{n.contact_name} ({n.contact_email})</span>
                <NotifBadge status={n.delivery_status} />
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        type="button"
        onClick={onReset}
        className="mt-4 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
      >
        Dismiss &amp; Return to Dashboard
      </button>
    </div>
  );
}

function NotifBadge({ status }: { status: string }) {
  if (status === 'SIMULATED') {
    return <span className="rounded-full bg-yellow-100 px-2 py-0.5 text-xs font-semibold text-yellow-800">Simulated</span>;
  }
  if (status === 'ACCEPTED_BY_SMTP') {
    return <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800">Accepted by SMTP</span>;
  }
  return <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">Failed</span>;
}
