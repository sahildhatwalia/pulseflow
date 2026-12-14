import crypto from 'crypto';

export function generatePatientDisplayToken() {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `PT-${num}`;
}

export function generateAuditHash(entry) {
  const content = `${entry.timestamp}|${entry.userId}|${entry.action}|${entry.patientToken || ''}|${entry.details}|${entry.clinicalJustification || ''}`;
  return crypto.createHash('sha256').update(content).digest('hex').substring(0, 16);
}

/**
 * Strip PHI for public display boards, kiosks, and unauthenticated monitors.
 */
export function sanitizePatientForPublic(patient) {
  return {
    id: patient.id,
    displayToken: patient.displayToken,
    departmentId: patient.departmentId,
    esiLevel: patient.esiLevel,
    status: patient.status,
    arrivalTime: patient.arrivalTime,
    estimatedWaitMinutes: patient.estimatedWaitMinutes,
    calculatedPriorityScore: patient.calculatedPriorityScore,
    waitTrend: patient.waitTrend,
    assignedRoomName: patient.assignedRoomName || null,
    isPriorityOverridden: Boolean(patient.isPriorityOverridden),
    isSeniorCitizen: Boolean(patient.isSeniorCitizen || Number(patient.age) >= 60),
  };
}

/**
 * Mask legal full name for staff queue views (e.g. "Arvind Patel" -> "A***** P****")
 */
export function maskName(fullName) {
  if (!fullName) return 'Unknown Patient';
  const parts = String(fullName).trim().split(/\s+/);
  return parts.map((p) => p[0] + '*'.repeat(Math.max(2, p.length - 1))).join(' ');
}

/**
 * Staff DTO: masks raw PHI by default; staff must trigger logged Reveal PHI endpoint.
 */
export function sanitizePatientForStaff(patient) {
  return {
    id: patient.id,
    displayToken: patient.displayToken,
    departmentId: patient.departmentId,
    facilityId: patient.facilityId || 'indraprastha-delhi',
    esiLevel: patient.esiLevel,
    originalEsiLevel: patient.originalEsiLevel,
    chiefComplaint: patient.chiefComplaint,
    age: patient.age,
    sex: patient.sex,
    isSeniorCitizen: Boolean(patient.isSeniorCitizen || Number(patient.age) >= 60),
    status: patient.status,
    arrivalTime: patient.arrivalTime,
    triageTime: patient.triageTime,
    treatmentStartTime: patient.treatmentStartTime,
    dischargedTime: patient.dischargedTime,
    assignedProviderId: patient.assignedProviderId,
    assignedProviderName: patient.assignedProviderName,
    assignedRoomId: patient.assignedRoomId,
    assignedRoomName: patient.assignedRoomName,
    calculatedPriorityScore: patient.calculatedPriorityScore,
    estimatedWaitMinutes: patient.estimatedWaitMinutes,
    waitTrend: patient.waitTrend,
    isPriorityOverridden: Boolean(patient.isPriorityOverridden),
    overrideReason: patient.overrideReason,
    overriddenBy: patient.overriddenBy,
    overriddenAt: patient.overriddenAt,
    vitals: patient.vitals,
    maskedName: maskName(patient.phi?.legalFullName),
  };
}
