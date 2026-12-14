import bcrypt from 'bcryptjs';
import { generatePatientDisplayToken, generateAuditHash } from './hipaa.js';
import { recalculateDepartmentQueue } from './predictionEngine.js';
import { AppError } from './middleware/errorHandler.js';
import {
  buildPublicDepartments,
  buildPublicQueueItem,
  buildHourlyPredictionResponse,
  resolveDepartmentByCodeOrId,
} from './publicQueueService.js';

// Pre-computed hash for demo password "Password@123"
const DEMO_PASSWORD_HASH = bcrypt.hashSync('Password@123', 10);

export const SEED_DEPARTMENTS = [
  {
    id: 'dept-ed',
    name: 'Emergency & Casualty (ED)',
    code: 'ED',
    facilityId: 'indraprastha-delhi',
    description: '24x7 Adult Casualty, Acute Stabilization & Chest Pain Unit',
    totalBeds: 24,
    occupiedBeds: 18,
    activePhysicians: 4,
    activeNurses: 8,
    targetDoorToDoctorMinutes: 30,
    isDiverting: false,
    surgeStatus: 'moderate',
    averageWaitMinutes: 28,
    queueCount: 6,
  },
  {
    id: 'dept-uc',
    name: 'Urgent Care & Fast-Track OPD',
    code: 'UC',
    facilityId: 'indraprastha-delhi',
    description: 'Sub-acute fever, minor fractures, lacerations & rapid clinic care',
    totalBeds: 12,
    occupiedBeds: 7,
    activePhysicians: 2,
    activeNurses: 4,
    targetDoorToDoctorMinutes: 20,
    isDiverting: false,
    surgeStatus: 'normal',
    averageWaitMinutes: 18,
    queueCount: 2,
  },
  {
    id: 'dept-ped',
    name: 'Pediatric Emergency Wing',
    code: 'PED',
    facilityId: 'indraprastha-delhi',
    description: 'Dedicated child & adolescent acute emergency bay (Ages 0–18)',
    totalBeds: 14,
    occupiedBeds: 9,
    activePhysicians: 2,
    activeNurses: 5,
    targetDoorToDoctorMinutes: 25,
    isDiverting: false,
    surgeStatus: 'normal',
    averageWaitMinutes: 22,
    queueCount: 1,
  },
  {
    id: 'dept-trauma',
    name: 'Trauma & Critical Resus',
    code: 'TRAUMA',
    facilityId: 'indraprastha-delhi',
    description: 'Level 1 Trauma resuscitation bays, stroke & STEMI alerts',
    totalBeds: 6,
    occupiedBeds: 3,
    activePhysicians: 3,
    activeNurses: 6,
    targetDoorToDoctorMinutes: 0,
    isDiverting: false,
    surgeStatus: 'normal',
    averageWaitMinutes: 0,
    queueCount: 1,
  },
];

export const SEED_PROVIDERS = [
  { id: 'prov-admin', name: 'Ananya Deshmukh', role: 'Administrator', departmentId: 'dept-ed', facility: 'indraprastha-delhi', email: 'admin@pulseflow.health', passwordHash: DEMO_PASSWORD_HASH, status: 'on_duty' },
  { id: 'prov-supervisor', name: 'Dr. Vikram Rathore, MD', role: 'Clinical Supervisor', departmentId: 'dept-trauma', facility: 'indraprastha-delhi', email: 'supervisor@pulseflow.health', passwordHash: DEMO_PASSWORD_HASH, status: 'on_duty' },
  { id: 'prov-doctor', name: 'Dr. Aisha Kapoor, MD', role: 'Clinical Provider', departmentId: 'dept-ed', facility: 'indraprastha-delhi', email: 'doctor@pulseflow.health', passwordHash: DEMO_PASSWORD_HASH, status: 'on_duty' },
  { id: 'prov-nurse', name: 'Kavita Singh, RN', role: 'Charge Nurse', departmentId: 'dept-ed', facility: 'indraprastha-delhi', email: 'nurse@pulseflow.health', passwordHash: DEMO_PASSWORD_HASH, status: 'on_duty' },
  { id: 'prov-reception', name: 'Priya Sharma', role: 'Hospital Operations', departmentId: 'dept-ed', facility: 'indraprastha-delhi', email: 'reception@pulseflow.health', passwordHash: DEMO_PASSWORD_HASH, status: 'on_duty' },
  { id: 'prov-staff', name: 'Dr. Rahul Verma, MD', role: 'Clinical Provider', departmentId: 'dept-uc', facility: 'indraprastha-delhi', email: 'staff@pulseflow.health', passwordHash: DEMO_PASSWORD_HASH, status: 'on_duty' },
  { id: 'pat-account', name: 'Arvind Patel', role: 'Patient', departmentId: 'dept-ed', facility: 'indraprastha-delhi', email: 'patient@pulseflow.health', passwordHash: DEMO_PASSWORD_HASH, status: 'active' },
];

