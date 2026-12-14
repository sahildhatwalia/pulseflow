import './config/env.js';
import express from 'express';
import http from 'http';
import path from 'path';
import helmet from 'helmet';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { Server as SocketIOServer } from 'socket.io';
import { fileURLToPath } from 'url';
import { config } from './config/env.js';
import { db } from './db-mongo.js';
import { sanitizePatientForPublic, sanitizePatientForStaff } from './hipaa.js';
import { authMiddleware, roleMiddleware, generateToken, verifyTokenString } from './auth.js';
import { predictTriageLevel } from './ai.js';
import {
  loginSchema,
  registerSchema,
  checkinSchema,
  statusUpdateSchema,
  overridePrioritySchema,
  triagePredictSchema,
  departmentUpdateSchema,
  roomUpdateSchema,
  simulateSchema,
  validateBody,
} from './validation/schemas.js';
import { AppError, notFoundHandler, errorHandler } from './middleware/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const STAFF_ROLES = [
  'Administrator',
  'Clinical Supervisor',
  'Charge Nurse',
  'Clinical Provider',
  'Hospital Operations',
];
const CLINICAL_ROLES = ['Administrator', 'Clinical Supervisor', 'Charge Nurse', 'Clinical Provider'];
const OVERRIDE_ROLES = ['Administrator', 'Clinical Supervisor', 'Charge Nurse'];
const ADMIN_ROLES = ['Administrator', 'Clinical Supervisor'];

const app = express();
const server = http.createServer(app);

const corsOrigin = config.corsOrigin === '*' ? true : config.corsOrigin;

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: corsOrigin, credentials: true }));
app.use(express.json({ limit: '1mb' }));

// Rate Limiters
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many API requests, please slow down.', code: 'RATE_LIMITED' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many authentication attempts. Try again later.', code: 'AUTH_RATE_LIMITED' },
});

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 45,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'AI triage request limit reached. Use manual ESI assessment.', code: 'AI_RATE_LIMITED' },
});

const publicLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 180,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many public queue lookups. Please try again shortly.', code: 'PUBLIC_RATE_LIMITED' },
});

app.use('/api', apiLimiter);

// Socket.io with JWT Authentication & Facility Rooms
const io = new SocketIOServer(server, {
  cors: {
    origin: corsOrigin,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    credentials: true,
  },
  pingTimeout: 30000,
  pingInterval: 10000,
});

io.use((socket, next) => {
  try {
    const rawToken =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.replace(/^Bearer\s+/i, '');
    if (!rawToken) {
      return next(new Error('Unauthorized: Missing socket JWT token'));
    }
    const user = verifyTokenString(rawToken);
    socket.user = user;
    next();
  } catch (_err) {
    next(new Error('Unauthorized: Invalid or expired socket JWT token'));
  }
});

io.on('connection', async (socket) => {
  try {
    const facilityRoom = `facility:${socket.user?.facility || 'indraprastha-delhi'}`;
    socket.join(facilityRoom);

    const [departments, rawPatients, rooms] = await Promise.all([
      db.getDepartments(),
      db.getAllPatients(),
      db.getRooms(),
    ]);

    const isPatient = (socket.user?.role || '').toLowerCase() === 'patient';
    const safePatients = rawPatients.map((p) =>
      isPatient ? sanitizePatientForPublic(p) : sanitizePatientForStaff(p)
    );

    socket.emit('queue:sync', {
      departments,
      patients: safePatients,
      rooms,
      timestamp: new Date().toISOString(),
    });

    const onJoinRoom = (roomName) => {
      if (typeof roomName === 'string' && roomName.length <= 64) {
        socket.join(roomName);
      }
    };
    socket.on('join:room', onJoinRoom);

    socket.on('disconnect', () => {
      socket.off('join:room', onJoinRoom);
    });
  } catch (err) {
    console.error('Socket connection error:', err.message);
  }
});

