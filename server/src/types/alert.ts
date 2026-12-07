export interface AlertRow {
  id: number;
  user_id: number;
  status: 'ACTIVE' | 'RESOLVED' | 'CANCELLED';
  location_status: 'AVAILABLE' | 'PERMISSION_DENIED' | 'UNAVAILABLE';
  latitude: number | null;
  longitude: number | null;
  accuracy_meters: number | null;
  maps_link: string | null;
  message: string | null;
  is_demo: boolean | number;
  triggered_at: Date;
  resolved_at: Date | null;
}

export interface AlertNotificationRow {
  id: number;
  alert_id: number;
  contact_id: number | null;
  contact_name: string;
  contact_email: string;
  delivery_status: 'ACCEPTED_BY_SMTP' | 'SIMULATED' | 'FAILED';
  smtp_response: string | null;
  error_message: string | null;
  sent_at: Date;
}

export interface AlertWithNotifications extends AlertRow {
  notifications: AlertNotificationRow[];
}
