import { describe, it, expect, beforeAll, vi } from 'vitest';

beforeAll(() => {
  process.env.JWT_SECRET = 'test-jwt-secret-key-for-vitest';
  process.env.GROQ_API_KEY = 'test-groq-key-for-vitest';
});

function createMockRes() {
  const res = { statusCode: 200, body: null };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (data) => {
    res.body = data;
    return res;
  };
  return res;
}

describe('JWT Auth & RBAC Middleware', () => {
  it('returns 401 when Authorization header is missing', async () => {
    const { authMiddleware } = await import('../server/src/auth.js');
    const req = { headers: {} };
    const res = createMockRes();
    const next = vi.fn();

    authMiddleware(req, res, next);
    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('attaches decoded user for a valid JWT token', async () => {
    const { authMiddleware, generateToken } = await import('../server/src/auth.js');
    const token = generateToken({
      id: 'prov-admin',
      name: 'Ananya Deshmukh',
      role: 'Administrator',
      email: 'admin@pulseflow.health',
    });

    const req = { headers: { authorization: `Bearer ${token}` } };
    const res = createMockRes();
    const next = vi.fn();

    authMiddleware(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(req.user.role).toBe('Administrator');
  });

  it('enforces roleMiddleware with 403 for unauthorized roles and passes allowed roles', async () => {
    const { roleMiddleware } = await import('../server/src/auth.js');
    const guard = roleMiddleware(['Administrator', 'Clinical Supervisor']);

    const deniedRes = createMockRes();
    const deniedNext = vi.fn();
    guard({ user: { role: 'Patient' } }, deniedRes, deniedNext);
    expect(deniedRes.statusCode).toBe(403);
    expect(deniedNext).not.toHaveBeenCalled();

    const allowedRes = createMockRes();
    const allowedNext = vi.fn();
    guard({ user: { role: 'Administrator' } }, allowedRes, allowedNext);
    expect(allowedNext).toHaveBeenCalledTimes(1);
  });
});

