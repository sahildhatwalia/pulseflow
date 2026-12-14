import mongoose from 'mongoose';

const departmentSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: String,
    code: String,
    facilityId: { type: String, default: 'indraprastha-delhi' },
    description: String,
    totalBeds: Number,
    occupiedBeds: { type: Number, default: 0 },
    activePhysicians: { type: Number, default: 0 },
    activeNurses: { type: Number, default: 0 },
    targetDoorToDoctorMinutes: Number,
    isDiverting: { type: Boolean, default: false },
    surgeStatus: { type: String, default: 'normal' },
    averageWaitMinutes: { type: Number, default: 0 },
    queueCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const providerSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: String,
    role: String,
    departmentId: String,
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    npi: String,
    facility: { type: String, default: 'indraprastha-delhi' },
    status: { type: String, default: 'on_duty' },
  },
  { timestamps: true }
);

const roomBaySchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    departmentId: { type: String, index: true },
    name: String,
    type: String,
    status: { type: String, default: 'vacant', index: true },
    currentPatientToken: String,
  },
  { timestamps: true }
);

const patientSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    displayToken: { type: String, required: true, unique: true, index: true },
    departmentId: { type: String, index: true },
    facilityId: { type: String, default: 'indraprastha-delhi' },
    esiLevel: { type: Number, default: 3, index: true },
    originalEsiLevel: Number,
    chiefComplaint: String,
    age: Number,
    sex: { type: String, default: 'O' },
    isSeniorCitizen: { type: Boolean, default: false },
    status: { type: String, default: 'checked_in', index: true },
    arrivalTime: { type: Date, index: true },
    triageTime: Date,
    treatmentStartTime: Date,
    dischargedTime: Date,
    assignedProviderId: String,
    assignedProviderName: String,
    assignedRoomId: String,
    assignedRoomName: String,
    calculatedPriorityScore: { type: Number, default: 50 },
    estimatedWaitMinutes: { type: Number, default: 0 },
    waitTrend: { type: String, default: 'stable' },
    isPriorityOverridden: { type: Boolean, default: false },
    overrideReason: String,
    overriddenBy: String,
    overriddenAt: Date,
    vitals: {
      heartRate: Number,
      bloodPressureSystolic: Number,
      bloodPressureDiastolic: Number,
      oxygenSaturation: Number,
      respiratoryRate: Number,
      temperature: Number,
      painScore: Number,
    },
    phi: {
      legalFullName: String,
      dateOfBirth: String,
      mrn: String,
      abhaId: String,
      phoneNumber: String,
      emergencyContact: String,
      email: String,
    },
  },
  { timestamps: true }
);

patientSchema.index({ createdAt: -1 });
patientSchema.index({ 'phi.email': 1 });
patientSchema.index({ departmentId: 1, status: 1, esiLevel: 1 });

const auditLogSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    timestamp: { type: Date, index: true },
    userId: String,
    userName: String,
    userRole: String,
    action: { type: String, index: true },
    patientToken: String,
    details: String,
    clinicalJustification: String,
    ipAddress: String,
    tamperHash: String,
  },
  { timestamps: true }
);

export const Department = mongoose.model('Department', departmentSchema);
export const Provider = mongoose.model('Provider', providerSchema);
export const RoomBay = mongoose.model('RoomBay', roomBaySchema);
export const Patient = mongoose.model('Patient', patientSchema);
export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