export const SEED_ROOMS = [
  { id: 'bay-1', departmentId: 'dept-ed', name: 'Casualty Bay 01', type: 'Acute Exam', status: 'occupied', currentPatientToken: 'PT-4190' },
  { id: 'bay-2', departmentId: 'dept-ed', name: 'Casualty Bay 02', type: 'Acute Exam', status: 'vacant' },
  { id: 'bay-3', departmentId: 'dept-ed', name: 'Casualty Bay 03', type: 'Acute Exam', status: 'vacant' },
  { id: 'bay-4', departmentId: 'dept-ed', name: 'Casualty Bay 04', type: 'Acute Exam', status: 'cleaning' },
  { id: 'bay-5', departmentId: 'dept-ed', name: 'Cardiac Bay 05', type: 'Acute Exam', status: 'occupied', currentPatientToken: 'PT-8941' },
  { id: 'bay-6', departmentId: 'dept-ed', name: 'Isolation Bay 06', type: 'Isolation', status: 'vacant' },
  { id: 'bay-7', departmentId: 'dept-uc', name: 'FastTrack OPD A', type: 'Fast Track', status: 'occupied', currentPatientToken: 'PT-2284' },
  { id: 'bay-8', departmentId: 'dept-uc', name: 'FastTrack OPD B', type: 'Fast Track', status: 'vacant' },
  { id: 'bay-9', departmentId: 'dept-uc', name: 'Procedure Room C', type: 'Fast Track', status: 'vacant' },
  { id: 'bay-10', departmentId: 'dept-ped', name: 'Pediatric Suite 1', type: 'Pediatric', status: 'occupied', currentPatientToken: 'PT-6610' },
  { id: 'bay-11', departmentId: 'dept-ped', name: 'Pediatric Suite 2', type: 'Pediatric', status: 'vacant' },
  { id: 'bay-12', departmentId: 'dept-trauma', name: 'Resus Bay Alpha', type: 'Trauma/Resus', status: 'occupied', currentPatientToken: 'PT-9901' },
  { id: 'bay-13', departmentId: 'dept-trauma', name: 'Resus Bay Bravo', type: 'Trauma/Resus', status: 'vacant' },
];

