export const RELATIONSHIP_OPTIONS = [
  'Parent',
  'Sibling',
  'Friend',
  'Spouse',
  'Other',
] as const;

export type ContactRelationship = (typeof RELATIONSHIP_OPTIONS)[number];

export interface EmergencyContact {
  id: number;
  user_id: number;
  name: string;
  relationship: ContactRelationship | string;
  email: string;
  phone: string;
  is_primary: boolean;
  created_at: string;
  updated_at: string;
}

export interface ContactPayload {
  name: string;
  relationship: ContactRelationship;
  phone: string;
  email: string;
  isPrimary: boolean;
}
