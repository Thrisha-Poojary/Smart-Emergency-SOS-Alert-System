export interface User {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  blood_group: string | null;
  medical_notes: string | null;
  address: string | null;
  created_at: string;
  updated_at: string;
}

export interface HealthData {
  environment: string;
  demoModeDefault: boolean;
  database: {
    connected: boolean;
    message: string;
  };
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  errors?: Record<string, string[] | undefined>;
}