export function buildSeedPatients() {
  const now = Date.now();
  const createTime = (minutesAgo) => new Date(now - minutesAgo * 60000).toISOString();

  return [
    {
      id: 'pat-1',
      displayToken: 'PT-8941',
      departmentId: 'dept-ed',
      facilityId: 'indraprastha-delhi',
      esiLevel: 2,
      chiefComplaint: 'Substernal chest pressure radiating to left arm with diaphoresis',
      age: 64,
      sex: 'M',
      isSeniorCitizen: true,
      status: 'in_treatment',
      arrivalTime: createTime(42),
      triageTime: createTime(36),
      treatmentStartTime: createTime(20),
      assignedProviderId: 'prov-doctor',
      assignedProviderName: 'Dr. Aisha Kapoor, MD',
      assignedRoomId: 'bay-5',
      assignedRoomName: 'Cardiac Bay 05',
      calculatedPriorityScore: 92,
      estimatedWaitMinutes: 0,
      waitTrend: 'stable',
      isPriorityOverridden: false,
      vitals: { heartRate: 104, bloodPressureSystolic: 154, bloodPressureDiastolic: 98, oxygenSaturation: 94, respiratoryRate: 22, temperature: 98.6, painScore: 8 },
      phi: { email: 'patient@pulseflow.health', legalFullName: 'Arvind Patel', dateOfBirth: '1962-04-18', mrn: 'MRN-882190', abhaId: '91-4421-8891-0012', phoneNumber: '+91 98112 34901', emergencyContact: 'Leela Patel (+91 98112 34902)' },
    },
    {
      id: 'pat-2',
      displayToken: 'PT-5120',
      departmentId: 'dept-ed',
      facilityId: 'indraprastha-delhi',
      esiLevel: 2,
      chiefComplaint: 'Acute sudden dyspnea, wheezing, bronchial asthma exacerbation',
      age: 68,
      sex: 'F',
      isSeniorCitizen: true,
      status: 'waiting_for_bed',
      arrivalTime: createTime(28),
      triageTime: createTime(20),
      calculatedPriorityScore: 88,
      estimatedWaitMinutes: 6,
      waitTrend: 'falling',
      isPriorityOverridden: false,
      vitals: { heartRate: 112, bloodPressureSystolic: 136, bloodPressureDiastolic: 84, oxygenSaturation: 91, respiratoryRate: 26, temperature: 99.1, painScore: 4 },
      phi: { legalFullName: 'Meera Reddy', dateOfBirth: '1958-09-12', mrn: 'MRN-741022', abhaId: '91-1904-5521-4409', phoneNumber: '+91 98450 22311', emergencyContact: 'Dilip Reddy (+91 98450 22312)' },
    },
    {
      id: 'pat-3',
      displayToken: 'PT-3341',
      departmentId: 'dept-ed',
      facilityId: 'indraprastha-delhi',
      esiLevel: 3,
      chiefComplaint: 'Right lower quadrant abdominal pain x 8h, nausea, tenderness',
      age: 34,
      sex: 'M',
      isSeniorCitizen: false,
      status: 'triage_completed',
      arrivalTime: createTime(48),
      triageTime: createTime(35),
      calculatedPriorityScore: 74,
      estimatedWaitMinutes: 14,
      waitTrend: 'stable',
      isPriorityOverridden: false,
      vitals: { heartRate: 92, bloodPressureSystolic: 128, bloodPressureDiastolic: 80, oxygenSaturation: 98, respiratoryRate: 18, temperature: 100.8, painScore: 7 },
      phi: { legalFullName: 'Rohan Sharma', dateOfBirth: '1992-02-14', mrn: 'MRN-663218', phoneNumber: '+91 98711 45200', emergencyContact: 'Kavita Sharma (+91 98711 45201)' },
    },
    {
      id: 'pat-4',
      displayToken: 'PT-7104',
      departmentId: 'dept-ed',
      facilityId: 'indraprastha-delhi',
      esiLevel: 3,
      chiefComplaint: 'Diabetic hyperglycemia (CBG 380 mg/dL), lethargy and nausea',
      age: 62,
      sex: 'M',
      isSeniorCitizen: true,
      status: 'in_triage',
      arrivalTime: createTime(32),
      calculatedPriorityScore: 71,
      estimatedWaitMinutes: 22,
      waitTrend: 'rising',
      isPriorityOverridden: false,
      vitals: { heartRate: 98, bloodPressureSystolic: 122, bloodPressureDiastolic: 76, oxygenSaturation: 97, respiratoryRate: 20, temperature: 98.4, painScore: 3 },
      phi: { legalFullName: 'Tarun Joshi', dateOfBirth: '1964-07-03', mrn: 'MRN-519084', phoneNumber: '+91 98201 77412', emergencyContact: 'Jaya Joshi (+91 98201 77413)' },
    },
    {
      id: 'pat-5',
      displayToken: 'PT-8422',
      departmentId: 'dept-ed',
      facilityId: 'indraprastha-delhi',
      esiLevel: 4,
      chiefComplaint: 'Closed distal radius wrist injury post slip and fall',
      age: 29,
      sex: 'F',
      isSeniorCitizen: false,
      status: 'checked_in',
      arrivalTime: createTime(55),
      calculatedPriorityScore: 52,
      estimatedWaitMinutes: 38,
      waitTrend: 'rising',
      isPriorityOverridden: false,
      vitals: { heartRate: 78, bloodPressureSystolic: 124, bloodPressureDiastolic: 78, oxygenSaturation: 99, respiratoryRate: 16, temperature: 98.2, painScore: 6 },
      phi: { legalFullName: 'Esha Bansal', dateOfBirth: '1997-11-21', mrn: 'MRN-391042', phoneNumber: '+91 98109 63120', emergencyContact: 'Mohan Bansal' },
    },
    {
      id: 'pat-6',
      displayToken: 'PT-1903',
      departmentId: 'dept-ed',
      facilityId: 'indraprastha-delhi',
      esiLevel: 4,
      chiefComplaint: 'Forearm laceration from kitchen knife, bleeding controlled',
      age: 36,
      sex: 'M',
      isSeniorCitizen: false,
      status: 'checked_in',
      arrivalTime: createTime(35),
      calculatedPriorityScore: 47,
      estimatedWaitMinutes: 48,
      waitTrend: 'stable',
      isPriorityOverridden: false,
      vitals: { heartRate: 74, bloodPressureSystolic: 118, bloodPressureDiastolic: 74, oxygenSaturation: 99, respiratoryRate: 14, temperature: 98.6, painScore: 5 },
      phi: { legalFullName: 'Karan Mehta', dateOfBirth: '1990-05-09', mrn: 'MRN-221980', phoneNumber: '+91 98330 11820', emergencyContact: 'Sneha Mehta' },
    },
    {
      id: 'pat-7',
      displayToken: 'PT-6029',
      departmentId: 'dept-ed',
      facilityId: 'indraprastha-delhi',
      esiLevel: 5,
      chiefComplaint: 'Hypertension prescription renewal and mild chronic lower back ache',
      age: 66,
      sex: 'M',
      isSeniorCitizen: true,
      status: 'checked_in',
      arrivalTime: createTime(40),
      calculatedPriorityScore: 28,
      estimatedWaitMinutes: 75,
      waitTrend: 'stable',
      isPriorityOverridden: false,
      vitals: { heartRate: 68, bloodPressureSystolic: 132, bloodPressureDiastolic: 82, oxygenSaturation: 98, respiratoryRate: 14, temperature: 98.4, painScore: 2 },
      phi: { legalFullName: 'Gaurav Kulkarni', dateOfBirth: '1960-08-30', mrn: 'MRN-114509', phoneNumber: '+91 98220 44190', emergencyContact: 'Hema Kulkarni' },
    },
    {
      id: 'pat-8',
      displayToken: 'PT-2284',
      departmentId: 'dept-uc',
      facilityId: 'indraprastha-delhi',
      esiLevel: 4,
      chiefComplaint: 'Mild concussion post cricket match, no vomiting or LOC',
      age: 22,
      sex: 'M',
      isSeniorCitizen: false,
      status: 'in_treatment',
      arrivalTime: createTime(25),
      triageTime: createTime(18),
      treatmentStartTime: createTime(8),
      assignedProviderId: 'prov-staff',
      assignedProviderName: 'Dr. Rahul Verma, MD',
      assignedRoomId: 'bay-7',
      assignedRoomName: 'FastTrack OPD A',
      calculatedPriorityScore: 50,
      estimatedWaitMinutes: 0,
      waitTrend: 'stable',
      isPriorityOverridden: false,
      vitals: { heartRate: 72, bloodPressureSystolic: 120, bloodPressureDiastolic: 76, oxygenSaturation: 99, respiratoryRate: 16, temperature: 98.6, painScore: 3 },
      phi: { legalFullName: 'Lakshya Agarwal', dateOfBirth: '2004-03-11', mrn: 'MRN-801122', phoneNumber: '+91 98180 77230', emergencyContact: 'Pooja Agarwal' },
    },
    {
      id: 'pat-9',
      displayToken: 'PT-4481',
      departmentId: 'dept-uc',
      facilityId: 'indraprastha-delhi',
      esiLevel: 4,
      chiefComplaint: 'Dysuria, urinary frequency and mild fever x 2 days',
      age: 34,
      sex: 'F',
      isSeniorCitizen: false,
      status: 'checked_in',
      arrivalTime: createTime(18),
      calculatedPriorityScore: 46,
      estimatedWaitMinutes: 16,
      waitTrend: 'stable',
      isPriorityOverridden: false,
      vitals: { heartRate: 84, bloodPressureSystolic: 118, bloodPressureDiastolic: 76, oxygenSaturation: 99, respiratoryRate: 16, temperature: 99.4, painScore: 4 },
      phi: { legalFullName: 'Harshita Desai', dateOfBirth: '1992-12-05', mrn: 'MRN-904128', phoneNumber: '+91 98441 90230', emergencyContact: 'Self' },
    },
    {
      id: 'pat-10',
      displayToken: 'PT-6610',
      departmentId: 'dept-ped',
      facilityId: 'indraprastha-delhi',
      esiLevel: 3,
      chiefComplaint: 'High febrile illness (103.4°F), barking croup cough, stridor at rest',
      age: 6,
      sex: 'F',
      isSeniorCitizen: false,
      status: 'in_treatment',
      arrivalTime: createTime(35),
      triageTime: createTime(28),
      treatmentStartTime: createTime(12),
      assignedProviderId: 'prov-nurse',
      assignedProviderName: 'Kavita Singh, RN',
      assignedRoomId: 'bay-10',
      assignedRoomName: 'Pediatric Suite 1',
      calculatedPriorityScore: 78,
      estimatedWaitMinutes: 0,
      waitTrend: 'stable',
      isPriorityOverridden: false,
      vitals: { heartRate: 135, bloodPressureSystolic: 102, bloodPressureDiastolic: 64, oxygenSaturation: 95, respiratoryRate: 34, temperature: 103.4, painScore: 6 },
      phi: { legalFullName: 'Lavanya Iyer', dateOfBirth: '2020-06-14', mrn: 'MRN-330912', phoneNumber: '+91 98401 33890', emergencyContact: 'Ekta Iyer' },
    },
    {
      id: 'pat-11',
      displayToken: 'PT-9901',
      departmentId: 'dept-trauma',
      facilityId: 'indraprastha-delhi',
      esiLevel: 1,
      chiefComplaint: 'Road traffic accident rollover, blunt abdominal trauma, hemorrhagic shock',
      age: 35,
      sex: 'M',
      isSeniorCitizen: false,
      status: 'in_treatment',
      arrivalTime: createTime(15),
      treatmentStartTime: createTime(15),
      assignedProviderId: 'prov-supervisor',
      assignedProviderName: 'Dr. Vikram Rathore, MD',
      assignedRoomId: 'bay-12',
      assignedRoomName: 'Resus Bay Alpha',
      calculatedPriorityScore: 99,
      estimatedWaitMinutes: 0,
      waitTrend: 'stable',
      isPriorityOverridden: false,
      vitals: { heartRate: 138, bloodPressureSystolic: 84, bloodPressureDiastolic: 48, oxygenSaturation: 89, respiratoryRate: 28, temperature: 97.4, painScore: 9 },
      phi: { legalFullName: 'Agyaat Vyakti (EMS-108)', dateOfBirth: '1991-01-01', mrn: 'MRN-TRAUMA-01', phoneNumber: 'EMS-108 Inbound', emergencyContact: 'Pending Police / Social Work ID' },
    },
    {
      id: 'pat-12',
      displayToken: 'OPD-130',
      departmentId: 'dept-uc',
      facilityId: 'indraprastha-delhi',
      esiLevel: 4,
      chiefComplaint: 'Seasonal viral fever review & blood pressure follow-up',
      age: 46,
      sex: 'F',
      isSeniorCitizen: false,
      status: 'checked_in',
      arrivalTime: createTime(12),
      calculatedPriorityScore: 44,
      estimatedWaitMinutes: 24,
      waitTrend: 'stable',
      isPriorityOverridden: false,
      vitals: { heartRate: 82, bloodPressureSystolic: 126, bloodPressureDiastolic: 80, oxygenSaturation: 99, respiratoryRate: 16, temperature: 99.6, painScore: 2 },
      phi: { legalFullName: 'Nandini Kulkarni', dateOfBirth: '1980-03-19', mrn: 'MRN-412030', phoneNumber: '+91 98114 55130', emergencyContact: 'Suresh Kulkarni' },
    },
  ];
}

