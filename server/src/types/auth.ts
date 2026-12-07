export interface UserPublic {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  blood_group: string | null;
  medical_notes: string | null;
  address: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface UserRow extends UserPublic {
  password_hash: string;
}

export interface AuthJwtPayload {
  userId: number;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthJwtPayload;
    }
  }
}
