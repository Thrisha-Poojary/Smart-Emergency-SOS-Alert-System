import { useCallback, useState } from 'react';
import { ApiError, alertsApi } from '../services/api';
import type { SosTriggerResponse } from '../services/api';

type LocationStatus = 'AVAILABLE' | 'PERMISSION_DENIED' | 'UNAVAILABLE';

interface GeolocationResult {
  latitude: number | null;
  longitude: number | null;
  accuracyMeters: number | null;
  locationStatus: LocationStatus;
}

function getOneTimeLocation(): Promise<GeolocationResult> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve({ latitude: null, longitude: null, accuracyMeters: null, locationStatus: 'UNAVAILABLE' });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracyMeters: position.coords.accuracy ?? null,
          locationStatus: 'AVAILABLE',
        });
      },
      (error) => {
        const status: LocationStatus =
          error.code === GeolocationPositionError.PERMISSION_DENIED
            ? 'PERMISSION_DENIED'
            : 'UNAVAILABLE';
        resolve({ latitude: null, longitude: null, accuracyMeters: null, locationStatus: status });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  });
}

export type SosState =
  | { phase: 'idle' }
  | { phase: 'confirming' }
  | { phase: 'locating' }
  | { phase: 'sending' }
  | { phase: 'success'; result: SosTriggerResponse }
  | { phase: 'error'; message: string; isDuplicate: boolean; activeAlertId?: number };

export function useSos(isDemo: boolean) {
  const [sosState, setSosState] = useState<SosState>({ phase: 'idle' });

  const requestConfirm = useCallback(() => {
    setSosState({ phase: 'confirming' });
  }, []);

  const cancel = useCallback(() => {
    setSosState({ phase: 'idle' });
  }, []);

  const confirm = useCallback(
    async (optionalMessage?: string) => {
      // Phase 1: Request location (one-time only, never background)
      setSosState({ phase: 'locating' });
      const location = await getOneTimeLocation();

      // Phase 2: Send SOS to backend
      setSosState({ phase: 'sending' });
      try {
        const response = await alertsApi.triggerSos({
          ...location,
          message: optionalMessage?.trim() || null,
          isDemo,
        });
        setSosState({ phase: 'success', result: response.data! });
      } catch (err) {
        if (err instanceof ApiError && err.status === 409) {
          const errorData = err.data as { activeAlertId?: number } | undefined;
          setSosState({
            phase: 'error',
            message: err.message,
            isDuplicate: true,
            activeAlertId: errorData?.activeAlertId,
          });
        } else {
          setSosState({
            phase: 'error',
            message: err instanceof ApiError ? err.message : 'Unable to send emergency alert. Please try again.',
            isDuplicate: false,
          });
        }
      }
    },
    [isDemo]
  );

  const reset = useCallback(() => {
    setSosState({ phase: 'idle' });
  }, []);

  return { sosState, requestConfirm, cancel, confirm, reset };
}