class HospitalDatabase {
  constructor() {
    this.departments = new Map();
    this.patients = new Map();
    this.providers = new Map();
    this.roomBays = new Map();
    this.auditLogs = [];

    this.seedInitialData();
  }

  seedInitialData() {
    this.departments.clear();
    this.patients.clear();
    this.providers.clear();
    this.roomBays.clear();
    this.auditLogs = [];

    SEED_DEPARTMENTS.forEach((d) => this.departments.set(d.id, { ...d }));
    SEED_PROVIDERS.forEach((p) => this.providers.set(p.id, { ...p }));
    SEED_ROOMS.forEach((r) => this.roomBays.set(r.id, { ...r }));
    buildSeedPatients().forEach((p) => this.patients.set(p.id, p));

    this.addAuditLog({
      userId: 'system-init',
      userName: 'PulseFlow System Engine',
      userRole: 'System Engine',
      action: 'QUEUE_SIMULATION',
      details: 'PulseFlow Emergency Queue Engine initialized for Indraprastha Care Hospital.',
      ipAddress: '127.0.0.1',
    });

    this.addAuditLog({
      userId: 'prov-nurse',
      userName: 'Kavita Singh, RN',
      userRole: 'Charge Nurse',
      action: 'PATIENT_INTAKE',
      patientToken: 'PT-5120',
      details: 'Triaged senior citizen patient with acute dyspnea. ESI Level 2 assigned (SpO2 91%).',
      ipAddress: '10.24.11.84',
    });

    this.recalculateAllWaitTimes();
  }

