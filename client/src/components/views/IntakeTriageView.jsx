import React, { useState, useMemo } from 'react';
import { Bot, AlertTriangle, CheckCircle2, UserPlus, Sparkles, ShieldAlert } from 'lucide-react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  Input,
  Select,
  Alert,
  EsiBadge,
  useToast,
} from '../ui/index.js';
import { predictTriage } from '../../services/api.js';

const VITALS_RULES = {
  heartRate: { label: 'Heart Rate (bpm)', min: 30, max: 220, normalMin: 60, normalMax: 100 },
  bloodPressureSystolic: { label: 'BP Systolic (mmHg)', min: 60, max: 260, normalMin: 90, normalMax: 140 },
  bloodPressureDiastolic: { label: 'BP Diastolic (mmHg)', min: 30, max: 150, normalMin: 60, normalMax: 90 },
  oxygenSaturation: { label: 'SpO₂ (%)', min: 50, max: 100, normalMin: 94, normalMax: 100 },
  respiratoryRate: { label: 'Resp. Rate (/min)', min: 6, max: 50, normalMin: 12, normalMax: 20 },
  temperature: { label: 'Temp (°F)', min: 92, max: 108, normalMin: 97, normalMax: 100.4 },
  painScore: { label: 'Pain Score (0-10)', min: 0, max: 10, normalMin: 0, normalMax: 6 },
};

