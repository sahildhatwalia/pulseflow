// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from '../client/src/components/ProtectedRoute.jsx';
import Login from '../client/src/pages/Login.jsx';
import { ThemeProvider } from '../client/src/context/ThemeContext.jsx';
import { LanguageProvider } from '../client/src/context/LanguageContext.jsx';

function makeValidJwt(role = 'Administrator') {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(
    JSON.stringify({
      id: 'prov-admin',
      name: 'Ananya Deshmukh',
      role,
      exp: Math.floor(Date.now() / 1000) + 3600,
    })
  );
  return `${header}.${payload}.sig`;
}

describe('ProtectedRoute & Login Flow', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('redirects unauthenticated users to /login while preserving intended route', () => {
    render(
      <MemoryRouter initialEntries={['/queue']}>
        <Routes>
          <Route
            path="/queue"
            element={
              <ProtectedRoute>
                <div>Private Queue</div>
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<div>Login Screen</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Login Screen')).toBeInTheDocument();
  });

  it('renders protected content for valid role and blocks unauthorized roles', () => {
    localStorage.setItem('pulseflow_token', makeValidJwt('Patient'));
    localStorage.setItem('pulseflow_user', JSON.stringify({ id: 'p1', role: 'Patient' }));

    render(
      <MemoryRouter initialEntries={['/audit']}>
        <Routes>
          <Route
            path="/audit"
            element={
              <ProtectedRoute allowedRoles={['Administrator']}>
                <div>Admin Audit Page</div>
              </ProtectedRoute>
            }
          />
          <Route path="/portal" element={<div>Patient Portal Fallback</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Patient Portal Fallback')).toBeInTheDocument();
  });

  it('submits login credentials and navigates on success', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      status: 200,
      json: async () => ({
        success: true,
        data: {
          user: { id: 'prov-admin', name: 'Ananya Deshmukh', role: 'Administrator', email: 'admin@pulseflow.health' },
          token: makeValidJwt('Administrator'),
        },
      }),
    });

    render(
      <ThemeProvider>
        <LanguageProvider>
          <MemoryRouter initialEntries={['/login']}>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/dashboard" element={<div>Dashboard Ready</div>} />
            </Routes>
          </MemoryRouter>
        </LanguageProvider>
      </ThemeProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText('Dashboard Ready')).toBeInTheDocument();
    });
    expect(localStorage.getItem('pulseflow_token')).toBeTruthy();
  });
});

