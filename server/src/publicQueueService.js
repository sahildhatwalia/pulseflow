const DEPT_LOCATIONS = {
  'dept-ed': 'Ground Floor · Block A, Gate 1',
  'dept-uc': 'Ground Floor · OPD Wing B',
  'dept-ped': '1st Floor · Pediatric Wing',
  'dept-trauma': 'Ground Floor · Trauma Gate',
};

const WAITING_STATUSES = new Set([
  'checked_in',
  'in_triage',
  'triage_completed',
  'waiting_for_bed',
]);

// Typical Indian hospital OPD diurnal multiplier (8 am – 8 pm) used when hourly history is sparse
const DIURNAL_FACTORS = {
  8: 0.72,
  9: 0.95,
  10: 1.35,
  11: 1.48,
  12: 1.22,
  13: 0.62,
  14: 0.68,
  15: 0.85,
  16: 1.05,
  17: 1.28,
  18: 1.18,
  19: 0.82,
  20: 0.66,
};

export function formatHourShort(hour24) {
  const h = Number(hour24);
  const period = h >= 12 ? 'pm' : 'am';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}${period}`;
}

export function formatHourLabel(hour24) {
  const h = Number(hour24);
  const period = h >= 12 ? 'pm' : 'am';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:00 ${period}`;
}

export function getCrowdLevel(waitMinutes = 0, surgeStatus = '') {
  const surge = String(surgeStatus || '').toLowerCase();
  if (surge === 'critical' || surge === 'high' || waitMinutes >= 35) return 'high';
  if (surge === 'moderate' || surge === 'elevated' || waitMinutes >= 18) return 'mid';
  return 'low';
}

export function sortWaitingQueue(patients = []) {
  return [...patients].sort((a, b) => {
    const scoreDiff = (b.calculatedPriorityScore || 0) - (a.calculatedPriorityScore || 0);
    if (scoreDiff !== 0) return scoreDiff;
    return new Date(a.arrivalTime || 0).getTime() - new Date(b.arrivalTime || 0).getTime();
  });
}

export function resolveDepartmentByCodeOrId(departments = [], query = 'OPD') {
  const normalized = String(query || 'OPD').trim().toUpperCase();
  if (!normalized || normalized === 'OPD') {
    return (
      departments.find((d) => d.code === 'UC' || d.id === 'dept-uc') ||
      departments[0] ||
      null
    );
  }
  return (
    departments.find(
      (d) =>
        String(d.code || '').toUpperCase() === normalized ||
        String(d.id || '').toUpperCase() === normalized
    ) ||
    departments[0] ||
    null
  );
}

export function buildPublicDepartments(departments = [], patients = []) {
  return departments.map((d) => {
    const deptPatients = patients.filter((p) => p.departmentId === d.id);
    const waiting = sortWaitingQueue(deptPatients.filter((p) => WAITING_STATUSES.has(p.status)));
    const inTreatment = deptPatients
      .filter((p) => p.status === 'in_treatment')
      .sort(
        (a, b) =>
          new Date(b.treatmentStartTime || b.arrivalTime || 0).getTime() -
          new Date(a.treatmentStartTime || a.arrivalTime || 0).getTime()
      );

    const avgConsultMins = Math.max(8, Math.round(14 / Math.max(1, d.activePhysicians || 1)));
    const queueComputedWait =
      waiting.length > 0 ? Math.round((waiting.length * avgConsultMins + (d.averageWaitMinutes || 0)) / 2) : 0;
    const waitMinutes =
      waiting.length > 0 ? Math.max(d.averageWaitMinutes || 0, queueComputedWait) : d.averageWaitMinutes || 0;

    return {
      id: d.id,
      name: d.name,
      code: d.code,
      roomLocation: DEPT_LOCATIONS[d.id] || d.description,
      description: d.description,
      averageWaitMinutes: waitMinutes,
      predictedWaitMinutes: waitMinutes,
      waitingCount: waiting.length,
      queueCount: waiting.length,
      nowServing: inTreatment[0]?.displayToken || waiting[0]?.displayToken || 'Open',
      crowdLevel: getCrowdLevel(waitMinutes, d.surgeStatus),
      surgeStatus: d.surgeStatus,
      totalBeds: d.totalBeds,
      occupiedBeds: d.occupiedBeds,
      activePhysicians: d.activePhysicians,
      activeNurses: d.activeNurses,
      isDiverting: Boolean(d.isDiverting),
    };
  });
}

