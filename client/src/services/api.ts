import type { ApiResponse, HealthData, User } from '../types/auth';
import type { Alert, AlertNotification, SosTriggerPayload } from '../types/alert';
import type { ContactPayload, EmergencyContact } from '../types/contact';

const rawApiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
const API_BASE_URL = rawApiBaseUrl.trim().replace(/\/+$/, '');

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string[] | undefined>;
  data?: unknown;

  constructor(
    message: string,
    status: number,
    fieldErrors?: Record<string, string[] | undefined>,
    data?: unknown
  ) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
    this.data = data;
  }
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: 'include', // Sends and receives HttpOnly JWT cookies
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const payload: ApiResponse<T> = await response.json().catch(() => ({
    success: false,
    message: 'Invalid response received from server.',
  }));

  if (!response.ok || !payload.success) {
    throw new ApiError(
      payload.message || 'Request failed.',
      response.status,
      payload.errors,
      payload.data
    );
  }

  return payload;
}

export const authApi = {
  getHealth: () => apiRequest<HealthData>('/health'),

  register: (body: { fullName: string; email: string; phone: string; password: string }) =>
    apiRequest<{ user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  login: (body: { email: string; password: string }) =>
    apiRequest<{ user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  logout: () =>
    apiRequest<void>('/auth/logout', {
      method: 'POST',
    }),

  getProfile: () => apiRequest<{ user: User }>('/profile'),
};

export interface UpdateProfilePayload {
  fullName: string;
  phone: string;
  bloodGroup: string | null;
  medicalNotes: string | null;
  address: string | null;
}

export const profileApi = {
  update: (body: UpdateProfilePayload) =>
    apiRequest<{ user: User }>('/profile', {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
};

export const contactsApi = {
  list: () => apiRequest<{ contacts: EmergencyContact[] }>('/contacts'),

  create: (body: ContactPayload) =>
    apiRequest<{ contact: EmergencyContact }>('/contacts', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  update: (id: number, body: ContactPayload) =>
    apiRequest<{ contact: EmergencyContact }>(`/contacts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  remove: (id: number) =>
    apiRequest<void>(`/contacts/${id}`, {
      method: 'DELETE',
    }),
};

export interface SosTriggerResponse {
  alert: Alert;
  notifications: AlertNotification[];
  isDemo: boolean;
  mapsLink: string | null;
  locationStatus: string;
  contactsNotified: number;
}

export const alertsApi = {
  triggerSos: (body: SosTriggerPayload) =>
    apiRequest<SosTriggerResponse>('/alerts/sos', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  list: () => apiRequest<{ alerts: Alert[] }>('/alerts'),

  get: (id: number) => apiRequest<{ alert: Alert }>(`/alerts/${id}`),

  updateStatus: (id: number, status: 'RESOLVED' | 'CANCELLED') =>
    apiRequest<{ alert: Alert }>(`/alerts/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};
