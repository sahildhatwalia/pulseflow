/**
 * Format a Date or timestamp using en-IN 12-hour format with lowercase am/pm (e.g. "2:15 pm").
 */
export function formatTimeIn(dateInput) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  return date
    .toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
    .replace(/\b(AM|PM)\b/gi, (m) => m.toLowerCase());
}

/**
 * Add minutes to current time and return en-IN formatted clock time.
 */
export function addMinutesFormatted(minutesFromNow = 0) {
  const safeMinutes = Math.max(0, Number(minutesFromNow) || 0);
  const target = new Date(Date.now() + safeMinutes * 60000);
  return formatTimeIn(target);
}

/**
 * Recommend when a patient should reach the hospital (aim ~10 min before expected turn, or now).
 */
export function recommendedArrivalFormatted(waitMinutes = 0) {
  const wait = Math.max(0, Number(waitMinutes) || 0);
  if (wait <= 15) return 'Reach now';
  return addMinutesFormatted(Math.max(0, wait - 10));
}

/**
 * Format hour integer (e.g. 13 -> "1 pm", 9 -> "9 am").
 */
export function formatHourIn(hour24) {
  const h = Number(hour24);
  if (!Number.isFinite(h)) return '—';
  const period = h >= 12 ? 'pm' : 'am';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12} ${period}`;
}

/**
 * Map wait minutes or crowd/surge status into semantic level: 'low' | 'mid' | 'high'.
 */
export function getWaitLevel(waitMinutes = 0, surgeStatus = '') {
  const surge = String(surgeStatus || '').toLowerCase();
  if (surge === 'critical' || surge === 'high') return 'high';
  if (surge === 'moderate' || surge === 'elevated' || surge === 'mid') return 'mid';
  const wait = Number(waitMinutes) || 0;
  if (wait >= 35) return 'high';
  if (wait >= 18) return 'mid';
  return 'low';
}

