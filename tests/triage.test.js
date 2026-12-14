import { describe, it, expect, beforeAll } from 'vitest';

beforeAll(() => {
  process.env.JWT_SECRET = 'test-jwt-secret-key-for-vitest';
  process.env.GROQ_API_KEY = 'test-groq-key-for-vitest';
});

describe('AI Triage Response Parsing & Rule Fallback', () => {
  it('validates compliant JSON triage response with confidence and red_flags', async () => {
    const { parseAndValidateTriageResponse } = await import('../server/src/ai.js');
    const parsed = parseAndValidateTriageResponse(
      JSON.stringify({
        esi: 2,
        rationale: 'Acute chest pressure with borderline hypoxia.',
        red_flags: ['Chest pain', 'SpO2 91%'],
        confidence: 0.91,
      })
    );
    expect(parsed.esi).toBe(2);
    expect(parsed.red_flags).toHaveLength(2);
    expect(parsed.confidence).toBe(0.91);
  });

  it('rejects out-of-range ESI levels from malformed LLM responses', async () => {
    const { parseAndValidateTriageResponse } = await import('../server/src/ai.js');
    expect(() =>
      parseAndValidateTriageResponse(JSON.stringify({ esi: 9, rationale: 'Invalid' }))
    ).toThrow();
  });

  it('computes accurate deterministic fallback levels for critical vs minor cases', async () => {
    const { ruleBasedTriageFallback } = await import('../server/src/ai.js');

    const critical = ruleBasedTriageFallback({
      age: 70,
      chiefComplaint: 'Severe chest pain and shortness of breath',
      vitals: { oxygenSaturation: 86, bloodPressureSystolic: 82, heartRate: 138, painScore: 9 },
    });
    expect(critical.esi).toBe(1);
    expect(critical.source).toBe('rule-fallback');
    expect(critical.red_flags.length).toBeGreaterThan(0);

    const minor = ruleBasedTriageFallback({
      age: 28,
      chiefComplaint: 'Mild prescription refill',
      vitals: { oxygenSaturation: 99, bloodPressureSystolic: 118, heartRate: 72, painScore: 1 },
    });
    expect(minor.esi).toBe(5);
  });
});

