import { useState, useEffect, useCallback } from 'react';
import { MapPin, RefreshCw, WifiOff, Users } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout.jsx';
import {
  Card,
  LevelPill,
  Meter,
  Button,
  SkeletonCard,
  EmptyState,
  Alert,
} from '../components/ui/index.js';
import { publicGetWaitTimes } from '../services/api.js';
import { getPublicSocket } from '../services/socket.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import { formatTimeIn, getWaitLevel } from '../utils/formatters.js';

export default function DepartmentWaits() {
  const { copy } = useLanguage();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [connected, setConnected] = useState(() => getPublicSocket().connected);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const loadDepartments = useCallback(async () => {
    setError('');
    try {
      const data = await publicGetWaitTimes();
      setDepartments(Array.isArray(data) ? data : []);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message || copy.departments.errorTitle);
    } finally {
      setLoading(false);
    }
  }, [copy]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await publicGetWaitTimes();
        if (active) {
          setDepartments(Array.isArray(data) ? data : []);
          setLastUpdated(new Date());
          setError('');
        }
      } catch (err) {
        if (active) setError(err.message || copy.departments.errorTitle);
      } finally {
        if (active) setLoading(false);
      }
    })();

    const socket = getPublicSocket();
    const onConnect = () => {
      setConnected(true);
      loadDepartments();
    };
    const onDisconnect = () => {
      setConnected(false);
    };
    const onDepartmentsUpdated = (payload) => {
      if (Array.isArray(payload?.departments)) {
        setDepartments(payload.departments);
        setLastUpdated(new Date(payload.timestamp || Date.now()));
        setLoading(false);
      }
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('departments:updated', onDepartmentsUpdated);

    return () => {
      active = false;
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('departments:updated', onDepartmentsUpdated);
    };
  }, [loadDepartments, copy]);

  return (
    <PublicLayout>
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        {/* Page Heading + Live Socket Pill */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-line">
          <div className="space-y-1">
            <h1 className="text-[28px] sm:text-[32px] font-bold text-ink tracking-tight">
              {copy.departments.title}
            </h1>
            <p className="text-[16px] text-muted">{copy.departments.subtitle}</p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <div
              role="status"
              aria-live="polite"
              className={`inline-flex items-center gap-2 rounded-pill border px-3.5 py-1.5 text-[14px] font-bold ${
                connected
                  ? 'bg-soft border-low/40 text-low'
                  : 'bg-soft border-mid/50 text-mid'
              }`}
            >
              {connected ? (
                <>
                  <span className="w-2.5 h-2.5 rounded-full bg-low animate-live-dot" aria-hidden="true" />
                  <span>{copy.departments.updatedLive} · {formatTimeIn(lastUpdated)}</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{copy.departments.reconnecting}</span>
                </>
              )}
            </div>

            <Button variant="outline" size="sm" onClick={loadDepartments}>
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Refresh</span>
            </Button>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5" aria-busy="true">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <Alert type="error" title={copy.departments.errorTitle}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span>{error}</span>
              <Button variant="outline" size="sm" onClick={loadDepartments}>
                {copy.departments.retryButton}
              </Button>
            </div>
          </Alert>
        )}

        {/* Empty State */}
        {!loading && !error && departments.length === 0 && (
          <EmptyState
            icon={Users}
            title={copy.departments.emptyTitle}
            description={copy.departments.emptyBody}
            action={
              <Button variant="secondary" onClick={loadDepartments}>
                {copy.departments.retryButton}
              </Button>
            }
          />
        )}

        {/* Responsive Department Grid */}
        {!loading && !error && departments.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {departments.map((dept) => {
              const waitMinutes = Number(dept.predictedWaitMinutes ?? dept.averageWaitMinutes ?? 0);
              const level = getWaitLevel(waitMinutes, dept.surgeStatus);
              const waitingCount = Number(dept.waitingCount ?? dept.queueCount ?? 0);
              const occupancy = Number(dept.occupiedBeds || 0);
              const capacity = Math.max(1, Number(dept.totalBeds || 1));

              return (
                <Card key={dept.id} padding="p-6" className="flex flex-col justify-between gap-5">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-[13px] font-bold uppercase tracking-wider text-primary font-mono">
                          {dept.code}
                        </div>
                        <h2 className="text-[20px] font-bold text-ink leading-snug mt-0.5">
                          {dept.name}
                        </h2>
                      </div>
                      <LevelPill
                        level={level}
                        label={copy.departments.crowdLabels[level]}
                      />
                    </div>

                    <div className="flex items-center gap-2 text-[15px] text-muted">
                      <MapPin className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                      <span>{dept.roomLocation || dept.description}</span>
                    </div>
                  </div>

                  {/* Key Metrics */}
                  <div className="rounded-card bg-bg border border-line p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-[13px] font-bold text-muted">Predicted wait</div>
                      <div className="text-[28px] font-bold text-ink tabular-nums leading-tight">
                        {waitMinutes} min
                      </div>
                    </div>
                    <div className="text-left sm:text-right">
                      <div className="text-[13px] font-bold text-muted">Queue status</div>
                      <div className="text-[16px] font-bold text-ink mt-0.5">
                        {copy.departments.nowServingPrefix}{' '}
                        <span className="font-mono text-primary">{dept.nowServing || 'Open'}</span>
                        {' · '}
                        <span className="tabular-nums">{waitingCount} {copy.departments.waitingSuffix}</span>
                      </div>
                    </div>
                  </div>

                  <Meter
                    value={occupancy}
                    max={capacity}
                    tone={level}
                    label="Care bay occupancy"
                    valueLabel={`${occupancy} / ${capacity} bays`}
                  />
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
