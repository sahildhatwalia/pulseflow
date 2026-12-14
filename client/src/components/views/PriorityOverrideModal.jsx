import React, { useState } from 'react';
import { Zap } from 'lucide-react';
import { Modal, Button, Select, Alert, EsiBadge } from '../ui/index.js';

const JUSTIFICATION_CATEGORIES = [
  'Acute Clinical Deterioration',
  'Direct EMS / Trauma Inbound',
  'Senior Citizen / Vulnerable Patient',
  'Pediatric High Risk',
  'Code Sepsis / STEMI / Stroke',
  'Attending Physician Discretion',
  'De-escalation / Normalization',
];

const MIN_REASON_LENGTH = 15;

export function PriorityOverrideModal({ open, patient, onClose, onSubmit }) {
  const [overrideScore, setOverrideScore] = useState(96);
  const [overrideEsi, setOverrideEsi] = useState(() => Math.max(1, Number(patient?.esiLevel || 3) - 1));
  const [justificationCategory, setJustificationCategory] = useState(JUSTIFICATION_CATEGORIES[0]);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const trimmedLen = reason.trim().length;
  const isReasonValid = trimmedLen >= MIN_REASON_LENGTH;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!patient) return;
    if (!isReasonValid) {
      setError(`Clinical rationale must be at least ${MIN_REASON_LENGTH} characters for HIPAA audit compliance.`);
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await onSubmit(patient.id, {
        overrideScore: Number(overrideScore),
        overrideEsi: Number(overrideEsi),
        justificationCategory,
        reason: reason.trim(),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to apply priority override.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open && Boolean(patient)}
      onClose={onClose}
      title={patient ? `Priority Override — ${patient.displayToken}` : 'Priority Override'}
      description="All manual priority adjustments require documented clinical justification and are permanently recorded in the audit log."
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="priority-override-form"
            variant="danger"
            isLoading={submitting}
            disabled={!isReasonValid}
          >
            <Zap className="w-3.5 h-3.5" /> Apply Override
          </Button>
        </>
      }
    >
      {patient && (
        <form id="priority-override-form" onSubmit={handleSubmit} className="space-y-4">
          {error && <Alert type="error">{error}</Alert>}

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                {patient.displayToken}
              </span>
              <EsiBadge level={patient.esiLevel} />
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">{patient.chiefComplaint}</p>
            <div className="text-[11px] font-mono text-slate-500">
              Current Score: <strong>{patient.calculatedPriorityScore ?? 50}</strong>/100
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Select
              label="Target ESI Acuity Tier"
              value={String(overrideEsi)}
              onChange={(e) => setOverrideEsi(Number(e.target.value))}
              options={[
                { value: '1', label: 'ESI 1 — Resuscitation (Immediate)' },
                { value: '2', label: 'ESI 2 — Emergent (<15m)' },
                { value: '3', label: 'ESI 3 — Urgent (<30m)' },
                { value: '4', label: 'ESI 4 — Less Urgent' },
              ]}
            />

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Priority Score
                </label>
                <span className="text-xs font-mono font-bold text-teal-700 dark:text-teal-300">
                  {overrideScore}/100
                </span>
              </div>
              <input
                type="range"
                min="40"
                max="100"
                value={overrideScore}
                onChange={(e) => setOverrideScore(Number(e.target.value))}
                className="w-full accent-teal-600 mt-2 cursor-pointer"
                aria-label="Override priority score"
              />
            </div>
          </div>

          <Select
            label="Justification Category *"
            value={justificationCategory}
            onChange={(e) => setJustificationCategory(e.target.value)}
            options={JUSTIFICATION_CATEGORIES.map((c) => ({ value: c, label: c }))}
          />

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="override-reason" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Clinical Rationale * (min {MIN_REASON_LENGTH} characters)
              </label>
              <span
                className={`text-[11px] font-mono ${
                  isReasonValid ? 'text-green-600 dark:text-green-400' : 'text-slate-400'
                }`}
              >
                {trimmedLen}/{MIN_REASON_LENGTH}+
              </span>
            </div>
            <textarea
              id="override-reason"
              rows={3}
              required
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError('');
              }}
              placeholder="Document objective clinical findings (e.g., acute desaturation to 88% on room air, chest pain progression)..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
            />
          </div>
        </form>
      )}
    </Modal>
  );
}
