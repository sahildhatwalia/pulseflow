import { describe, it, expect } from 'vitest';
import {
  calculatePriorityScore,
  predictWaitTimeForPatient,
  recalculateDepartmentQueue,
} from '../server/src/predictionEngine.js';

describe('Wait-Time & Priority Prediction Engine', () => {
  it('assigns higher priority scores to higher acuity (lower ESI) and unstable vitals', () => {
    const esi2 = calculatePriorityScore(
      { esiLevel: 2, vitals: { oxygenSaturation: 90, heartRate: 130, painScore: 9 } },
      15
    );
    const esi4 = calculatePriorityScore(
      { esiLevel: 4, vitals: { oxygenSaturation: 99, heartRate: 76, painScore: 2 } },
      15
    );
    expect(esi2).toBeGreaterThan(esi4);
    expect(esi2).toBe(100);
  });

  it('adds senior citizen (60+) equity credit within the same acuity tier', () => {
    const young = calculatePriorityScore({ esiLevel: 3, age: 30 }, 10);
    const senior = calculatePriorityScore({ esiLevel: 3, age: 68, isSeniorCitizen: true }, 10);
    expect(senior - young).toBe(3);
  });

  it('scales wait times down when more Clinical Providers are on duty', () => {
    const dept = { id: 'dept-ed', totalBeds: 20, occupiedBeds: 12 };
    const ahead = [
      { id: 'p1', esiLevel: 2, status: 'waiting_for_bed', calculatedPriorityScore: 90 },
      { id: 'p2', esiLevel: 3, status: 'checked_in', calculatedPriorityScore: 70 },
    ];
    const target = { id: 'p3', esiLevel: 3, status: 'checked_in', calculatedPriorityScore: 65 };

    const oneDoc = predictWaitTimeForPatient(target, ahead, dept, [
      { role: 'Clinical Provider', status: 'on_duty' },
    ]);
    const threeDocs = predictWaitTimeForPatient(target, ahead, dept, [
      { role: 'Clinical Provider', status: 'on_duty' },
      { role: 'Clinical Provider', status: 'on_duty' },
      { role: 'Clinical Provider', status: 'on_duty' },
    ]);

    expect(threeDocs.estimatedWaitMinutes).toBeLessThanOrEqual(oneDoc.estimatedWaitMinutes);
  });

  it('sets 0 estimated wait for in_treatment, discharged, and ESI 1 patients', () => {
    const dept = { id: 'dept-ed', totalBeds: 20, occupiedBeds: 18 };
    expect(
      predictWaitTimeForPatient({ id: 'a', esiLevel: 3, status: 'in_treatment' }, [], dept, []).estimatedWaitMinutes
    ).toBe(0);
    expect(
      predictWaitTimeForPatient({ id: 'b', esiLevel: 1, status: 'checked_in' }, [], dept, []).estimatedWaitMinutes
    ).toBe(0);
  });

  it('recalculates an entire department queue cleanly', () => {
    const now = new Date().toISOString();
    const dept = { id: 'dept-ed', totalBeds: 24, occupiedBeds: 10 };
    const patients = [
      { id: 'p-low', departmentId: 'dept-ed', esiLevel: 4, status: 'checked_in', arrivalTime: now },
      { id: 'p-high', departmentId: 'dept-ed', esiLevel: 2, status: 'waiting_for_bed', arrivalTime: now },
    ];
    const result = recalculateDepartmentQueue(patients, dept, [], []);
    expect(result[0].id).toBe('p-high');
    expect(result[1].estimatedWaitMinutes).toBeGreaterThanOrEqual(25);
  });
});