// Read-only Public Lobby Namespace (Zero PHI: department aggregate waits only)
const publicIo = io.of('/public');
publicIo.on('connection', async (socket) => {
  try {
    const publicDepts = await db.getPublicDepartments();
    socket.emit('departments:updated', {
      departments: publicDepts,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Public socket sync error:', err.message);
  }
});

export async function broadcastQueueUpdate(eventPayload = {}) {
  try {
    const facilityId = eventPayload.facilityId || 'indraprastha-delhi';
    const facilityRoom = `facility:${facilityId}`;

    const [departments, rawPatients, rooms, publicDepts] = await Promise.all([
      db.getDepartments(),
      db.getAllPatients(),
      db.getRooms(),
      db.getPublicDepartments(),
    ]);

    const staffPatients = rawPatients.map(sanitizePatientForStaff);
    const timestamp = new Date().toISOString();

    const payload = {
      departments,
      patients: staffPatients,
      rooms,
      timestamp,
      event: eventPayload,
    };

    io.to(facilityRoom).emit('queue:sync', payload);
    io.to(facilityRoom).emit('queue:updated', payload);
    publicIo.emit('departments:updated', { departments: publicDepts, timestamp });

    if (eventPayload.eventType === 'patient:created') {
      io.to(facilityRoom).emit('patient:created', eventPayload);
    }
    if (eventPayload.eventType === 'patient:called') {
      io.to(facilityRoom).emit('patient:called', eventPayload);
    }
    if (eventPayload.eventType === 'room:assigned') {
      io.to(facilityRoom).emit('room:assigned', eventPayload);
    }
    if (eventPayload.eventType === 'override:applied' || eventPayload.eventType === 'priority:overridden') {
      io.to(facilityRoom).emit('override:applied', eventPayload);
      io.to(facilityRoom).emit('priority:overridden', eventPayload);
    }
  } catch (err) {
    console.error('Broadcast error:', err.message);
  }
}

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// ─── PUBLIC ENDPOINTS (Zero PHI) ─────────────────────────────────────────────

const handlePublicTokenLookup = asyncHandler(async (req, res) => {
  const rawToken = String(req.params.token || '').trim().toUpperCase();
  if (!/^[A-Z]{2,5}-?\d{2,6}$/.test(rawToken)) {
    throw new AppError(
      'Invalid token format. Please enter a token like PT-5120 or OPD-130.',
      400,
      'INVALID_TOKEN_FORMAT'
    );
  }
  const publicQueue = await db.getPublicQueueStatus(rawToken);
  if (!publicQueue) {
    throw new AppError(
      'No active record found for this token number. Please verify with Reception Counter 1.',
      404,
      'TOKEN_NOT_FOUND'
    );
  }

  res.json({
    success: true,
    data: publicQueue,
  });
});

app.get('/api/public/queue/:token', publicLimiter, handlePublicTokenLookup);
app.get('/api/public/track/:token', publicLimiter, handlePublicTokenLookup);

const handlePublicDepartments = asyncHandler(async (_req, res) => {
  const safeData = await db.getPublicDepartments();
  res.json({ success: true, data: safeData });
});

app.get('/api/public/departments', publicLimiter, handlePublicDepartments);
app.get('/api/public/wait-times', publicLimiter, handlePublicDepartments);

app.get(
  '/api/public/predict',
  publicLimiter,
  asyncHandler(async (req, res) => {
    const dept = String(req.query.dept || 'OPD');
    const prediction = await db.getPublicHourlyPrediction(dept);
    res.json({ success: true, data: prediction });
  })
);

app.get(
  '/api/public/samples',
  publicLimiter,
  asyncHandler(async (_req, res) => {
    const samples = await db.getPublicSampleTokens();
    res.json({ success: true, data: samples });
  })
);

// ─── AUTH ENDPOINTS ──────────────────────────────────────────────────────────

app.post(
  '/api/auth/login',
  authLimiter,
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.validatedBody;
    const user = await db.authenticateUser(email, password);
    if (!user) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    await db.addAuditLog({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'USER_LOGIN',
      details: `Authenticated session started for ${user.email}.`,
      ipAddress: req.ip || '127.0.0.1',
    });

    const token = generateToken(user);
    res.json({ success: true, data: { user, token } });
  })
);

