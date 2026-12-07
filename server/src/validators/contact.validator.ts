import { z } from 'zod';

export const RELATIONSHIP_OPTIONS = [
  'Parent',
  'Sibling',
  'Friend',
  'Spouse',
  'Other',
] as const;

export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Contact full name must be at least 2 characters')
    .max(120, 'Contact full name cannot exceed 120 characters'),
  relationship: z.enum(RELATIONSHIP_OPTIONS, {
    errorMap: () => ({
      message: 'Relationship must be Parent, Sibling, Friend, Spouse, or Other',
    }),
  }),
  phone: z
    .string()
    .trim()
    .min(7, 'Phone number must be at least 7 characters')
    .max(30, 'Phone number cannot exceed 30 characters')
    .regex(/^[0-9+\-\s()]+$/, 'Phone number contains invalid characters'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address')
    .max(191, 'Email cannot exceed 191 characters'),
  isPrimary: z.boolean().optional().default(false),
});

export type ContactInput = z.infer<typeof contactSchema>;
