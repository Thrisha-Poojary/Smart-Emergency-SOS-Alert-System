export interface AlertNotification {
  id: number;
  alert_id: number;
  contact_id: number | null;
  contact_name: string;
  contact_email: string;
  delivery_status: 'ACCEPTED_BY_SMTP' | 'SIMULATED' | 'FAILED';
  smtp_response: string | null;
  error_message: string | null;
  sent_at: string;
}

export interface Alert {
  id: number;
  user_id: number;
  status: 'ACTIVE' | 'RESOLVED' | 'CANCELLED';
  location_status: 'AVAILABLE' | 'PERMISSION_DENIED' | 'UNAVAILABLE';
  latitude: number | null;
  longitude: number | null;
  accuracy_meters: number | null;
  maps_link: string | null;
  message: string | null;
  is_demo: boolean;
  triggered_at: string;
  resolved_at: string | null;
  notifications?: AlertNotification[];
}

export interface SosTriggerPayload {
  latitude?: number | null;
  longitude?: number | null;
  accuracyMeters?: number | null;
  locationStatus: 'AVAILABLE' | 'PERMISSION_DENIED' | 'UNAVAILABLE';
  message?: string | null;
  isDemo: boolean;
}
