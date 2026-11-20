/**
 * Extracts a clean array of objects from Float64Arrays for Recharts within a time window.
 */
export function buildTimeSeriesWindow<T extends Record<string, Float64Array | undefined>>(
  timeSec: Float64Array,
  seriesMap: T,
  windowDurationSec: number,
  timeUnit: 'ms' | 'us' = 'ms',
  maxPoints = 900
): Array<{ t: number } & Record<keyof T, number>> {
  const N = timeSec.length;
  if (N === 0) return [];

  const totalDuration = timeSec[N - 1];
  const effectiveWindow = Math.min(windowDurationSec, totalDuration);
  const dt = N > 1 ? timeSec[1] - timeSec[0] : 1e-6;
  const endIdx = Math.min(N - 1, Math.max(1, Math.round(effectiveWindow / dt)));
  const stride = Math.max(1, Math.ceil((endIdx + 1) / maxPoints));
  const mult = timeUnit === 'us' ? 1e6 : 1e3;

  const keys = Object.keys(seriesMap) as (keyof T)[];
  const rows: Array<{ t: number } & Record<keyof T, number>> = [];

  for (let i = 0; i <= endIdx; i += stride) {
    const row: Record<string, number> = { t: Number((timeSec[i] * mult).toFixed(4)) };
    for (const k of keys) {
      const arr = seriesMap[k];
      row[k as string] = arr ? Number(arr[i].toFixed(5)) : 0;
    }
    rows.push(row as { t: number } & Record<keyof T, number>);
  }

  return rows;
}

export function formatNumber(val: number, decimals = 2): string {
  if (!Number.isFinite(val)) return '∞';
  return val.toFixed(decimals);
}

export function formatScientific(val: number): string {
  if (!Number.isFinite(val)) return '0';
  if (val === 0) return '0.00';
  if (Math.abs(val) < 0.01) {
    return val.toExponential(2);
  }
  return val.toFixed(4);
}