  addAuditLog(entry) {
    const timestamp = new Date().toISOString();
    const id = `audit-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    const fullEntry = {
      ...entry,
      id,
      timestamp,
      tamperHash: generateAuditHash({ ...entry, timestamp }),
    };
    this.auditLogs.unshift(fullEntry);
    if (this.auditLogs.length > 500) this.auditLogs.pop();
    return fullEntry;
  }

  getAuditLogs() {
    return this.auditLogs;
  }

  getDepartments() {
    return Array.from(this.departments.values());
  }

  getDepartment(id) {
    return this.departments.get(id) || null;
  }

  updateDepartment(id, updates, user) {
    const dept = this.departments.get(id);
    if (!dept) return null;

    const prevDiversion = dept.isDiverting;
    Object.assign(dept, updates);
    this.departments.set(id, dept);

    if (updates.isDiverting !== undefined && updates.isDiverting !== prevDiversion) {
      this.addAuditLog({
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        action: 'DIVERSION_TOGGLED',
        details: `Ambulance diversion for ${dept.name} toggled to ${updates.isDiverting ? 'ACTIVE' : 'INACTIVE'}`,
        clinicalJustification: updates.isDiverting ? 'Critical casualty bed saturation' : 'Capacity restored',
        ipAddress: '10.24.11.90',
      });
    }

    if (updates.activePhysicians !== undefined || updates.activeNurses !== undefined) {
      this.addAuditLog({
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        action: 'STAFF_REALLOCATION',
        details: `Updated staffing for ${dept.name}: ${dept.activePhysicians} MDs, ${dept.activeNurses} RNs`,
        ipAddress: '10.24.11.90',
      });
      this.recalculateAllWaitTimes();
    }

    return dept;
  }

  getProviders() {
    return Array.from(this.providers.values()).map(({ passwordHash: _ph, ...safe }) => safe);
  }

  async authenticateUser(email, password) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const match = Array.from(this.providers.values()).find(
      (p) => p.email?.toLowerCase() === cleanEmail
    );
    if (!match || !match.passwordHash) return null;
    const valid = await bcrypt.compare(password, match.passwordHash);
    if (!valid) return null;
    const { passwordHash: _ph, ...safeUser } = match;
    return safeUser;
  }

  async registerProvider(data) {
    const cleanEmail = data.email.trim().toLowerCase();
    const existing = Array.from(this.providers.values()).find(
      (p) => p.email?.toLowerCase() === cleanEmail
    );
    if (existing) {
      throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
    }

    const id = `prov-${Date.now()}`;
    const passwordHash = await bcrypt.hash(data.password, 10);
    const mappedRole =
      data.role === 'clinical'
        ? 'Clinical Provider'
        : data.role === 'patient'
        ? 'Patient'
        : 'Hospital Operations';

    const newProvider = {
      id,
      name: `${data.firstName} ${data.lastName}`.trim(),
      role: mappedRole,
      departmentId: data.department || 'dept-ed',
      facility: data.facility || 'indraprastha-delhi',
      status: 'on_duty',
      email: cleanEmail,
      passwordHash,
      npi: data.npi,
    };
    this.providers.set(id, newProvider);

    this.addAuditLog({
      userId: id,
      userName: newProvider.name,
      userRole: newProvider.role,
      action: 'PROVIDER_REGISTERED',
      details: `New ${mappedRole} account registered for ${newProvider.facility}.`,
      ipAddress: '10.24.11.99',
    });

    const { passwordHash: _ph, ...safeUser } = newProvider;
    return safeUser;
  }

  getRooms() {
    return Array.from(this.roomBays.values());
  }

  updateRoom(id, updates) {
    const room = this.roomBays.get(id);
    if (!room) return null;
    Object.assign(room, updates);
    this.roomBays.set(id, room);
    return room;
  }

  getAllPatients() {
    return Array.from(this.patients.values());
  }

  getPatient(id) {
    return this.patients.get(id) || null;
  }

  getPatientByToken(token) {
    const cleanToken = token.trim().toUpperCase();
    return (
      Array.from(this.patients.values()).find(
        (p) => p.displayToken.toUpperCase() === cleanToken
      ) || null
    );
  }

  getPatientByEmail(email) {
    const clean = String(email || '').trim().toLowerCase();
    return (
      Array.from(this.patients.values()).find((p) => p.phi?.email?.toLowerCase() === clean) ||
      null
    );
  }

  revealPatientPhi(patientId, actor, ipAddress = '127.0.0.1') {
    const patient = this.patients.get(patientId);
    if (!patient) return null;

    this.addAuditLog({
      userId: actor.id,
      userName: actor.name,
      userRole: actor.role,
      action: 'PHI_REVEALED',
      patientToken: patient.displayToken,
      details: `Authorized staff revealed protected identity fields for token ${patient.displayToken}.`,
      ipAddress,
    });

    return patient.phi || {};
  }

  checkInPatient(data) {
    const id = `pat-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const displayToken = generatePatientDisplayToken();
    const esiLevel = Number(data.esiLevel) || 3;
    const ageNum = data.age !== undefined ? Number(data.age) : undefined;
    const isSeniorCitizen = Boolean(data.isSeniorCitizen || (ageNum !== undefined && ageNum >= 60));

    const newPatient = {
      id,
      displayToken,
      departmentId: data.departmentId || 'dept-ed',
      facilityId: 'indraprastha-delhi',
      esiLevel,
      chiefComplaint: data.chiefComplaint,
      age: ageNum,
      sex: data.sex || 'O',
      isSeniorCitizen,
      status: 'checked_in',
      arrivalTime: new Date().toISOString(),
      calculatedPriorityScore: 50,
      estimatedWaitMinutes: 20,
      waitTrend: 'stable',
      isPriorityOverridden: false,
      vitals: data.vitals,
      phi: {
        legalFullName: data.legalFullName,
        dateOfBirth: data.dateOfBirth,
        mrn: data.mrn || `MRN-${Math.floor(100000 + Math.random() * 900000)}`,
        abhaId: data.abhaId,
        phoneNumber: data.phoneNumber || '+91 98000 00000',
        emergencyContact: data.emergencyContact || 'None provided',
      },
    };

    this.patients.set(id, newPatient);

    this.addAuditLog({
      userId: data.recordedBy?.id || 'system',
      userName: data.recordedBy?.name || 'Intake Desk',
      userRole: data.recordedBy?.role || 'Staff',
      action: 'PATIENT_INTAKE',
      patientToken: displayToken,
      details: `Intake recorded for ${displayToken}. ESI Level ${esiLevel}.${isSeniorCitizen ? ' Senior Citizen (60+).' : ''}`,
      ipAddress: '10.24.11.84',
    });

    this.recalculateAllWaitTimes();
    return this.patients.get(id);
  }

