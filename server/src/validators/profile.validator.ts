import { z } from 'zod';

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;

const optionalTrimmedString = (maxLength: number, fieldName: string) =>
  z
    .string()
    .trim()
    .max(maxLength, `${fieldName} cannot exceed ${maxLength} characters`)
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null));

export const updateProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(120, 'Full name cannot exceed 120 characters'),
  phone: z
    .string()
    .trim()
    .min(7, 'Phone number must be at least 7 characters')
    .max(30, 'Phone number cannot exceed 30 characters')
    .regex(/^[0-9+\-\s()]+$/, 'Phone number contains invalid characters'),
  bloodGroup: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val.toUpperCase() : null))
    .refine(
      (val) => val === null || (BLOOD_GROUPS as readonly string[]).includes(val),
      'Please select a valid blood group (A+, A-, B+, B-, AB+, AB-, O+, O-)'
    ),
  medicalNotes: optionalTrimmedString(1000, 'Medical notes'),
  address: optionalTrimmedString(255, 'Address'),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