app.post(
  '/api/auth/register',
  authLimiter,
  validateBody(registerSchema),
  asyncHandler(async (req, res) => {
    const newUser = await db.registerProvider(req.validatedBody);
    const token = generateToken(newUser);
    res.status(201).json({ success: true, data: { user: newUser, token } });
  })
);

app.get(
  '/api/auth/me',
  authMiddleware,
  asyncHandler(async (req, res) => {
    res.json({ success: true, data: { user: req.user } });
  })
);

app.post(
  '/api/auth/refresh',
  authMiddleware,
  asyncHandler(async (req, res) => {
    const token = generateToken(req.user);
    res.json({ success: true, data: { user: req.user, token } });
  })
);

// ─── CLINICAL & ADMIN ENDPOINTS (RBAC Protected) ─────────────────────────────

app.get(
  '/api/departments',
  authMiddleware,
  asyncHandler(async (_req, res) => {
    const data = await db.getDepartments();
    res.json({ success: true, data });
  })
);

app.patch(
  '/api/departments/:id',
  authMiddleware,
  roleMiddleware(ADMIN_ROLES),
  validateBody(departmentUpdateSchema),
  asyncHandler(async (req, res) => {
    const updated = await db.updateDepartment(req.params.id, req.validatedBody.updates, req.user);
    if (!updated) throw new AppError('Department not found', 404, 'DEPT_NOT_FOUND');

    broadcastQueueUpdate({
      eventType: 'department:updated',
      message: `Department ${updated.name} settings updated`,
    });

    res.json({ success: true, data: updated });
  })
);

app.get(
  '/api/queue',
  authMiddleware,
  asyncHandler(async (req, res) => {
    const isPatient = (req.user?.role || '').toLowerCase() === 'patient';
    const isPublicReq = req.query.role === 'public' || isPatient;
    let patients = await db.getAllPatients();

    if (req.query.departmentId && req.query.departmentId !== 'all') {
      patients = patients.filter((p) => p.departmentId === req.query.departmentId);
    }

    const dto = patients.map((p) => {
      if (isPublicReq) {
        const safe = sanitizePatientForPublic(p);
        // Allow logged-in patient to recognize their own record by email match
        if (isPatient && p.phi?.email?.toLowerCase() === req.user.email?.toLowerCase()) {
          return { ...safe, isOwnVisit: true, chiefComplaint: p.chiefComplaint, phi: { email: p.phi.email } };
        }
        return safe;
      }
      return sanitizePatientForStaff(p);
    });

    res.json({ success: true, data: dto, isDeIdentified: isPublicReq });
  })
);

app.post(
  '/api/patients/:id/reveal-phi',
  authMiddleware,
  roleMiddleware(STAFF_ROLES),
  asyncHandler(async (req, res) => {
    const phi = await db.revealPatientPhi(req.params.id, req.user, req.ip || '127.0.0.1');
    if (!phi) throw new AppError('Patient not found', 404, 'PATIENT_NOT_FOUND');
    res.json({ success: true, data: phi });
  })
);

app.get(
  '/api/patient/:token',
  authMiddleware,
  asyncHandler(async (req, res) => {
    const patient = await db.getPatientByToken(req.params.token);
    if (!patient) throw new AppError('Patient token not found', 404, 'TOKEN_NOT_FOUND');

    const isPatient = (req.user?.role || '').toLowerCase() === 'patient';
    const safe = isPatient ? sanitizePatientForPublic(patient) : sanitizePatientForStaff(patient);
    res.json({ success: true, data: safe });
  })
);

const handleTriagePredict = asyncHandler(async (req, res) => {
  const { chiefComplaint, vitals, age, sex } = req.validatedBody;
  const prediction = await predictTriageLevel(chiefComplaint, vitals, { age, sex });
  res.json({ success: true, data: prediction });
});

app.post(
  '/api/triage/predict',
  authMiddleware,
  roleMiddleware(CLINICAL_ROLES),
  aiLimiter,
  validateBody(triagePredictSchema),
  handleTriagePredict
);