  updatePatientStatus(patientId, newStatus, extra = {}) {
    const patient = this.patients.get(patientId);
    if (!patient) return null;

    // Atomic check before mutating room state so a bay cannot be double-booked
    if (extra.assignedRoomId) {
      const targetRoom = this.roomBays.get(extra.assignedRoomId);
      if (!targetRoom) throw new AppError('Assigned room bay not found', 404, 'ROOM_NOT_FOUND');
      if (targetRoom.status !== 'vacant' && targetRoom.status !== 'available') {
        throw new AppError(
          `Room ${targetRoom.name} is currently ${targetRoom.status} and cannot be double-booked.`,
          409,
          'ROOM_CONFLICT'
        );
      }
      targetRoom.status = 'occupied';
      targetRoom.currentPatientToken = patient.displayToken;
      this.roomBays.set(targetRoom.id, targetRoom);
      patient.assignedRoomId = targetRoom.id;
      patient.assignedRoomName = targetRoom.name;
    }

    const oldStatus = patient.status;
    patient.status = newStatus;

    if (extra.esiLevel) patient.esiLevel = extra.esiLevel;
    if (extra.vitals) patient.vitals = extra.vitals;

    if (newStatus === 'in_triage' && !patient.triageTime) {
      patient.triageTime = new Date().toISOString();
    }
    if (newStatus === 'in_treatment') {
      patient.treatmentStartTime = new Date().toISOString();
      patient.estimatedWaitMinutes = 0;
    }
    if (newStatus === 'discharged') {
      patient.dischargedTime = new Date().toISOString();
      patient.estimatedWaitMinutes = 0;
      if (patient.assignedRoomId) {
        const room = this.roomBays.get(patient.assignedRoomId);
        if (room) {
          room.status = 'cleaning';
          room.currentPatientToken = undefined;
          this.roomBays.set(room.id, room);
        }
      }
    }

    if (extra.assignedProviderId) {
      patient.assignedProviderId = extra.assignedProviderId;
      const provider = this.providers.get(extra.assignedProviderId);
      if (provider) patient.assignedProviderName = provider.name;
    }

    this.patients.set(patientId, patient);

    this.addAuditLog({
      userId: extra.user?.id || 'system',
      userName: extra.user?.name || 'System',
      userRole: extra.user?.role || 'Staff',
      action: newStatus === 'discharged' ? 'PATIENT_DISCHARGE' : 'STATUS_CHANGE',
      patientToken: patient.displayToken,
      details: `Status progressed from ${oldStatus} to ${newStatus}.${patient.assignedRoomName ? ` Bay: ${patient.assignedRoomName}.` : ''}`,
      ipAddress: '10.24.11.84',
    });

    this.recalculateAllWaitTimes();
    return patient;
  }

