export type ContactRelationship = 'Parent' | 'Sibling' | 'Friend' | 'Spouse' | 'Other';

export interface EmergencyContact {
  id: number;
  user_id: number;
  name: string;
  relationship: ContactRelationship | string;
  email: string;
  phone: string;
  is_primary: boolean | number;
  created_at: Date;
  updated_at: Date;
}