app.post(
  '/api/ai/predict-triage',
  authMiddleware,
  roleMiddleware(CLINICAL_ROLES),
  aiLimiter,
  validateBody(triagePredictSchema),
  handleTriagePredict
);

app.post(
  '/api/queue/checkin',
  authMiddleware,
  validateBody(checkinSchema),
  asyncHandler(async (req, res) => {
    const patient = await db.checkInPatient({
      ...req.validatedBody,
      recordedBy: req.user,
    });

    const staffDto = sanitizePatientForStaff(patient);

    broadcastQueueUpdate({
      eventType: 'patient:created',
      patientToken: patient.displayToken,
      patient: staffDto,
      message: `New check-in: ${patient.displayToken} in ${patient.departmentId}`,
    });

    res.status(201).json({ success: true, data: staffDto });
  })
);

app.patch(
  '/api/queue/:id/status',
  authMiddleware,
  roleMiddleware(STAFF_ROLES),
  validateBody(statusUpdateSchema),
  asyncHandler(async (req, res) => {
    const { status, assignedRoomId, assignedProviderId, vitals, esiLevel } = req.validatedBody;
    const updated = await db.updatePatientStatus(req.params.id, status, {
      assignedRoomId,
      assignedProviderId,
      vitals,
      esiLevel,
      user: req.user,
    });

    if (!updated) throw new AppError('Patient not found', 404, 'PATIENT_NOT_FOUND');

    const isCalling = status === 'in_treatment' || Boolean(assignedRoomId);

    broadcastQueueUpdate({
      eventType: assignedRoomId ? 'room:assigned' : isCalling ? 'patient:called' : 'queue:updated',
      patientToken: updated.displayToken,
      roomName: updated.assignedRoomName,
      message: isCalling
        ? `Token ${updated.displayToken} called to ${updated.assignedRoomName || 'Exam Bay'}`
        : `Token ${updated.displayToken} status updated to ${status}`,
    });

    if (assignedRoomId) {
      io.emit('patient:called', {
        eventType: 'patient:called',
        patientToken: updated.displayToken,
        roomName: updated.assignedRoomName,
        message: `Token ${updated.displayToken} called to ${updated.assignedRoomName}`,
      });
    }

    res.json({ success: true, data: sanitizePatientForStaff(updated) });
  })
);

app.post(
  '/api/queue/:id/override-priority',
  authMiddleware,
  roleMiddleware(OVERRIDE_ROLES),
  validateBody(overridePrioritySchema),
  asyncHandler(async (req, res) => {
    const { overrideScore, overrideEsi, reason, justificationCategory } = req.validatedBody;
    const updated = await db.overridePriority(req.params.id, {
      overrideScore,
      overrideEsi,
      reason,
      justificationCategory,
      user: req.user,
    });

    if (!updated) throw new AppError('Patient not found', 404, 'PATIENT_NOT_FOUND');

    broadcastQueueUpdate({
      eventType: 'override:applied',
      patientToken: updated.displayToken,
      message: `Priority override applied to ${updated.displayToken}: ${justificationCategory}`,
    });

    res.json({ success: true, data: sanitizePatientForStaff(updated) });
  })
);

app.get(
  '/api/providers',
  authMiddleware,
  asyncHandler(async (_req, res) => {
    const data = await db.getProviders();
    res.json({ success: true, data });
  })
);

app.get(
  '/api/rooms',
  authMiddleware,
  asyncHandler(async (_req, res) => {
    const data = await db.getRooms();
    res.json({ success: true, data });
  })
);

app.patch(
  '/api/rooms/:id',
  authMiddleware,
  roleMiddleware(STAFF_ROLES),
  validateBody(roomUpdateSchema),
  asyncHandler(async (req, res) => {
    const updated = await db.updateRoom(req.params.id, req.validatedBody);
    if (!updated) throw new AppError('Room bay not found', 404, 'ROOM_NOT_FOUND');

    broadcastQueueUpdate({
      eventType: 'room:assigned',
      room: updated,
      message: `${updated.name} status changed to ${updated.status}`,
    });

    res.json({ success: true, data: updated });
  })
);