  overridePriority(patientId, params) {
    const patient = this.patients.get(patientId);
    if (!patient) return null;

    if (!patient.originalEsiLevel) patient.originalEsiLevel = patient.esiLevel;
    const isReset = params.justificationCategory === 'De-escalation / Normalization';

    patient.isPriorityOverridden = !isReset;
    patient.overrideReason = `${params.justificationCategory}: ${params.reason}`;
    patient.overriddenBy = params.user.name;
    patient.overriddenAt = new Date().toISOString();

    if (isReset) {
      patient.isPriorityOverridden = false;
      patient.esiLevel = patient.originalEsiLevel || patient.esiLevel;
    } else {
      if (params.overrideEsi) patient.esiLevel = params.overrideEsi;
      patient.calculatedPriorityScore = params.overrideScore !== undefined ? params.overrideScore : 98;
    }

    this.patients.set(patientId, patient);

    this.addAuditLog({
      userId: params.user.id,
      userName: params.user.name,
      userRole: params.user.role,
      action: 'PRIORITY_OVERRIDE',
      patientToken: patient.displayToken,
      clinicalJustification: `${params.justificationCategory} - ${params.reason}`,
      details: `Priority manually ${isReset ? 'RESET' : `OVERRIDDEN to Score ${patient.calculatedPriorityScore} (ESI ${patient.esiLevel})`}.`,
      ipAddress: '10.24.11.99',
    });

    this.recalculateAllWaitTimes();
    return patient;
  }

  recalculateAllWaitTimes() {
    const allPatients = Array.from(this.patients.values());
    const allProviders = Array.from(this.providers.values());
    const allRooms = Array.from(this.roomBays.values());

    for (const [deptId, dept] of this.departments.entries()) {
      const updatedDeptPatients = recalculateDepartmentQueue(allPatients, dept, allProviders, allRooms);
      for (const p of updatedDeptPatients) {
        this.patients.set(p.id, p);
      }

      const activeWaiting = updatedDeptPatients.filter((p) =>
        ['checked_in', 'in_triage', 'triage_completed', 'waiting_for_bed'].includes(p.status)
      );

      const occupiedBaysCount = allRooms.filter(
        (r) => r.departmentId === deptId && r.status === 'occupied'
      ).length;
      if (occupiedBaysCount > 0) {
        dept.occupiedBeds = Math.max(dept.occupiedBeds || 0, occupiedBaysCount);
      }

      dept.queueCount = activeWaiting.length;
      dept.averageWaitMinutes =
        activeWaiting.length > 0
          ? Math.round(activeWaiting.reduce((acc, c) => acc + c.estimatedWaitMinutes, 0) / activeWaiting.length)
          : 0;

      const bedOccupancyRatio = dept.occupiedBeds / Math.max(1, dept.totalBeds);
      if (bedOccupancyRatio > 0.9 || dept.averageWaitMinutes > 45) {
        dept.surgeStatus = 'critical';
      } else if (bedOccupancyRatio > 0.7 || dept.averageWaitMinutes > 25) {
        dept.surgeStatus = 'moderate';
      } else {
        dept.surgeStatus = 'normal';
      }

      this.departments.set(deptId, dept);
    }
  }

