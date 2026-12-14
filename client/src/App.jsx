import React, { useState, useEffect, useCallback, Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { ProtectedRoute, getStoredUser } from './components/ProtectedRoute.jsx';
import { AppShell } from './components/AppShell.jsx';
import { PatientCallBanner } from './components/PatientCallBanner.jsx';
import { useToast } from './components/ui/index.js';
import { getSocket } from './services/socket.js';
import {
  fetchDepartments,
  fetchQueue,
  fetchProviders,
  fetchRooms,
  fetchAnalytics,
  checkInPatient,
  updatePatientStatus,
  overridePatientPriority,
  updateRoomStatus,
  revealPatientPhi,
  simulateArrival,
  resetDatabase,
} from './services/api.js';

// Lazy-loaded pages & views for code splitting
const PublicHome = lazy(() => import('./pages/PublicHome.jsx'));
const DepartmentWaits = lazy(() => import('./pages/DepartmentWaits.jsx'));
const PlanVisit = lazy(() => import('./pages/PlanVisit.jsx'));
const Login = lazy(() => import('./pages/Login.jsx'));
const Onboarding = lazy(() => import('./pages/Onboarding.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

const DashboardView = lazy(() =>
  import('./components/views/DashboardView.jsx').then((m) => ({ default: m.DashboardView }))
);
const LiveQueueView = lazy(() =>
  import('./components/views/LiveQueueView.jsx').then((m) => ({ default: m.LiveQueueView }))
);
const IntakeTriageView = lazy(() =>
  import('./components/views/IntakeTriageView.jsx').then((m) => ({ default: m.IntakeTriageView }))
);
const ExamBaysView = lazy(() =>
  import('./components/views/ExamBaysView.jsx').then((m) => ({ default: m.ExamBaysView }))
);
const WaitingDisplayView = lazy(() =>
  import('./components/views/WaitingDisplayView.jsx').then((m) => ({ default: m.WaitingDisplayView }))
);
const AnalyticsView = lazy(() =>
  import('./components/AnalyticsView.jsx').then((m) => ({ default: m.AnalyticsView }))
);
const HipaaComplianceView = lazy(() =>
  import('./components/HipaaComplianceView.jsx').then((m) => ({ default: m.HipaaComplianceView }))
);
const PatientPortal = lazy(() =>
  import('./components/PatientPortal.jsx').then((m) => ({ default: m.PatientPortal }))
);

function PageLoader() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-2 text-muted">
      <Loader2 className="w-6 h-6 animate-spin text-primary" />
      <span className="text-[14px] font-bold">Loading view...</span>
    </div>
  );
}

function ClinicalWorkspace({ view }) {
  const { toast } = useToast();
  const navigate = useNavigate();
  const currentUser = getStoredUser();

  const [departments, setDepartments] = useState([]);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState('all');
  const [patients, setPatients] = useState([]);
  const [providers, setProviders] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [socketConnected, setSocketConnected] = useState(() => getSocket().connected);
  const [simulating, setSimulating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifications, setNotifications] = useState([]);

  const loadWorkspaceData = useCallback(async () => {
    try {
      const [depts, qRes, provs, rms, analyticsData] = await Promise.all([
        fetchDepartments(),
        fetchQueue(),
        fetchProviders(),
        fetchRooms(),
        fetchAnalytics().catch(() => null),
      ]);
      setDepartments(Array.isArray(depts) ? depts : []);
      setPatients(Array.isArray(qRes) ? qRes : qRes?.data ?? []);
      setProviders(Array.isArray(provs) ? provs : []);
      setRooms(Array.isArray(rms) ? rms : []);
      if (analyticsData) setAnalytics(analyticsData);
    } catch (err) {
      toast({
        type: 'error',
        title: 'Sync failed',
        description: err.message || 'Could not load clinical queue data.',
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadWorkspaceData();
    });

    const socket = getSocket();

    const pushNotification = (message) => {
      if (!message) return;
      setNotifications((prev) => [
        { id: `${Date.now()}-${Math.random()}`, message, time: new Date().toLocaleTimeString('en-IN') },
        ...prev.slice(0, 14),
      ]);
    };

    const onConnect = () => {
      setSocketConnected(true);
      loadWorkspaceData();
    };
    const onDisconnect = () => setSocketConnected(false);

    const onQueueSync = (payload) => {
      if (payload?.departments) setDepartments(payload.departments);
      if (payload?.patients) setPatients(payload.patients);
      if (payload?.rooms) setRooms(payload.rooms);
      if (payload?.event?.message) pushNotification(payload.event.message);
    };

    const onRoomAssigned = (payload) => {
      if (payload?.room) {
        setRooms((prev) => prev.map((r) => (r.id === payload.room.id ? payload.room : r)));
      }
      if (payload?.message) pushNotification(payload.message);
    };

    const onOverrideApplied = (payload) => {
      if (payload?.message) {
        pushNotification(payload.message);
        toast({ type: 'warning', title: 'Priority Override', description: payload.message });
      }
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('queue:sync', onQueueSync);
    socket.on('queue:updated', onQueueSync);
    socket.on('room:assigned', onRoomAssigned);
    socket.on('override:applied', onOverrideApplied);
    socket.on('priority:overridden', onOverrideApplied);

    return () => {
      active = false;
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('queue:sync', onQueueSync);
      socket.off('queue:updated', onQueueSync);
      socket.off('room:assigned', onRoomAssigned);
      socket.off('override:applied', onOverrideApplied);
      socket.off('priority:overridden', onOverrideApplied);
    };
  }, [loadWorkspaceData, toast]);

  const handleCheckIn = async (data) => {
    const res = await checkInPatient(data);
    await loadWorkspaceData();
    return res;
  };

  const handleStatusUpdate = async (patientId, payload) => {
    const res = await updatePatientStatus(patientId, payload);
    await loadWorkspaceData();
    return res;
  };

  const handlePriorityOverride = async (patientId, payload) => {
    const res = await overridePatientPriority(patientId, payload);
    await loadWorkspaceData();
    return res;
  };

  const handleRoomStatusUpdate = async (roomId, updates) => {
    try {
      const res = await updateRoomStatus(roomId, updates);
      await loadWorkspaceData();
      return res;
    } catch (_) {
      setRooms((prev) => prev.map((r) => (r.id === roomId ? { ...r, ...updates } : r)));
      return null;
    }
  };

  const handleRevealPhi = async (patientId) => {
    try {
      return await revealPatientPhi(patientId);
    } catch (_) {
      const local = patients.find((p) => p.id === patientId);
      return local?.phi || null;
    }
  };

  const handleSimulate = async (type) => {
    setSimulating(true);
    try {
      const targetDept = selectedDepartmentId === 'all' ? 'dept-ed' : selectedDepartmentId;
      await simulateArrival(type, targetDept);
      await loadWorkspaceData();
      toast({
        type: type === 'ambulance' ? 'warning' : 'info',
        title: type === 'ambulance' ? '108 EMS Trauma Arrival Simulated' : 'Urgent Walk-In Simulated',
      });
    } catch (err) {
      toast({ type: 'error', title: 'Simulation failed', description: err.message });
    } finally {
      setSimulating(false);
    }
  };

  const handleReset = async () => {
    try {
      await resetDatabase();
      await loadWorkspaceData();
      toast({ type: 'success', title: 'Hospital queue reset to seed state' });
    } catch (err) {
      toast({ type: 'error', title: 'Reset failed', description: err.message });
    }
  };

  if (view === 'portal') {
    return (
      <PatientPortal
        patients={patients}
        departments={departments}
        onCheckInSubmit={handleCheckIn}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <PatientCallBanner />
      <AppShell
        user={currentUser}
        departments={departments}
        selectedDepartmentId={selectedDepartmentId}
        onSelectDepartment={setSelectedDepartmentId}
        socketConnected={socketConnected}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        notifications={notifications}
        onClearNotifications={() => setNotifications([])}
        onSimulate={handleSimulate}
        onReset={handleReset}
        simulating={simulating}
      >
        <Suspense fallback={<PageLoader />}>
          {view === 'dashboard' && (
            <DashboardView
              patients={patients}
              departments={departments}
              rooms={rooms}
              analytics={analytics}
              loading={loading}
              selectedDepartmentId={selectedDepartmentId}
            />
          )}
          {view === 'queue' && (
            <LiveQueueView
              patients={patients}
              departments={departments}
              providers={providers}
              rooms={rooms}
              selectedDepartmentId={selectedDepartmentId}
              globalSearch={searchQuery}
              user={currentUser}
              loading={loading}
              onStatusUpdate={handleStatusUpdate}
              onPriorityOverride={handlePriorityOverride}
              onRevealPhi={handleRevealPhi}
            />
          )}
          {view === 'intake' && (
            <IntakeTriageView
              departments={departments}
              onIntakeSubmit={handleCheckIn}
              onCompleteNavigate={() => navigate('/queue')}
            />
          )}
          {view === 'bays' && (
            <ExamBaysView
              rooms={rooms}
              patients={patients}
              departments={departments}
              providers={providers}
              selectedDepartmentId={selectedDepartmentId}
              onStatusUpdate={handleStatusUpdate}
              onRoomStatusUpdate={handleRoomStatusUpdate}
            />
          )}
          {view === 'analytics' && <AnalyticsView />}
          {view === 'display' && (
            <WaitingDisplayView
              patients={patients}
              departments={departments}
              selectedDepartmentId={selectedDepartmentId}
            />
          )}
          {view === 'audit' && <HipaaComplianceView patients={patients} />}
        </Suspense>
      </AppShell>
    </div>
  );
}

function DefaultRedirect() {
  const user = getStoredUser();
  const isPatient = (user?.role || '').toLowerCase() === 'patient';
  return <Navigate to={isPatient ? '/portal' : '/dashboard'} replace />;
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Entry page (Login split view) + Public patient & visitor routes (Zero PHI) */}
        <Route path="/" element={<Login />} />
        <Route path="/check-token" element={<PublicHome />} />
        <Route path="/departments" element={<DepartmentWaits />} />
        <Route path="/plan-visit" element={<PlanVisit />} />
        <Route path="/patient" element={<PublicHome />} />

        {/* Auth & onboarding */}
        <Route path="/login" element={<Login />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/onboarding/verify" element={<Onboarding />} />
        <Route path="/onboarding/facility" element={<Onboarding />} />

        {/* Protected staff & logged-in patient portal routes */}
        <Route
          path="/workspace"
          element={
            <ProtectedRoute>
              <DefaultRedirect />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <ClinicalWorkspace view="dashboard" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/queue"
          element={
            <ProtectedRoute>
              <ClinicalWorkspace view="queue" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/intake"
          element={
            <ProtectedRoute>
              <ClinicalWorkspace view="intake" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/bays"
          element={
            <ProtectedRoute>
              <ClinicalWorkspace view="bays" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/analytics"
          element={
            <ProtectedRoute>
              <ClinicalWorkspace view="analytics" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/display"
          element={
            <ProtectedRoute>
              <ClinicalWorkspace view="display" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/audit"
          element={
            <ProtectedRoute allowedRoles={['Administrator', 'Clinical Supervisor']}>
              <ClinicalWorkspace view="audit" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/portal"
          element={
            <ProtectedRoute>
              <ClinicalWorkspace view="portal" />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