app.get(
  '/api/analytics',
  authMiddleware,
  roleMiddleware(STAFF_ROLES),
  asyncHandler(async (req, res) => {
    const { range, startDate, endDate } = req.query;
    const data = await db.getAnalytics({ range, startDate, endDate });
    res.json({ success: true, data });
  })
);

app.get(
  '/api/audit-logs',
  authMiddleware,
  roleMiddleware(ADMIN_ROLES),
  asyncHandler(async (_req, res) => {
    const data = await db.getAuditLogs();
    res.json({ success: true, data });
  })
);

app.post(
  '/api/simulate-arrival',
  authMiddleware,
  roleMiddleware(CLINICAL_ROLES),
  validateBody(simulateSchema),
  asyncHandler(async (req, res) => {
    const { type, departmentId } = req.validatedBody;
    const isAmbulance = type === 'ambulance';

    const created = await db.checkInPatient({
      legalFullName: isAmbulance ? '108 EMS Trauma Inbound' : 'Walk-In Emergent Case',
      dateOfBirth: '1982-05-15',
      age: isAmbulance ? 52 : 63,
      sex: isAmbulance ? 'M' : 'F',
      isSeniorCitizen: !isAmbulance,
      departmentId,
      chiefComplaint: isAmbulance
        ? '108 EMS Inbound: Suspected acute anterior wall STEMI with diaphoresis'
        : 'Sudden onset severe headache (10/10), photophobia, BP 168/102',
      esiLevel: isAmbulance ? 1 : 2,
      vitals: isAmbulance
        ? { heartRate: 118, bloodPressureSystolic: 172, bloodPressureDiastolic: 104, oxygenSaturation: 93, respiratoryRate: 24, temperature: 98.8, painScore: 9 }
        : { heartRate: 98, bloodPressureSystolic: 168, bloodPressureDiastolic: 102, oxygenSaturation: 97, respiratoryRate: 18, temperature: 99.2, painScore: 10 },
      recordedBy: req.user,
    });

    const staffDto = sanitizePatientForStaff(created);

    broadcastQueueUpdate({
      eventType: 'patient:created',
      patientToken: created.displayToken,
      patient: staffDto,
      message: `${isAmbulance ? '108 EMS Arrival' : 'Urgent Walk-In'}: ${created.displayToken} (ESI ${created.esiLevel})`,
    });

    res.status(201).json({ success: true, data: staffDto });
  })
);

app.post(
  '/api/reset-data',
  authMiddleware,
  roleMiddleware(['Administrator']),
  asyncHandler(async (_req, res) => {
    await db.seedInitialData();
    broadcastQueueUpdate({
      eventType: 'system:reset',
      message: 'System queue and departments reset to initial seed state',
    });
    res.json({ success: true, message: 'Database reset to initial seed' });
  })
);

// Catch unmatched /api/* routes before SPA fallback
app.use('/api/*', notFoundHandler);

// Vite Middleware & Static Serving
async function startServer() {
  await db.connect();

  if (config.nodeEnv !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: process.env.DISABLE_HMR === 'true' ? false : { server },
        hmr: process.env.DISABLE_HMR === 'true' ? false : true,
      },
      appType: 'spa',
      root: path.resolve(__dirname, '../../client'),
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, '../../client/dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, '../../client/dist', 'index.html'));
    });
  }

  // Centralized Error Handler
  app.use(errorHandler);

  const startWithRetry = (port) => {
    server
      .listen(port, '0.0.0.0')
      .once('error', (err) => {
        if (err.code === 'EADDRINUSE') {
          console.log(`Port ${port} is in use, trying port ${port + 1}...`);
          startWithRetry(port + 1);
        } else {
          console.error('Server error:', err);
        }
      })
      .once('listening', () => {
        const actualPort = server.address().port;
        console.log(`\nPulseFlow Emergency Server running at http://localhost:${actualPort}\n`);
      });
  };

  startWithRetry(config.port);
}

startServer();
