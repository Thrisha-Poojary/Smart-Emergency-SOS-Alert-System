import { z } from 'zod';

export const triggerSosSchema = z.object({
  latitude: z
    .number({ invalid_type_error: 'Latitude must be a number' })
    .min(-90)
    .max(90)
    .nullable()
    .optional(),
  longitude: z
    .number({ invalid_type_error: 'Longitude must be a number' })
    .min(-180)
    .max(180)
    .nullable()
    .optional(),
  accuracyMeters: z.number().positive().nullable().optional(),
  locationStatus: z.enum(['AVAILABLE', 'PERMISSION_DENIED', 'UNAVAILABLE']).default('UNAVAILABLE'),
  message: z
    .string()
    .trim()
    .max(500, 'Message cannot exceed 500 characters')
    .optional()
    .nullable(),
  isDemo: z.boolean().optional().default(true),
});

export const updateAlertStatusSchema = z.object({
  status: z.enum(['RESOLVED', 'CANCELLED'], {
    errorMap: () => ({ message: 'Status must be RESOLVED or CANCELLED' }),
  }),
});

export type TriggerSosInput = z.infer<typeof triggerSosSchema>;
export type UpdateAlertStatusInput = z.infer<typeof updateAlertStatusSchema>;
