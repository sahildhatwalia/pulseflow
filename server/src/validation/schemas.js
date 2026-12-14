import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(60),
  lastName: z.string().trim().min(1, 'Last name is required').max(60),
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  npi: z.string().trim().max(40).optional().default(''),
  department: z.string().trim().min(1).optional().default('dept-ed'),
  facility: z.string().trim().min(1).optional().default('indraprastha-delhi'),
  role: z.enum(['clinical', 'ops', 'patient']).optional().default('clinical'),
});

export const vitalsSchema = z.object({
  heartRate: z.coerce.number().min(20).max(250).optional().default(80),
  bloodPressureSystolic: z.coerce.number().min(40).max(300).optional().default(120),
  bloodPressureDiastolic: z.coerce.number().min(20).max(180).optional().default(80),
  oxygenSaturation: z.coerce.number().min(40).max(100).optional().default(98),
  respiratoryRate: z.coerce.number().min(4).max(60).optional().default(16),
  temperature: z.coerce.number().min(85).max(112).optional().default(98.6),
  painScore: z.coerce.number().min(0).max(10).optional().default(3),
});

export const checkinSchema = z.object({
  legalFullName: z.string().trim().min(2, 'Patient name is required').max(120),
  dateOfBirth: z.string().trim().optional().default('1990-01-01'),
  age: z.coerce.number().min(0).max(120).optional(),
  sex: z.enum(['M', 'F', 'O']).optional().default('O'),
  departmentId: z.string().trim().min(1).optional().default('dept-ed'),
  chiefComplaint: z.string().trim().min(3, 'Chief complaint is required').max(500),
  esiLevel: z.coerce.number().int().min(1).max(5).optional().default(3),
  vitals: vitalsSchema.optional(),
  mrn: z.string().trim().max(40).optional(),
  abhaId: z.string().trim().max(30).optional(),
  phoneNumber: z.string().trim().max(30).optional(),
  emergencyContact: z.string().trim().max(120).optional(),
  isSeniorCitizen: z.boolean().optional(),
});

export const statusUpdateSchema = z.object({
  status: z.enum([
    'checked_in',
    'in_triage',
    'triage_completed',
    'waiting_for_bed',
    'in_treatment',
    'ready_for_discharge',
    'discharged',
  ]),
  assignedRoomId: z.string().trim().min(1).optional(),
  assignedProviderId: z.string().trim().min(1).optional(),
  esiLevel: z.coerce.number().int().min(1).max(5).optional(),
  vitals: vitalsSchema.optional(),
});

export const overridePrioritySchema = z.object({
  overrideScore: z.coerce.number().min(1).max(100).optional(),
  overrideEsi: z.coerce.number().int().min(1).max(5).optional(),
  justificationCategory: z.string().trim().min(2, 'Justification category is required').max(100),
  reason: z.string().trim().min(15, 'Clinical rationale must be at least 15 characters').max(500),
});

export const triagePredictSchema = z.object({
  age: z.coerce.number().min(0).max(120).optional().default(40),
  sex: z.enum(['M', 'F', 'O']).optional().default('O'),
  chiefComplaint: z.string().trim().min(3, 'Chief complaint is required').max(500),
  vitals: vitalsSchema.optional().default({}),
});

export const departmentUpdateSchema = z.object({
  updates: z.object({
    activePhysicians: z.coerce.number().int().min(1).max(50).optional(),
    activeNurses: z.coerce.number().int().min(1).max(100).optional(),
    isDiverting: z.boolean().optional(),
    targetDoorToDoctorMinutes: z.coerce.number().int().min(0).max(240).optional(),
  }),
});

export const roomUpdateSchema = z.object({
  status: z.enum(['vacant', 'available', 'occupied', 'cleaning', 'blocked']),
  currentPatientToken: z.string().nullable().optional(),
});

export const simulateSchema = z.object({
  type: z.enum(['ambulance', 'walkin']).optional().default('walkin'),
  departmentId: z.string().trim().min(1).optional().default('dept-ed'),
});

export function validateBody(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return res.status(400).json({
        success: false,
        error: details[0]?.message || 'Invalid request payload',
        code: 'VALIDATION_ERROR',
        details,
      });
    }
    req.validatedBody = parsed.data;
    next();
  };
}