  getAnalytics({ range = 'today', startDate, endDate } = {}) {
    const depts = Array.from(this.departments.values());
    const allPatients = Array.from(this.patients.values());

    const now = Date.now();
    let fromMs = now - 24 * 60 * 60 * 1000;
    let toMs = now + 60 * 1000;
    if (range === '7d') fromMs = now - 7 * 24 * 60 * 60 * 1000;
    else if (range === '30d') fromMs = now - 30 * 24 * 60 * 60 * 1000;
    else if (range === 'custom' && startDate && endDate) {
      fromMs = new Date(`${startDate}T00:00:00`).getTime();
      toMs = new Date(`${endDate}T23:59:59`).getTime();
    }

    const scopedPatients = allPatients.filter((p) => {
      const ts = new Date(p.arrivalTime || now).getTime();
      return Number.isFinite(ts) ? ts >= fromMs && ts <= toMs : true;
    });

    const esiMeta = {
      1: { label: 'ESI 1 - Resuscitation', color: '#dc2626' },
      2: { label: 'ESI 2 - Emergent', color: '#ea580c' },
      3: { label: 'ESI 3 - Urgent', color: '#d97706' },
      4: { label: 'ESI 4 - Less Urgent', color: '#16a34a' },
      5: { label: 'ESI 5 - Non-Urgent', color: '#2563eb' },
    };

    const acuityDistribution = [1, 2, 3, 4, 5].map((lvl) => {
      const matching = scopedPatients.filter((p) => Number(p.esiLevel) === lvl);
      const avgWait = matching.length
        ? Math.round(matching.reduce((s, p) => s + (p.estimatedWaitMinutes || 0), 0) / matching.length)
        : 0;
      return {
        esiLevel: lvl,
        count: matching.length,
        averageWaitMinutes: avgWait,
        label: esiMeta[lvl].label,
        color: esiMeta[lvl].color,
      };
    });

    const departmentThroughput = depts.map((d) => {
      const dp = scopedPatients.filter((p) => p.departmentId === d.id);
      const treated = dp.filter((p) => p.treatmentStartTime && p.arrivalTime);
      const doorToDocAvg = treated.length
        ? Math.round(
            treated.reduce(
              (acc, p) =>
                acc +
                Math.max(0, (new Date(p.treatmentStartTime).getTime() - new Date(p.arrivalTime).getTime()) / 60000),
              0
            ) / treated.length
          )
        : d.averageWaitMinutes || 0;

      const discharged = dp.filter((p) => p.dischargedTime && p.arrivalTime);
      const losAvg = discharged.length
        ? Math.round(
            discharged.reduce(
              (acc, p) =>
                acc +
                Math.max(15, (new Date(p.dischargedTime).getTime() - new Date(p.arrivalTime).getTime()) / 60000),
              0
            ) / discharged.length
          )
        : Math.max(45, doorToDocAvg * 3 + 35);

      const targetSla = d.targetDoorToDoctorMinutes || 30;
      const withinSla = dp.filter((p) => (p.estimatedWaitMinutes || 0) <= Math.max(15, targetSla)).length;
      const targetMetPercentage = dp.length ? Math.round((withinSla / dp.length) * 100) : 100;

      return {
        departmentId: d.id,
        name: d.name,
        totalPatientsToday: dp.length,
        currentWaitTimeAvg: d.averageWaitMinutes || 0,
        doorToDoctorAvg: doorToDocAvg,
        lengthOfStayAvg: losAvg,
        lwbsRate: d.surgeStatus === 'critical' ? 2.1 : d.surgeStatus === 'moderate' ? 1.2 : 0.4,
        bedTurnoverRate: Number((Math.max(1, d.occupiedBeds || 1) / Math.max(1, d.totalBeds || 1) * 4.2).toFixed(1)),
        targetMetPercentage,
      };
    });

    // Group hourly arrivals/discharges dynamically from live timestamps
    const buckets = new Map();
    for (const p of scopedPatients) {
      const dt = new Date(p.arrivalTime || now);
      const hourKey = `${String(dt.getHours()).padStart(2, '0')}:00`;
      const b = buckets.get(hourKey) || { hour: hourKey, arrivals: 0, discharges: 0, waitSum: 0, count: 0 };
      b.arrivals += 1;
      if (p.status === 'discharged') b.discharges += 1;
      b.waitSum += p.estimatedWaitMinutes || 0;
      b.count += 1;
      buckets.set(hourKey, b);
    }

    const hourlySurgeData = Array.from(buckets.values())
      .sort((a, b) => a.hour.localeCompare(b.hour))
      .map((b) => ({
        hour: b.hour,
        arrivals: b.arrivals,
        discharges: b.discharges,
        averageWait: b.count ? Math.round(b.waitSum / b.count) : 0,
      }));

    const avgDtd = departmentThroughput.length
      ? Math.round(departmentThroughput.reduce((s, d) => s + d.doorToDoctorAvg, 0) / departmentThroughput.length)
      : 0;
    const avgLos = departmentThroughput.length
      ? Math.round(departmentThroughput.reduce((s, d) => s + d.lengthOfStayAvg, 0) / departmentThroughput.length)
      : 0;

    return {
      departmentThroughput,
      hourlySurgeData,
      acuityDistribution,
      kpis: {
        averageDoorToDoctor: avgDtd,
        averageLengthOfStay: avgLos,
        lwbsRate: Number(
          (
            departmentThroughput.reduce((s, d) => s + d.lwbsRate, 0) /
            Math.max(1, departmentThroughput.length)
          ).toFixed(1)
        ),
        totalPatientsTreated: scopedPatients.length,
        bedTurnoverVelocity: Number(
          (
            departmentThroughput.reduce((s, d) => s + d.bedTurnoverRate, 0) /
            Math.max(1, departmentThroughput.length)
          ).toFixed(1)
        ),
        hipaaComplianceScore: 100,
      },
    };
  }

  getPublicDepartments() {
    return buildPublicDepartments(this.getDepartments(), this.getAllPatients());
  }

  getPublicQueueStatus(token) {
    const patient = this.getPatientByToken(token);
    if (!patient) return null;
    return buildPublicQueueItem(patient, this.getAllPatients(), this.getDepartments());
  }

  getPublicSampleTokens() {
    const all = this.getAllPatients();
    const preferred = ['OPD-130', 'PT-5120', 'PT-3341', 'PT-8941'];
    const result = [];
    for (const tok of preferred) {
      const match = all.find((p) => p.displayToken === tok);
      if (match) result.push({ token: match.displayToken, status: match.status });
    }
    return result;
  }

  getPublicHourlyPrediction(deptParam = 'OPD') {
    const departments = this.getDepartments();
    const dept = resolveDepartmentByCodeOrId(departments, deptParam);
    const patients = dept
      ? this.getAllPatients().filter((p) => p.departmentId === dept.id)
      : [];

    const bucketMap = new Map();
    for (const p of patients) {
      const hr = new Date(p.arrivalTime || Date.now()).getHours();
      const prev = bucketMap.get(hr) || { hour: hr, totalWait: 0, visitCount: 0 };
      prev.totalWait += Number(p.estimatedWaitMinutes) || 0;
      prev.visitCount += 1;
      bucketMap.set(hr, prev);
    }

    const historicalBuckets = Array.from(bucketMap.values()).map((b) => ({
      hour: b.hour,
      avgWait: b.visitCount ? b.totalWait / b.visitCount : 0,
      visitCount: b.visitCount,
    }));

    return buildHourlyPredictionResponse({ dept, historicalBuckets });
  }
}

export const db = new HospitalDatabase();
