import { z } from 'zod'

export const phoneSchema = z
  .string()
  .min(10, 'Enter a valid 10-digit mobile number')
  .max(13)
  .regex(/^(\+91)?[6-9]\d{9}$/, 'Enter a valid Indian mobile number')

export const otpSchema = z
  .string()
  .length(6, 'OTP must be 6 digits')
  .regex(/^\d{6}$/, 'OTP must contain only digits')

export const signupSchema = z.object({
  name: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name is too long')
    .regex(/^[a-zA-Z\s.'-]+$/, 'Name can only contain letters and spaces'),
  phone: phoneSchema,
  email: z
    .string()
    .email('Enter a valid email address')
    .optional()
    .or(z.literal('')),
  role: z.enum(['admin', 'distributor', 'producer', 'consumer'], {
    required_error: 'Please select your role',
  }),
  zone_id: z.string().uuid().optional(),
  proof_type: z.string().min(1, 'Please select a document type'),
  language_pref: z.enum(['en', 'hi', 'mr']).default('en'),
})

export const userUpdateSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  email: z.string().email().optional().or(z.literal('')),
  zone_id: z.string().uuid().nullable().optional(),
  status: z.enum(['pending', 'active', 'suspended', 'rejected']).optional(),
  language_pref: z.enum(['en', 'hi', 'mr']).optional(),
  notes: z.string().max(500).optional(),
})

export const zoneSchema = z.object({
  name: z
    .string()
    .min(2, 'Zone name must be at least 2 characters')
    .max(100),
  status: z.enum(['active', 'inactive']).default('active'),
})

export const plantSchema = z.object({
  name: z.string().min(2).max(100),
  producer_id: z.string().uuid(),
  zone_id: z.string().uuid(),
  capacity_m3: z
    .number({ invalid_type_error: 'Enter a valid capacity' })
    .positive('Capacity must be positive')
    .max(100000),
  address: z.string().max(300).optional(),
  installed_at: z.string().datetime().optional(),
})

export type SignupFormData = z.infer<typeof signupSchema>
export type UserUpdateData = z.infer<typeof userUpdateSchema>
export type ZoneFormData = z.infer<typeof zoneSchema>
export type PlantFormData = z.infer<typeof plantSchema>
