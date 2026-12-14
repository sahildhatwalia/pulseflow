/**
 * PulseFlow Real-Time Wait Time & Clinical Triage Prediction Engine
 * Implements Emergency Severity Index (ESI 1-5), provider velocity factors,
 * bed saturation multipliers, senior priority fairness, and manual overrides.
 */

export function calculatePriorityScore(patient, elapsedMinutes) {
  if (patient.isPriorityOverridden) {
    return patient.calculatedPriorityScore;
  }

  let baseScore;
  switch (Number(patient.esiLevel)) {
    case 1:
      baseScore = 99;
      break;
    case 2:
      baseScore = 85;
      break;
    case 3:
      baseScore = 65;
      break;
    case 4:
      baseScore = 45;
      break;
    case 5:
      baseScore = 25;
      break;
    default:
      baseScore = 30;
  }

  // Starvation prevention: +0.3 points every 10 min waited (capped at +15)
  const safeElapsed = Math.max(0, Number(elapsedMinutes) || 0);
  const waitBoost = Math.min(15, Math.floor(safeElapsed / 10) * 0.3);

  // Vital sign instability boost
  let vitalsRiskBoost = 0;
  if (patient.vitals) {
    const { oxygenSaturation, heartRate, bloodPressureSystolic, painScore } = patient.vitals;
    if (oxygenSaturation !== undefined && oxygenSaturation < 92) vitalsRiskBoost += 8;
    if (heartRate !== undefined && (heartRate > 120 || heartRate < 50)) vitalsRiskBoost += 5;
    if (bloodPressureSystolic !== undefined && (bloodPressureSystolic > 180 || bloodPressureSystolic < 90)) {
      vitalsRiskBoost += 6;
    }
    if (painScore !== undefined && painScore >= 8) vitalsRiskBoost += 3;
  }

  // Indian hospital Senior Citizen (60+) equity credit within same acuity tier
  const seniorBoost = patient.isSeniorCitizen || Number(patient.age) >= 60 ? 3 : 0;

  return Math.min(100, Math.round(baseScore + waitBoost + vitalsRiskBoost + seniorBoost));
}

export function predictWaitTimeForPatient(patient, queueAhead, department, activeProviders = []) {
  if (
    patient.status === 'in_treatment' ||
    patient.status === 'ready_for_discharge' ||
    patient.status === 'discharged'
  ) {
    return { estimatedWaitMinutes: 0, trend: 'stable' };
  }

  if (Number(patient.esiLevel) === 1) {
    return { estimatedWaitMinutes: 0, trend: 'stable' };
  }

  // Count on-duty physicians/clinical providers accurately
  const providerDocs = activeProviders.filter(
    (p) =>
      p.status === 'on_duty' &&
      (p.role?.includes('Provider') || p.role?.includes('Physician') || p.role?.includes('Doctor'))
  ).length;
  const onDutyDocs = Math.max(1, providerDocs || Number(department?.activePhysicians) || 1);

  const totalBeds = Math.max(1, Number(department?.totalBeds) || 10);
  const occupiedBeds = Math.max(0, Number(department?.occupiedBeds) || 0);
  const bedUtilization = Math.min(1.5, occupiedBeds / totalBeds);

  const serviceMinutesPerAcuity = {
    1: 45,
    2: 30,
    3: 20,
    4: 12,
    5: 8,
  };

  const higherPriorityAhead = (queueAhead || []).filter(
    (other) =>
      other.id !== patient.id &&
      ['checked_in', 'in_triage', 'triage_completed', 'waiting_for_bed'].includes(other.status) &&
      (other.calculatedPriorityScore || 0) >= (patient.calculatedPriorityScore || 0)
  );

  let workLoadMinutesAhead = 0;
  for (const item of higherPriorityAhead) {
    workLoadMinutesAhead += serviceMinutesPerAcuity[item.esiLevel] || 15;
  }

  const effectiveProcessingRate = onDutyDocs * 0.85;
  let estimatedWait = Math.round(workLoadMinutesAhead / effectiveProcessingRate);

  if (bedUtilization > 0.85) {
    estimatedWait = Math.round(estimatedWait * (1 + (bedUtilization - 0.85) * 1.5));
  }

  const minimumWaitByEsi = {
    1: 0,
    2: 5,
    3: 15,
    4: 25,
    5: 35,
  };

  const floorWait = minimumWaitByEsi[patient.esiLevel] ?? 15;
  estimatedWait = Math.max(floorWait, estimatedWait);

  if (patient.isPriorityOverridden && (patient.calculatedPriorityScore || 0) >= 95) {
    estimatedWait = Math.min(5, estimatedWait);
  }

  let trend = 'stable';
  if (patient.estimatedWaitMinutes !== undefined && patient.estimatedWaitMinutes > 0) {
    const diff = estimatedWait - patient.estimatedWaitMinutes;
    if (diff > 4) trend = 'rising';
    else if (diff < -4) trend = 'falling';
  }

  return { estimatedWaitMinutes: estimatedWait, trend };
}

export function recalculateDepartmentQueue(patients, department, providers = [], _roomBays = []) {
  const now = Date.now();
  const deptPatients = patients.filter(
    (p) => p.departmentId === department.id && p.status !== 'discharged'
  );

  const scoredPatients = deptPatients.map((patient) => {
    const arrivalMs = new Date(patient.arrivalTime).getTime();
    const elapsedMinutes = Number.isFinite(arrivalMs)
      ? Math.max(0, Math.floor((now - arrivalMs) / 60000))
      : 0;
    const newScore = calculatePriorityScore(patient, elapsedMinutes);
    return {
      ...patient,
      calculatedPriorityScore: newScore,
    };
  });

  const sorted = [...scoredPatients].sort((a, b) => {
    if (b.calculatedPriorityScore !== a.calculatedPriorityScore) {
      return b.calculatedPriorityScore - a.calculatedPriorityScore;
    }
    return new Date(a.arrivalTime || 0).getTime() - new Date(b.arrivalTime || 0).getTime();
  });

  const activeDeptProviders = providers.filter((p) => p.departmentId === department.id);

  const updatedPatients = [];
  for (let i = 0; i < sorted.length; i++) {
    const current = sorted[i];
    const ahead = sorted.slice(0, i);
    const { estimatedWaitMinutes, trend } = predictWaitTimeForPatient(
      current,
      ahead,
      department,
      activeDeptProviders
    );

    updatedPatients.push({
      ...current,
      estimatedWaitMinutes,
      waitTrend: trend,
    });
  }

  return updatedPatients;
}
