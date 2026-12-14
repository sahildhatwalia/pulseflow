import jwt from 'jsonwebtoken';
import { config } from './config/env.js';

export function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      name: user.name,
      role: user.role,
      email: user.email,
      facility: user.facility || 'indraprastha-delhi',
      departmentId: user.departmentId || 'dept-ed',
    },
    config.jwtSecret,
    { expiresIn: '8h' }
  );
}

export function verifyTokenString(token) {
  return jwt.verify(token, config.jwtSecret);
}

export function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'Unauthorized: Missing or invalid token', code: 'UNAUTHORIZED' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = verifyTokenString(token);
    req.user = decoded;
    next();
  } catch (_err) {
    return res.status(401).json({ success: false, error: 'Unauthorized: Session expired or invalid', code: 'TOKEN_EXPIRED' });
  }
}

export function roleMiddleware(allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return res.status(403).json({ success: false, error: 'Forbidden: No role assigned', code: 'FORBIDDEN' });
    }

    const userRole = req.user.role.toLowerCase();
    const hasRole = allowedRoles.some((role) => userRole.includes(role.toLowerCase()));

    if (!hasRole) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: Insufficient privileges for this action',
        code: 'FORBIDDEN',
      });
    }

    next();
  };
}
