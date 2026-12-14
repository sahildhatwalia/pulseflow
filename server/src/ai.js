import Groq from 'groq-sdk';
import { z } from 'zod';
import { config } from './config/env.js';

const groq = new Groq({
  apiKey: config.groqApiKey,
});

export const aiTriageOutputSchema = z.object({
  esi: z.coerce.number().int().min(1).max(5),
  rationale: z.string().trim().min(5).max(600),
  red_flags: z.array(z.string().trim()).max(8).default([]),
  confidence: z.coerce.number().min(0).max(1).default(0.75),
});

export function parseAndValidateTriageResponse(rawText) {
  const parsed = JSON.parse(rawText);
  const normalized = {
    esi: parsed.esi ?? parsed.esiLevel,
    rationale: parsed.rationale,
    red_flags: Array.isArray(parsed.red_flags) ? parsed.red_flags : [],
    confidence: parsed.confidence ?? 0.75,
  };
  return aiTriageOutputSchema.parse(normalized);
}

/**
 * Deterministic clinical rule-based fallback when Groq is unavailable or times out.
 */
export function ruleBasedTriageFallback({ age = 40, chiefComplaint = '', vitals = {} }) {
  const text = String(chiefComplaint).toLowerCase();
  const hr = Number(vitals.heartRate ?? 80);
  const sbp = Number(vitals.bloodPressureSystolic ?? 120);
  const spo2 = Number(vitals.oxygenSaturation ?? 98);
  const rr = Number(vitals.respiratoryRate ?? 16);
  const temp = Number(vitals.temperature ?? 98.6);
  const pain = Number(vitals.painScore ?? 3);

  const redFlags = [];
  if (spo2 < 90) redFlags.push(`Critical hypoxia (SpO2 ${spo2}%)`);
  else if (spo2 < 94) redFlags.push(`Low oxygen saturation (SpO2 ${spo2}%)`);
  if (sbp < 90) redFlags.push(`Hypotension (SBP ${sbp} mmHg)`);
  if (sbp > 180) redFlags.push(`Hypertensive urgency/crisis (SBP ${sbp} mmHg)`);
  if (hr > 130 || hr < 45) redFlags.push(`Severe tachycardia/bradycardia (HR ${hr} bpm)`);
  if (rr > 26 || rr < 10) redFlags.push(`Abnormal respiratory rate (${rr}/min)`);

  let esi = 4;
  let rationale = 'Rule-based fallback: Vital signs are within acceptable bounds for standard evaluation.';

  if (
    spo2 < 88 ||
    sbp < 85 ||
    text.includes('cardiac arrest') ||
    text.includes('unresponsive') ||
    text.includes('unconscious') ||
    text.includes('hemorrhagic shock')
  ) {
    esi = 1;
    rationale = 'Rule-based fallback: Life-threatening hemodynamic or airway compromise indicators detected.';
  } else if (
    redFlags.length > 0 ||
    text.includes('chest pain') ||
    text.includes('chest pressure') ||
    text.includes('stroke') ||
    text.includes('dyspnea') ||
    text.includes('shortness of breath') ||
    pain >= 8
  ) {
    esi = 2;
    rationale = 'Rule-based fallback: High-risk symptom cluster or unstable vitals requiring rapid (<15m) physician assessment.';
  } else if (temp >= 101.5 || pain >= 5 || Number(age) >= 65 || text.includes('abdominal') || text.includes('fracture')) {
    esi = 3;
    rationale = 'Rule-based fallback: Stable vitals with moderate symptom burden likely requiring multiple diagnostic resources.';
  } else if (text.includes('refill') || text.includes('mild') || pain <= 2) {
    esi = 5;
    rationale = 'Rule-based fallback: Minor complaint with normal vitals requiring minimal/no acute resources.';
  }

  return {
    esi,
    esiLevel: esi,
    rationale,
    red_flags: redFlags,
    confidence: 0.65,
    source: 'rule-fallback',
    decisionSupportOnly: true,
  };
}

async function callGroqWithTimeout(payload, timeoutMs = 8000) {
  // Never pass patient names, phone numbers, MRNs, DOBs, or ABHA IDs to the LLM.
  const prompt = `
You are an emergency department triage decision-support assistant.
Estimate the Emergency Severity Index (ESI 1 to 5) using ONLY age, sex, chief complaint, and vital signs.

Return ONLY valid JSON matching this exact structure:
{
  "esi": 2,
  "rationale": "Concise clinical explanation (1-2 sentences)",
  "red_flags": ["Specific warning signs if present"],
  "confidence": 0.85
}

Patient Demographics (de-identified): Age ${payload.age ?? 'unknown'}, Sex ${payload.sex ?? 'unknown'}
Chief Complaint: ${payload.chiefComplaint}
Vital Signs: ${JSON.stringify(payload.vitals || {})}
`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await groq.chat.completions.create(
      {
        model: 'llama-3.3-70b-versatile',
        messages: [
          {
            role: 'system',
            content: 'You are an emergency triage clinical decision support tool. Output strict JSON only.',
          },
          { role: 'user', content: prompt },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.1,
      },
      { signal: controller.signal }
    );

    const text = response?.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error('Empty response from Groq');
    const validated = parseAndValidateTriageResponse(text);
    return {
      ...validated,
      esiLevel: validated.esi,
      source: 'groq',
      decisionSupportOnly: true,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function predictTriageLevel(chiefComplaint, vitals = {}, demographics = {}) {
  const safeInput = {
    age: demographics.age ?? 40,
    sex: demographics.sex ?? 'O',
    chiefComplaint,
    vitals,
  };

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      return await callGroqWithTimeout(safeInput, 8000);
    } catch (err) {
      if (attempt === 2) {
        console.warn(`[Groq Triage] Falling back to deterministic rules after attempt ${attempt}: ${err.message}`);
        return ruleBasedTriageFallback(safeInput);
      }
    }
  }

  return ruleBasedTriageFallback(safeInput);
}