export function IntakeTriageView({ departments = [], onIntakeSubmit, onCompleteNavigate }) {
  const { toast } = useToast();

  const [form, setForm] = useState({
    legalFullName: '',
    age: '42',
    sex: 'F',
    dateOfBirth: '',
    phoneNumber: '+91 ',
    abhaId: '',
    departmentId: departments[0]?.id || 'dept-ed',
    chiefComplaint: '',
    esiLevel: 3,
    vitals: {
      heartRate: 84,
      bloodPressureSystolic: 124,
      bloodPressureDiastolic: 80,
      oxygenSaturation: 98,
      respiratoryRate: 16,
      temperature: 98.6,
      painScore: 4,
    },
  });

  const [errors, setErrors] = useState({});
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const vitalStatus = useMemo(() => {
    const out = {};
    for (const [key, rule] of Object.entries(VITALS_RULES)) {
      const val = Number(form.vitals[key]);
      if (Number.isNaN(val) || val < rule.min || val > rule.max) {
        out[key] = { state: 'invalid', msg: `Plausible range: ${rule.min}–${rule.max}` };
      } else if (val < rule.normalMin || val > rule.normalMax) {
        out[key] = { state: 'abnormal', msg: `Abnormal (norm ${rule.normalMin}–${rule.normalMax})` };
      } else {
        out[key] = { state: 'normal' };
      }
    }
    return out;
  }, [form.vitals]);

  const isSenior = Number(form.age) >= 60;

  const updateVital = (key, val) => {
    setForm((prev) => ({
      ...prev,
      vitals: { ...prev.vitals, [key]: val === '' ? '' : Number(val) },
    }));
  };

  const validateAll = () => {
    const errs = {};
    if (!form.legalFullName.trim() || form.legalFullName.trim().length < 2) {
      errs.legalFullName = 'Patient legal full name is required.';
    }
    const ageNum = Number(form.age);
    if (Number.isNaN(ageNum) || ageNum < 0 || ageNum > 120) {
      errs.age = 'Age must be between 0 and 120.';
    }
    if (!form.chiefComplaint.trim() || form.chiefComplaint.trim().length < 5) {
      errs.chiefComplaint = 'Enter a clinical chief complaint (min 5 characters).';
    }
    for (const [key, st] of Object.entries(vitalStatus)) {
      if (st.state === 'invalid') {
        errs[`vital_${key}`] = st.msg;
      }
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleAiSuggest = async () => {
    if (!form.chiefComplaint.trim()) {
      setErrors((prev) => ({ ...prev, chiefComplaint: 'Enter chief complaint before requesting AI ESI.' }));
      return;
    }
    setAiLoading(true);
    try {
      // PHI-free payload: only age, sex, vitals, and chief complaint
      const res = await predictTriage({
        age: Number(form.age) || 40,
        sex: form.sex,
        chiefComplaint: form.chiefComplaint.trim(),
        vitals: Object.fromEntries(
          Object.entries(form.vitals).map(([k, v]) => [k, Number(v)])
        ),
      });
      setAiSuggestion(res);
    } catch (err) {
      toast({
        type: 'error',
        title: 'AI Suggestion Failed',
        description: err.message || 'Use manual clinical ESI assessment.',
      });
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateAll()) return;

    setSubmitting(true);
    try {
      const created = await onIntakeSubmit({
        legalFullName: form.legalFullName.trim(),
        dateOfBirth: form.dateOfBirth || '1985-01-01',
        age: Number(form.age),
        sex: form.sex,
        phoneNumber: form.phoneNumber,
        abhaId: form.abhaId.trim() || undefined,
        isSeniorCitizen: isSenior,
        departmentId: form.departmentId,
        chiefComplaint: form.chiefComplaint.trim(),
        esiLevel: Number(form.esiLevel),
        vitals: Object.fromEntries(
          Object.entries(form.vitals).map(([k, v]) => [k, Number(v)])
        ),
      });
      toast({
        type: 'success',
        title: `Token Issued: ${created?.displayToken || 'Registered'}`,
        description: `Patient placed into ${departments.find((d) => d.id === form.departmentId)?.name || 'queue'}.`,
      });
      setForm((prev) => ({ ...prev, legalFullName: '', chiefComplaint: '', abhaId: '' }));
      setAiSuggestion(null);
      onCompleteNavigate?.();
    } catch (err) {
      toast({ type: 'error', title: 'Intake failed', description: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
          Patient Intake &amp; AI Triage Assessment
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Keyboard-friendly registration with Indian ABHA / Senior Citizen (60+) support, vitals range checks, and AI decision support.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6" noValidate>
        {/* Left 2 cols: Patient Demographics & Vitals */}
        <div className="lg:col-span-2 space-y-5">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>1. Patient Registration &amp; Presenting Complaint</CardTitle>
                <CardDescription>PHI is encrypted and masked on public screens automatically</CardDescription>
              </div>
              {isSenior && (
                <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200 text-xs font-bold">
                  Senior Priority (60+)
                </span>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <Input
                  label="Full Legal Name *"
                  containerClassName="sm:col-span-2"
                  value={form.legalFullName}
                  onChange={(e) => setForm({ ...form, legalFullName: e.target.value })}
                  error={errors.legalFullName}
                  placeholder="e.g. Arvind Patel"
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    label="Age *"
                    type="number"
                    min="0"
                    max="120"
                    tabular
                    value={form.age}
                    onChange={(e) => setForm({ ...form, age: e.target.value })}
                    error={errors.age}
                  />
                  <Select
                    label="Sex"
                    value={form.sex}
                    onChange={(e) => setForm({ ...form, sex: e.target.value })}
                    options={[
                      { value: 'F', label: 'Female' },
                      { value: 'M', label: 'Male' },
                      { value: 'O', label: 'Other' },
                    ]}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <Input
                  label="Mobile (+91)"
                  value={form.phoneNumber}
                  onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                  placeholder="+91 98111 22334"
                  tabular
                />
                <Input
                  label="ABHA Health ID (Optional)"
                  value={form.abhaId}
                  onChange={(e) => setForm({ ...form, abhaId: e.target.value })}
                  placeholder="14-1234-5678-9012"
                  tabular
                />
                <Select
                  label="Target Clinical Unit"
                  value={form.departmentId}
                  onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                  options={departments.map((d) => ({ value: d.id, label: `${d.code} — ${d.name}` }))}
                />
              </div>

              <div>
                <label htmlFor="intake-complaint" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Chief Complaint &amp; Onset *
                </label>
                <textarea
                  id="intake-complaint"
                  rows={3}
                  value={form.chiefComplaint}
                  onChange={(e) => {
                    setForm({ ...form, chiefComplaint: e.target.value });
                    setErrors((prev) => ({ ...prev, chiefComplaint: undefined }));
                  }}
                  placeholder="Describe symptoms, duration, radiation, and relevant medical history..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                />
                {errors.chiefComplaint && (
                  <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.chiefComplaint}</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>2. Vital Signs &amp; Acuity Screening</CardTitle>
                <CardDescription>Values outside normal physiological ranges are highlighted in amber/red</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              {Object.entries(VITALS_RULES).map(([key, rule]) => {
                const status = vitalStatus[key];
                const isAbnormal = status?.state === 'abnormal';
                const isInvalid = status?.state === 'invalid';
                return (
                  <div key={key} className="flex flex-col gap-1">
                    <label htmlFor={`vital-${key}`} className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      {rule.label}
                    </label>
                    <input
                      id={`vital-${key}`}
                      type="number"
                      step={key === 'temperature' ? '0.1' : '1'}
                      value={form.vitals[key]}
                      onChange={(e) => updateVital(key, e.target.value)}
                      className={`w-full rounded-lg border px-2.5 py-2 text-sm font-mono tabular-nums outline-none transition-all ${
                        isInvalid
                          ? 'border-red-500 bg-red-50/70 dark:bg-red-950/30 text-red-900 dark:text-red-200'
                          : isAbnormal
                          ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200'
                          : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white'
                      }`}
                    />
                    {(isInvalid || isAbnormal) && (
                      <span
                        className={`text-[10px] font-semibold ${
                          isInvalid ? 'text-red-600 dark:text-red-400' : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {status.msg}
                      </span>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>

        {/* Right Col: AI Decision Support + Final ESI Confirmation */}
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <div>
                <CardTitle className="flex items-center gap-1.5">
                  <Bot className="w-4 h-4 text-teal-600 dark:text-teal-400" /> AI Triage Assistant
                </CardTitle>
                <CardDescription>Zero-PHI clinical decision support</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                onClick={handleAiSuggest}
                isLoading={aiLoading}
              >
                <Sparkles className="w-4 h-4" /> AI Suggest ESI Level
              </Button>

              {aiSuggestion && (
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                      Decision Support Only
                    </span>
                    {aiSuggestion.confidence != null && (
                      <span className="text-[11px] font-mono text-slate-500">
                        {Math.round(Number(aiSuggestion.confidence) * 100)}% conf
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between">
                    <EsiBadge level={aiSuggestion.esi || aiSuggestion.esiLevel || 3} />
                    {aiSuggestion.source && (
                      <span className="text-[10px] font-mono text-slate-400 uppercase">{aiSuggestion.source}</span>
                    )}
                  </div>

                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {aiSuggestion.rationale}
                  </p>

                  {Array.isArray(aiSuggestion.red_flags) && aiSuggestion.red_flags.length > 0 && (
                    <div className="space-y-1 pt-1 border-t border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] font-bold uppercase text-red-600 dark:text-red-400 flex items-center gap-1">
                        <ShieldAlert className="w-3 h-3" /> Red Flags
                      </span>
                      <ul className="text-[11px] text-red-700 dark:text-red-300 list-disc pl-4 space-y-0.5">
                        {aiSuggestion.red_flags.map((flag, i) => (
                          <li key={i}>{flag}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="flex gap-2 pt-1">
                    <Button
                      type="button"
                      size="xs"
                      className="flex-1"
                      onClick={() => {
                        const suggested = aiSuggestion.esi || aiSuggestion.esiLevel;
                        if (suggested) {
                          setForm((prev) => ({ ...prev, esiLevel: Number(suggested) }));
                          toast({ type: 'success', title: `Accepted ESI ${suggested}` });
                        }
                      }}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Accept ESI
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() => setAiSuggestion(null)}
                    >
                      Dismiss
                    </Button>
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                <Select
                  label="Confirmed Nurse/MD ESI Level *"
                  value={String(form.esiLevel)}
                  onChange={(e) => setForm({ ...form, esiLevel: Number(e.target.value) })}
                  options={[
                    { value: '1', label: 'ESI 1 — Resuscitation (Red)' },
                    { value: '2', label: 'ESI 2 — Emergent (Orange)' },
                    { value: '3', label: 'ESI 3 — Urgent (Amber)' },
                    { value: '4', label: 'ESI 4 — Less Urgent (Green)' },
                    { value: '5', label: 'ESI 5 — Non-Urgent (Blue)' },
                  ]}
                />

                <Alert type="info">
                  Only age, sex, vitals, and chief complaint are shared with the AI model — never names, phone numbers, or ABHA IDs.
                </Alert>

                <Button type="submit" size="lg" className="w-full" isLoading={submitting}>
                  <UserPlus className="w-4 h-4" /> Register &amp; Issue Token
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </form>
    </div>
  );
}

