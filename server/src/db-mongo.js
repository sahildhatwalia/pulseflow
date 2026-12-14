import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { Department, Provider, RoomBay, Patient, AuditLog } from './models/index.js';
import { generatePatientDisplayToken, generateAuditHash } from './hipaa.js';
import { recalculateDepartmentQueue } from './predictionEngine.js';
import { config } from './config/env.js';
import { AppError } from './middleware/errorHandler.js';
import {
  db as memoryDb,
  SEED_DEPARTMENTS,
  SEED_PROVIDERS,
  SEED_ROOMS,
  buildSeedPatients,
} from './db.js';
import {
  buildPublicDepartments,
  buildPublicQueueItem,
  buildHourlyPredictionResponse,
  resolveDepartmentByCodeOrId,
} from './publicQueueService.js';

class MongoDatabase {
  constructor() {
    this.useMemory = false;
    this.memoryDb = memoryDb;
  }

  async connect() {
    if (config.useMemoryDb) {
      this.useMemory = true;
      console.log('Running with in-memory hospital database.');
      return;
    }
    try {
      const connectPromise = mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 1500 });
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Connection timeout')), 1500)
      );
      await Promise.race([connectPromise, timeoutPromise]);
      this.useMemory = false;
      console.log('Connected to MongoDB');

      const [deptCount, providerCount] = await Promise.all([
        Department.countDocuments(),
        Provider.countDocuments(),
      ]);

      if (deptCount === 0 || providerCount < SEED_PROVIDERS.length) {
        console.log('Seeding initial MongoDB hospital records...');
        await this.seedInitialData();
      } else {
        for (const prov of SEED_PROVIDERS) {
          await Provider.updateOne(
            { email: prov.email },
            { $setOnInsert: prov },
            { upsert: true }
          ).catch(() => {});
        }
      }
    } catch (err) {
      this.useMemory = true;
      console.warn(`MongoDB unavailable (${err.message}). Falling back to in-memory database.`);
    }
  }

  async seedInitialData() {
    await Promise.all([
      Department.deleteMany({}),
      Provider.deleteMany({}),
      RoomBay.deleteMany({}),
      Patient.deleteMany({}),
      AuditLog.deleteMany({}),
    ]);

    await Department.insertMany(SEED_DEPARTMENTS);
    await Provider.insertMany(SEED_PROVIDERS);
    await RoomBay.insertMany(SEED_ROOMS);
    await Patient.insertMany(buildSeedPatients());

    await this.addAuditLog({
      userId: 'system-init',
      userName: 'PulseFlow System Engine',
      userRole: 'System Engine',
      action: 'SYSTEM_SEED',
      details: 'Database initialized idempotently for Indraprastha Care Hospital.',
      ipAddress: '127.0.0.1',
    });

    await this.recalculateAllWaitTimes();
  }

  async addAuditLog(entry) {
    const timestamp = new Date();
    const id = `audit-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    return AuditLog.create({
      ...entry,
      id,
      timestamp,
      tamperHash: generateAuditHash({ ...entry, timestamp: timestamp.toISOString() }),
    });
  }

  async getAuditLogs() {
    return AuditLog.find().sort({ timestamp: -1 }).limit(100).lean();
  }

  async getDepartments() {
    return Department.find().lean();
  }

  async getDepartment(id) {
    return Department.findOne({ id }).lean();
  }

  async updateDepartment(id, updates, user) {
    const dept = await Department.findOne({ id });
    if (!dept) return null;

    const prevDiversion = dept.isDiverting;
    Object.assign(dept, updates);
    await dept.save();

    if (updates.isDiverting !== undefined && updates.isDiverting !== prevDiversion) {
      await this.addAuditLog({
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        action: 'DIVERSION_TOGGLED',
        details: `Ambulance diversion for ${dept.name} toggled to ${updates.isDiverting ? 'ACTIVE' : 'INACTIVE'}`,
        ipAddress: '10.24.11.90',
      });
    }

    if (updates.activePhysicians !== undefined || updates.activeNurses !== undefined) {
      await this.addAuditLog({
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        action: 'STAFF_REALLOCATION',
        details: `Updated staffing for ${dept.name}: ${dept.activePhysicians} MDs, ${dept.activeNurses} RNs`,
        ipAddress: '10.24.11.90',
      });
      await this.recalculateAllWaitTimes();
    }

    return dept.toObject();
  }

  async getProviders() {
    return Provider.find().select('-passwordHash').lean();
  }

  async authenticateUser(email, password) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const user = await Provider.findOne({ email: cleanEmail }).lean();
    if (!user || !user.passwordHash) return null;
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return null;
    const { passwordHash: _ph, ...safe } = user;
    return safe;
  }

  async registerProvider(data) {
    const cleanEmail = data.email.trim().toLowerCase();
    const exists = await Provider.findOne({ email: cleanEmail }).lean();
    if (exists) {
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

    const created = await Provider.create({
      id,
      name: `${data.firstName} ${data.lastName}`.trim(),
      role: mappedRole,
      departmentId: data.department || 'dept-ed',
      facility: data.facility || 'indraprastha-delhi',
      status: 'on_duty',
      email: cleanEmail,
      passwordHash,
      npi: data.npi,
    });

    await this.addAuditLog({
      userId: id,
      userName: created.name,
      userRole: mappedRole,
      action: 'PROVIDER_REGISTERED',
      details: `New ${mappedRole} account registered for ${created.facility}.`,
      ipAddress: '10.24.11.99',
    });

    const { passwordHash: _ph, ...safe } = created.toObject();
    return safe;
  }

  async getRooms() {
    return RoomBay.find().lean();
  }

  async updateRoom(id, updates) {
    return RoomBay.findOneAndUpdate({ id }, updates, { new: true }).lean();
  }

  async getAllPatients() {
    return Patient.find().lean();
  }

  async getPatient(id) {
    return Patient.findOne({ id }).lean();
  }

  async getPatientByToken(token) {
    const cleanToken = token.trim().toUpperCase();
    return Patient.findOne({ displayToken: cleanToken }).lean();
  }

  async getPatientByEmail(email) {
    return Patient.findOne({ 'phi.email': String(email || '').trim().toLowerCase() }).lean();
  }

  async revealPatientPhi(patientId, actor, ipAddress = '127.0.0.1') {
    const patient = await Patient.findOne({ id: patientId }).lean();
    if (!patient) return null;

    await this.addAuditLog({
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

  async checkInPatient(data) {
    const id = `pat-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const displayToken = generatePatientDisplayToken();
    const esiLevel = Number(data.esiLevel) || 3;
    const ageNum = data.age !== undefined ? Number(data.age) : undefined;
    const isSeniorCitizen = Boolean(data.isSeniorCitizen || (ageNum !== undefined && ageNum >= 60));

    const newPatient = await Patient.create({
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
      arrivalTime: new Date(),
      calculatedPriorityScore: 50,
      estimatedWaitMinutes: 20,
      vitals: data.vitals,
      phi: {
        legalFullName: data.legalFullName,
        dateOfBirth: data.dateOfBirth,
        mrn: data.mrn || `MRN-${Math.floor(100000 + Math.random() * 900000)}`,
        abhaId: data.abhaId,
        phoneNumber: data.phoneNumber || '+91 98000 00000',
        emergencyContact: data.emergencyContact || 'None provided',
      },
    });

    await this.addAuditLog({
      userId: data.recordedBy?.id || 'system',
      userName: data.recordedBy?.name || 'Intake Desk',
      userRole: data.recordedBy?.role || 'Staff',
      action: 'PATIENT_INTAKE',
      patientToken: displayToken,
      details: `Intake recorded for ${displayToken}. ESI Level ${esiLevel}.`,
      ipAddress: '10.24.11.84',
    });

    await this.recalculateAllWaitTimes();
    return newPatient.toObject();
  }

  async updatePatientStatus(patientId, newStatus, extra = {}) {
    const executeUpdate = async (session = null) => {
      const patientQuery = Patient.findOne({ id: patientId });
      if (session) patientQuery.session(session);
      const patient = await patientQuery;
      if (!patient) return null;

      const oldStatus = patient.status;
      patient.status = newStatus;

      if (extra.esiLevel) patient.esiLevel = extra.esiLevel;
      if (extra.vitals) patient.vitals = extra.vitals;

      if (newStatus === 'in_triage' && !patient.triageTime) patient.triageTime = new Date();
      if (newStatus === 'in_treatment') {
        patient.treatmentStartTime = new Date();
        patient.estimatedWaitMinutes = 0;
      }

      if (extra.assignedRoomId) {
        // Atomic conditional lock prevents double-booking across concurrent requests
        const room = await RoomBay.findOneAndUpdate(
          { id: extra.assignedRoomId, status: { $in: ['vacant', 'available'] } },
          { status: 'occupied', currentPatientToken: patient.displayToken },
          { new: true, ...(session ? { session } : {}) }
        );
        if (!room) {
          throw new AppError(
            'Selected room bay is already occupied or unavailable.',
            409,
            'ROOM_CONFLICT'
          );
        }
        patient.assignedRoomId = room.id;
        patient.assignedRoomName = room.name;
      }

      if (newStatus === 'discharged') {
        patient.dischargedTime = new Date();
        patient.estimatedWaitMinutes = 0;
        if (patient.assignedRoomId) {
          await RoomBay.findOneAndUpdate(
            { id: patient.assignedRoomId },
            { status: 'cleaning', currentPatientToken: null },
            session ? { session } : {}
          );
        }
      }

      if (extra.assignedProviderId) {
        patient.assignedProviderId = extra.assignedProviderId;
        const provider = await Provider.findOne({ id: extra.assignedProviderId }).lean();
        if (provider) patient.assignedProviderName = provider.name;
      }

      await patient.save(session ? { session } : undefined);

      await this.addAuditLog({
        userId: extra.user?.id || 'system',
        userName: extra.user?.name || 'System',
        userRole: extra.user?.role || 'Staff',
        action: newStatus === 'discharged' ? 'PATIENT_DISCHARGE' : 'STATUS_CHANGE',
        patientToken: patient.displayToken,
        details: `Status progressed from ${oldStatus} to ${newStatus}.${patient.assignedRoomName ? ` Bay: ${patient.assignedRoomName}.` : ''}`,
        ipAddress: '10.24.11.84',
      });

      return patient.toObject();
    };

    let result;
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        result = await executeUpdate(session);
      });
    } catch (err) {
      // Standalone local mongod without replica set throws code 20 / IllegalOperation on transactions;
      // fall back to atomic findOneAndUpdate lock without multi-doc transaction.
      if (err?.message?.includes('Transaction numbers are only allowed on a replica set')) {
        result = await executeUpdate(null);
      } else {
        throw err;
      }
    } finally {
      await session.endSession();
    }

    if (result) await this.recalculateAllWaitTimes();
    return result;
  }

  async overridePriority(patientId, params) {
    const patient = await Patient.findOne({ id: patientId });
    if (!patient) return null;

    if (!patient.originalEsiLevel) patient.originalEsiLevel = patient.esiLevel;
    const isReset = params.justificationCategory === 'De-escalation / Normalization';

    patient.isPriorityOverridden = !isReset;
    patient.overrideReason = `${params.justificationCategory}: ${params.reason}`;
    patient.overriddenBy = params.user.name;
    patient.overriddenAt = new Date();

    if (isReset) {
      patient.isPriorityOverridden = false;
      patient.esiLevel = patient.originalEsiLevel || patient.esiLevel;
    } else {
      if (params.overrideEsi) patient.esiLevel = params.overrideEsi;
      patient.calculatedPriorityScore = params.overrideScore !== undefined ? params.overrideScore : 98;
    }

    await patient.save();

    await this.addAuditLog({
      userId: params.user.id,
      userName: params.user.name,
      userRole: params.user.role,
      action: 'PRIORITY_OVERRIDE',
      patientToken: patient.displayToken,
      clinicalJustification: `${params.justificationCategory} - ${params.reason}`,
      details: `Priority manually ${isReset ? 'RESET' : 'OVERRIDDEN'}.`,
      ipAddress: '10.24.11.99',
    });

    await this.recalculateAllWaitTimes();
    return patient.toObject();
  }

  async recalculateAllWaitTimes() {
    const [allPatients, allProviders, allRooms, allDepts] = await Promise.all([
      Patient.find().lean(),
      Provider.find().select('-passwordHash').lean(),
      RoomBay.find().lean(),
      Department.find(),
    ]);

    for (const dept of allDepts) {
      const updatedDeptPatients = recalculateDepartmentQueue(allPatients, dept, allProviders, allRooms);

      if (updatedDeptPatients.length > 0) {
        const bulkOps = updatedDeptPatients.map((p) => ({
          updateOne: {
            filter: { id: p.id },
            update: {
              $set: {
                estimatedWaitMinutes: p.estimatedWaitMinutes,
                calculatedPriorityScore: p.calculatedPriorityScore,
                waitTrend: p.waitTrend,
              },
            },
          },
        }));
        await Patient.bulkWrite(bulkOps, { ordered: false });
      }

      const activeWaiting = updatedDeptPatients.filter((p) =>
        ['checked_in', 'in_triage', 'triage_completed', 'waiting_for_bed'].includes(p.status)
      );

      dept.queueCount = activeWaiting.length;
      dept.averageWaitMinutes =
        activeWaiting.length > 0
          ? Math.round(activeWaiting.reduce((acc, c) => acc + c.estimatedWaitMinutes, 0) / activeWaiting.length)
          : 0;

      const bedOccupancyRatio = (dept.occupiedBeds || 0) / Math.max(1, dept.totalBeds || 1);
      if (bedOccupancyRatio > 0.9 || dept.averageWaitMinutes > 45) {
        dept.surgeStatus = 'critical';
      } else if (bedOccupancyRatio > 0.7 || dept.averageWaitMinutes > 25) {
        dept.surgeStatus = 'moderate';
      } else {
        dept.surgeStatus = 'normal';
      }

      await dept.save();
    }
  }

  async getAnalytics({ range = 'today', startDate, endDate } = {}) {
    const now = new Date();
    let fromDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    let toDate = now;
    if (range === '7d') fromDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    else if (range === '30d') fromDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    else if (range === 'custom' && startDate && endDate) {
      fromDate = new Date(`${startDate}T00:00:00`);
      toDate = new Date(`${endDate}T23:59:59`);
    }

    const matchStage = { arrivalTime: { $gte: fromDate, $lte: toDate } };

    const [depts, acuityAgg, deptAgg, hourlyAgg] = await Promise.all([
      Department.find().lean(),
      Patient.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: '$esiLevel',
            count: { $sum: 1 },
            averageWaitMinutes: { $avg: '$estimatedWaitMinutes' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Patient.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: '$departmentId',
            totalPatients: { $sum: 1 },
            avgWait: { $avg: '$estimatedWaitMinutes' },
          },
        },
      ]),
      Patient.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: { $hour: '$arrivalTime' },
            arrivals: { $sum: 1 },
            discharges: {
              $sum: { $cond: [{ $eq: ['$status', 'discharged'] }, 1, 0] },
            },
            averageWait: { $avg: '$estimatedWaitMinutes' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const esiMeta = {
      1: { label: 'ESI 1 - Resuscitation', color: '#dc2626' },
      2: { label: 'ESI 2 - Emergent', color: '#ea580c' },
      3: { label: 'ESI 3 - Urgent', color: '#d97706' },
      4: { label: 'ESI 4 - Less Urgent', color: '#16a34a' },
      5: { label: 'ESI 5 - Non-Urgent', color: '#2563eb' },
    };

    const acuityDistribution = [1, 2, 3, 4, 5].map((lvl) => {
      const row = acuityAgg.find((a) => a._id === lvl);
      return {
        esiLevel: lvl,
        count: row?.count || 0,
        averageWaitMinutes: Math.round(row?.averageWaitMinutes || 0),
        label: esiMeta[lvl].label,
        color: esiMeta[lvl].color,
      };
    });

    const departmentThroughput = depts.map((d) => {
      const agg = deptAgg.find((a) => a._id === d.id);
      const count = agg?.totalPatients || 0;
      const avgWait = Math.round(agg?.avgWait ?? d.averageWaitMinutes ?? 0);
      return {
        departmentId: d.id,
        name: d.name,
        totalPatientsToday: count,
        currentWaitTimeAvg: d.averageWaitMinutes || 0,
        doorToDoctorAvg: avgWait,
        lengthOfStayAvg: Math.max(45, avgWait * 3 + 30),
        lwbsRate: d.surgeStatus === 'critical' ? 2.1 : d.surgeStatus === 'moderate' ? 1.2 : 0.4,
        bedTurnoverRate: Number((((d.occupiedBeds || 1) / Math.max(1, d.totalBeds || 1)) * 4.2).toFixed(1)),
        targetMetPercentage: avgWait <= (d.targetDoorToDoctorMinutes || 30) ? 94 : 82,
      };
    });

    const hourlySurgeData = hourlyAgg.map((h) => ({
      hour: `${String(h._id).padStart(2, '0')}:00`,
      arrivals: h.arrivals,
      discharges: h.discharges,
      averageWait: Math.round(h.averageWait || 0),
    }));

    const totalPatientsTreated = departmentThroughput.reduce((s, d) => s + d.totalPatientsToday, 0);
    const avgDoorToDoctor = departmentThroughput.length
      ? Math.round(
          departmentThroughput.reduce((s, d) => s + d.doorToDoctorAvg, 0) / departmentThroughput.length
        )
      : 0;

    return {
      departmentThroughput,
      hourlySurgeData,
      acuityDistribution,
      kpis: {
        averageDoorToDoctor: avgDoorToDoctor,
        averageLengthOfStay: Math.max(60, avgDoorToDoctor * 3 + 35),
        lwbsRate: 1.0,
        totalPatientsTreated,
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

  async getPublicDepartments() {
    const [depts, patients] = await Promise.all([Department.find().lean(), Patient.find().lean()]);
    return buildPublicDepartments(depts, patients);
  }

  async getPublicQueueStatus(token) {
    const cleanToken = String(token || '').trim().toUpperCase();
    const patient = await Patient.findOne({ displayToken: cleanToken }).lean();
    if (!patient) return null;
    const [allPatients, depts] = await Promise.all([
      Patient.find({ departmentId: patient.departmentId }).lean(),
      Department.find().lean(),
    ]);
    return buildPublicQueueItem(patient, allPatients, depts);
  }

  async getPublicSampleTokens() {
    const preferred = ['OPD-130', 'PT-5120', 'PT-3341', 'PT-8941'];
    const matches = await Patient.find({ displayToken: { $in: preferred } })
      .select('displayToken status')
      .lean();
    const map = new Map(matches.map((m) => [m.displayToken, m.status]));
    return preferred
      .filter((t) => map.has(t))
      .map((t) => ({ token: t, status: map.get(t) }));
  }

  async getPublicHourlyPrediction(deptParam = 'OPD') {
    const depts = await Department.find().lean();
    const dept = resolveDepartmentByCodeOrId(depts, deptParam);
    let historicalBuckets = [];

    if (dept) {
      const agg = await Patient.aggregate([
        { $match: { departmentId: dept.id } },
        {
          $group: {
            _id: { $hour: { date: '$arrivalTime', timezone: 'Asia/Kolkata' } },
            avgWait: { $avg: '$estimatedWaitMinutes' },
            visitCount: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]);
      historicalBuckets = agg.map((row) => ({
        hour: row._id,
        avgWait: Number(row.avgWait) || 0,
        visitCount: row.visitCount || 0,
      }));
    }

    return buildHourlyPredictionResponse({ dept, historicalBuckets });
  }
}

const mongoDbInstance = new MongoDatabase();

export const db = new Proxy(mongoDbInstance, {
  get(target, prop) {
    if (prop === 'connect') return target.connect.bind(target);
    if (target.useMemory && prop in target.memoryDb) {
      const val = target.memoryDb[prop];
      return typeof val === 'function' ? val.bind(target.memoryDb) : val;
    }
    const val = target[prop];
    return typeof val === 'function' ? val.bind(target) : val;
  },
});
