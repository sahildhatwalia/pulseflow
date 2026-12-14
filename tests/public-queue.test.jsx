// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter } from 'react-router-dom';
import PublicHome from '../client/src/pages/PublicHome.jsx';
import { ThemeProvider } from '../client/src/context/ThemeContext.jsx';
import { LanguageProvider } from '../client/src/context/LanguageContext.jsx';
import {
  buildPublicQueueItem,
  buildPublicDepartments,
  buildHourlyPredictionResponse,
} from '../server/src/publicQueueService.js';

describe('Public Patient Portal & Zero-PHI Services', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('validates invalid token format inline and renders live token wait stats', async () => {
    global.fetch = vi.fn((url) => {
      if (String(url).includes('/api/public/samples')) {
        return Promise.resolve({
          status: 200,
          json: async () => ({ success: true, data: [{ token: 'OPD-130' }] }),
        });
      }
      if (String(url).includes('/api/public/queue/OPD-130')) {
        return Promise.resolve({
          status: 200,
          json: async () => ({
            success: true,
            data: {
              id: 'pat-12',
              displayToken: 'OPD-130',
              departmentId: 'dept-uc',
              departmentName: 'Urgent Care & Fast-Track OPD',
              room: 'Ground Floor · OPD Wing B',
              nowServing: 'PT-2284',
              patientsAhead: 2,
              totalWaitingInDepartment: 4,
              estimatedWaitMinutes: 24,
              status: 'checked_in',
              alreadyCalled: false,
              arrivalTime: new Date().toISOString(),
            },
          }),
        });
      }
      return Promise.resolve({ status: 404, json: async () => ({ success: false }) });
    });

    render(
      <ThemeProvider>
        <MemoryRouter>
          <PublicHome />
        </MemoryRouter>
      </ThemeProvider>
    );

    const input = screen.getByLabelText(/your token number/i);
    fireEvent.change(input, { target: { value: 'X' } });
    fireEvent.click(screen.getByRole('button', { name: /check wait/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/valid token/i);

    fireEvent.change(input, { target: { value: 'OPD-130' } });
    fireEvent.click(screen.getByRole('button', { name: /check wait/i }));

    await waitFor(() => {
      expect(screen.getByText('24 min wait')).toBeInTheDocument();
    });
    expect(screen.getByText(/medium wait/i)).toBeInTheDocument();
    expect(screen.getByText(/patients ahead/i)).toBeInTheDocument();
    expect(screen.getByText(/expected turn time/i)).toBeInTheDocument();
    expect(screen.getByText(/when to reach hospital/i)).toBeInTheDocument();
  });

  it('shows clear help desk message when token has already been called', async () => {
    global.fetch = vi.fn((url) => {
      if (String(url).includes('/api/public/samples')) {
        return Promise.resolve({
          status: 200,
          json: async () => ({ success: true, data: [{ token: 'PT-8941' }] }),
        });
      }
      return Promise.resolve({
        status: 200,
        json: async () => ({
          success: true,
          data: {
            displayToken: 'PT-8941',
            departmentName: 'Emergency & Casualty (ED)',
            room: 'Cardiac Bay 05',
            nowServing: 'PT-8941',
            patientsAhead: 0,
            totalWaitingInDepartment: 4,
            estimatedWaitMinutes: 0,
            status: 'in_treatment',
            alreadyCalled: true,
          },
        }),
      });
    });

    render(
      <ThemeProvider>
        <MemoryRouter>
          <PublicHome />
        </MemoryRouter>
      </ThemeProvider>
    );

    const chip = await screen.findByRole('button', { name: 'PT-8941' });
    fireEvent.click(chip);

    await waitFor(() => {
      expect(screen.getByText(/already been called/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/proceed directly to reception \/ help desk/i)).toBeInTheDocument();
  });

  it('switches to Punjabi (ਪੰਜਾਬੀ) translation on the portal when selected', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      status: 200,
      json: async () => ({ success: true, data: [{ token: 'OPD-130' }] }),
    });

    render(
      <ThemeProvider>
        <LanguageProvider>
          <MemoryRouter>
            <PublicHome />
          </MemoryRouter>
        </LanguageProvider>
      </ThemeProvider>
    );

    const langSelect = screen.getByLabelText(/select display language/i);
    expect(screen.getByRole('option', { name: /ਪੰਜਾਬੀ/i })).toBeInTheDocument();

    fireEvent.change(langSelect, { target: { value: 'pa' } });
    expect(
      screen.getByText(/ਘਰੋਂ ਨਿਕਲਣ ਤੋਂ ਪਹਿਲਾਂ ਆਪਣਾ ਉਡੀਕ ਸਮਾਂ ਜਾਣੋ/i)
    ).toBeInTheDocument();
  });

  it('sanitizes all PHI in publicQueueService and selects quietest hour cleanly', () => {
    const depts = [
      { id: 'dept-uc', name: 'Urgent Care & Fast-Track OPD', code: 'UC', activePhysicians: 2, totalBeds: 10, occupiedBeds: 4, averageWaitMinutes: 20, surgeStatus: 'normal' },
    ];
    const patients = [
      {
        id: 'p1',
        displayToken: 'PT-2284',
        departmentId: 'dept-uc',
        status: 'in_treatment',
        treatmentStartTime: new Date().toISOString(),
        calculatedPriorityScore: 50,
        phi: { legalFullName: 'Sensitive Name', phoneNumber: '+91 99999 00000' },
      },
      {
        id: 'p2',
        displayToken: 'OPD-130',
        departmentId: 'dept-uc',
        status: 'checked_in',
        arrivalTime: new Date().toISOString(),
        calculatedPriorityScore: 40,
        estimatedWaitMinutes: 16,
        phi: { legalFullName: 'Secret Name', mrn: 'MRN-SECRET', abhaId: '91-0000' },
      },
    ];

    const dto = buildPublicQueueItem(patients[1], patients, depts);
    expect(dto.phi).toBeUndefined();
    expect(JSON.stringify(dto)).not.toContain('Secret Name');
    expect(JSON.stringify(dto)).not.toContain('MRN-SECRET');
    expect(dto.nowServing).toBe('PT-2284');
    expect(dto.patientsAhead).toBe(0);

    const publicDepts = buildPublicDepartments(depts, patients);
    expect(publicDepts[0].nowServing).toBe('PT-2284');
    expect(publicDepts[0].waitingCount).toBe(1);

    const pred = buildHourlyPredictionResponse({ dept: depts[0], historicalBuckets: [] });
    expect(pred.hours.length).toBe(13);
    expect(pred.quietestHour).toBeTruthy();
    expect(pred.tip).toContain('minutes');
  });
});
