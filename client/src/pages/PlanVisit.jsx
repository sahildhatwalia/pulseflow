import { useState, useEffect, useCallback } from 'react';
import { Lightbulb, CalendarClock, Clock, CheckCircle2 } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout.jsx';
import {
  Card,
  Select,
  BarChart,
  StatBox,
  Alert,
  Button,
  Skeleton,
  EmptyState,
} from '../components/ui/index.js';
import { publicGetWaitTimes, publicGetPrediction } from '../services/api.js';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function PlanVisit() {
  const { copy } = useLanguage();
  const [departments, setDepartments] = useState([]);
  const [selectedDept, setSelectedDept] = useState('UC');
  const [selectedHour, setSelectedHour] = useState(() => {
    const nowHour = new Date().getHours();
    return nowHour >= 8 && nowHour <= 20 ? nowHour : 10;
  });
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    publicGetWaitTimes()
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) {
          setDepartments(list);
        }
      })
      .catch(() => {});
  }, []);

  const loadPrediction = useCallback(async (deptCode) => {
    setLoading(true);
    setError('');
    try {
      const data = await publicGetPrediction(deptCode || 'OPD');
      setPrediction(data);
    } catch (err) {
      setError(err.message || copy.planVisit.errorText);
      setPrediction(null);
    } finally {
      setLoading(false);
    }
  }, [copy]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await publicGetPrediction(selectedDept || 'OPD');
        if (active) {
          setPrediction(data);
          setError('');
        }
      } catch (err) {
        if (active) {
          setError(err.message || copy.planVisit.errorText);
          setPrediction(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedDept, copy]);

  const hours = prediction?.hours || [];
  const quietestHour = prediction?.quietestHour || null;
  const selectedEntry = hours.find((h) => Number(h.hour) === Number(selectedHour)) || hours[0] || null;
  const minutesSaved =
    selectedEntry && quietestHour
      ? Math.max(0, selectedEntry.expectedWaitMinutes - quietestHour.expectedWaitMinutes)
      : 0;

  return (
    <PublicLayout>
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <div className="space-y-1 pb-5 border-b border-line">
          <h1 className="text-[28px] sm:text-[32px] font-bold text-ink tracking-tight">
            {copy.planVisit.title}
          </h1>
          <p className="text-[16px] text-muted">{copy.planVisit.subtitle}</p>
        </div>

        {/* Selectors */}
        <Card>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              id="plan-department-select"
              label={copy.planVisit.departmentLabel}
              value={selectedDept}
              onChange={(e) => {
                setLoading(true);
                setSelectedDept(e.target.value);
              }}
            >
              {departments.length > 0 ? (
                departments.map((d) => (
                  <option key={d.id} value={d.code}>
                    {d.name} ({d.code})
                  </option>
                ))
              ) : (
                <>
                  <option value="UC">Urgent Care &amp; Fast-Track OPD (UC)</option>
                  <option value="ED">Emergency &amp; Casualty (ED)</option>
                  <option value="PED">Pediatric Emergency Wing (PED)</option>
                  <option value="TRAUMA">Trauma &amp; Critical Resus (TRAUMA)</option>
                </>
              )}
            </Select>

            <Select
              id="plan-hour-select"
              label={copy.planVisit.timeLabel}
              value={selectedHour}
              onChange={(e) => setSelectedHour(Number(e.target.value))}
            >
              {hours.length > 0
                ? hours.map((h) => (
                    <option key={h.hour} value={h.hour}>
                      {h.label} (~{h.expectedWaitMinutes} min wait)
                    </option>
                  ))
                : Array.from({ length: 13 }, (_, idx) => idx + 8).map((hr) => {
                    const period = hr >= 12 ? 'pm' : 'am';
                    const h12 = hr % 12 === 0 ? 12 : hr % 12;
                    return (
                      <option key={hr} value={hr}>
                        {h12}:00 {period}
                      </option>
                    );
                  })}
            </Select>
          </div>
        </Card>

        {/* Loading */}
        {loading && (
          <Card>
            <div className="space-y-4" aria-busy="true">
              <Skeleton className="h-6 w-52" />
              <Skeleton className="h-56 w-full" />
            </div>
          </Card>
        )}

        {/* Error */}
        {!loading && error && (
          <Alert type="error" title="Prediction unavailable">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span>{error}</span>
              <Button variant="outline" size="sm" onClick={() => loadPrediction(selectedDept)}>
                Try again
              </Button>
            </div>
          </Alert>
        )}

        {/* Empty */}
        {!loading && !error && hours.length === 0 && (
          <EmptyState
            icon={CalendarClock}
            title="No hourly forecast data"
            description={copy.planVisit.emptyText}
          />
        )}

        {/* Bar Chart + Tip Box */}
        {!loading && !error && hours.length > 0 && (
          <>
            <Card className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-[20px] font-bold text-ink">{copy.planVisit.chartTitle}</h2>
                  <p className="text-[14px] text-muted">{copy.planVisit.chartHint}</p>
                </div>

                {/* Color + Text Legend */}
                <div className="flex flex-wrap items-center gap-4 text-[13px] font-bold">
                  <span className="inline-flex items-center gap-1.5 text-ink">
                    <span className="w-3.5 h-3.5 rounded-[4px] bg-low inline-block" aria-hidden="true" />
                    {copy.planVisit.quietestLegend}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-ink">
                    <span className="w-3.5 h-3.5 rounded-[4px] bg-primary inline-block" aria-hidden="true" />
                    {copy.planVisit.selectedLegend}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-muted">
                    <span className="w-3.5 h-3.5 rounded-[4px] bg-primary/25 border border-line inline-block" aria-hidden="true" />
                    {copy.planVisit.otherLegend}
                  </span>
                </div>
              </div>

              <BarChart
                data={hours}
                selectedHour={selectedHour}
                quietestHour={quietestHour?.hour}
                onSelectHour={setSelectedHour}
              />
            </Card>

            {/* Tip Box */}
            {prediction?.tip && (
              <div
                role="status"
                aria-live="polite"
                className="rounded-card border border-low/40 bg-soft p-5 flex items-start gap-3"
              >
                <Lightbulb className="w-6 h-6 text-low shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <div className="text-[17px] font-bold text-ink">
                    {copy.planVisit.tipPrefix} {prediction.tip}
                  </div>
                  <div className="text-[14px] text-muted">
                    Tap any bar in the chart above to compare another arrival hour for{' '}
                    <strong className="text-ink">{prediction.department?.name}</strong>.
                  </div>
                </div>
              </div>
            )}

            {/* Hour Comparison Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <StatBox
                label="Your selected hour"
                value={selectedEntry ? `${selectedEntry.expectedWaitMinutes} min` : '—'}
                hint={selectedEntry ? `Arriving at ${selectedEntry.label}` : ''}
                icon={Clock}
              />
              <StatBox
                label="Quietest hour today"
                value={quietestHour ? `${quietestHour.expectedWaitMinutes} min` : '—'}
                hint={quietestHour ? `Best arrival: ${quietestHour.label}` : ''}
                icon={CheckCircle2}
              />
              <StatBox
                label="Potential time saved"
                value={minutesSaved > 0 ? `${minutesSaved} min` : 'Best slot picked'}
                hint={
                  minutesSaved > 0
                    ? `Compared to arriving at ${selectedEntry?.label}`
                    : 'Your chosen hour already has the lowest wait'
                }
                icon={CalendarClock}
              />
            </div>
          </>
        )}
      </section>
    </PublicLayout>
  );
}