export function buildPublicQueueItem(patient, allPatients = [], departments = []) {
  if (!patient) return null;

  const dept = departments.find((d) => d.id === patient.departmentId);
  const deptPatients = allPatients.filter((p) => p.departmentId === patient.departmentId);
  const orderedWaiting = sortWaitingQueue(deptPatients.filter((p) => WAITING_STATUSES.has(p.status)));

  const inTreatment = deptPatients
    .filter((p) => p.status === 'in_treatment')
    .sort(
      (a, b) =>
        new Date(b.treatmentStartTime || b.arrivalTime || 0).getTime() -
        new Date(a.treatmentStartTime || a.arrivalTime || 0).getTime()
    );

  const nowServing = inTreatment[0]?.displayToken || orderedWaiting[0]?.displayToken || '—';

  let patientsAhead = 0;
  if (WAITING_STATUSES.has(patient.status)) {
    const idx = orderedWaiting.findIndex(
      (p) => p.id === patient.id || p.displayToken === patient.displayToken
    );
    patientsAhead = idx >= 0 ? idx : 0;
  }

  const alreadyCalled =
    patient.status === 'in_treatment' ||
    patient.status === 'waiting_for_bed' ||
    patient.status === 'ready_for_discharge';

  const waitMinutes = alreadyCalled || patient.status === 'discharged' ? 0 : Math.max(0, Number(patient.estimatedWaitMinutes) || 0);

  return {
    id: patient.id,
    displayToken: patient.displayToken,
    departmentId: patient.departmentId,
    departmentName: dept?.name || 'Hospital Outpatient & Emergency',
    departmentCode: dept?.code || 'OPD',
    roomLocation: DEPT_LOCATIONS[patient.departmentId] || dept?.description || 'Main Ground Floor',
    room: patient.assignedRoomName || DEPT_LOCATIONS[patient.departmentId] || 'Reception Desk 1',
    assignedRoomName: patient.assignedRoomName || null,
    nowServing,
    patientsAhead,
    totalWaitingInDepartment: orderedWaiting.length,
    estimatedWaitMinutes: waitMinutes,
    crowdLevel: getCrowdLevel(waitMinutes, dept?.surgeStatus),
    status: patient.status,
    alreadyCalled,
    esiLevel: patient.esiLevel,
    arrivalTime: patient.arrivalTime,
    isPriorityOverridden: Boolean(patient.isPriorityOverridden),
    isSeniorCitizen: Boolean(patient.isSeniorCitizen || Number(patient.age) >= 60),
  };
}

export function buildHourlyPredictionResponse({ dept, historicalBuckets = [] }) {
  const baseWait = Math.max(12, Math.min(45, Number(dept?.averageWaitMinutes) || 18));
  const bucketMap = new Map(historicalBuckets.map((b) => [Number(b.hour), b]));

  const hours = [];
  for (let hour = 8; hour <= 20; hour += 1) {
    const fallbackWait = Math.max(6, Math.round(baseWait * (DIURNAL_FACTORS[hour] || 0.9)));
    const hist = bucketMap.get(hour);
    let expectedWaitMinutes = fallbackWait;
    let source = 'baseline';

    if (hist && hist.visitCount >= 3) {
      expectedWaitMinutes = Math.max(5, Math.round(hist.avgWait));
      source = 'historical';
    } else if (hist && hist.visitCount > 0) {
      const weight = hist.visitCount / 3;
      expectedWaitMinutes = Math.max(5, Math.round(hist.avgWait * weight + fallbackWait * (1 - weight)));
      source = 'blended';
    }

    hours.push({
      hour,
      label: formatHourLabel(hour),
      shortLabel: formatHourShort(hour),
      expectedWaitMinutes,
      crowdLevel: getCrowdLevel(expectedWaitMinutes),
      sampleSize: hist?.visitCount || 0,
      source,
    });
  }

  let quietest = hours[0];
  for (const h of hours) {
    if (h.expectedWaitMinutes < quietest.expectedWaitMinutes) {
      quietest = h;
    }
  }

  const tipHourText = quietest ? `${quietest.hour % 12 === 0 ? 12 : quietest.hour % 12} ${quietest.hour >= 12 ? 'pm' : 'am'}` : '1 pm';

  return {
    department: dept
      ? {
          id: dept.id,
          name: dept.name,
          code: dept.code,
          roomLocation: DEPT_LOCATIONS[dept.id] || dept.description,
        }
      : { id: 'dept-uc', name: 'Urgent Care & Fast-Track OPD', code: 'UC', roomLocation: DEPT_LOCATIONS['dept-uc'] },
    hours,
    quietestHour: quietest,
    tip: `Coming at ${tipHourText} could cut your wait to about ${quietest.expectedWaitMinutes} minutes.`,
  };
}

