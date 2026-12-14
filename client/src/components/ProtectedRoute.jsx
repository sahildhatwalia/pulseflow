import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

function isTokenExpired(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (!payload.exp) return false;
    return payload.exp * 1000 <= Date.now();
  } catch (_) {
    return true;
  }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem('pulseflow_user');
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

export const ProtectedRoute = ({ children, allowedRoles }) => {
  const location = useLocation();
  const token = localStorage.getItem('pulseflow_token');
  const user = getStoredUser();

  if (!token || !user || isTokenExpired(token)) {
    localStorage.removeItem('pulseflow_token');
    localStorage.removeItem('pulseflow_user');
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const roleLower = (user.role || '').toLowerCase();
    const hasAccess = allowedRoles.some((r) => roleLower.includes(r.toLowerCase()));
    if (!hasAccess) {
      return (
        <Navigate
          to={roleLower === 'patient' ? '/portal' : '/dashboard'}
          replace
        />
      );
    }
  }

  if (!children) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-teal-600 mb-3" />
        <p className="text-xs text-slate-500 font-medium">Loading clinical session...</p>
      </div>
    );
  }

  return children;
};
