/**
 * 3 px goal track for KPI / ranked-list rows.
 * Warm fill only when `problem` is true.
 */
export default function KpiTickBar({
  value,
  max = 100,
  problem = false,
  label,
  className = 'mt-3',
}) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return null;
  }
  const numeric = Number(value);
  const cap = Number(max) || 100;
  const pct = Math.max(0, Math.min(100, (numeric / cap) * 100));
  return (
    <div
      className={`${className} h-[3px] w-full overflow-hidden rounded-full bg-surface-tertiary`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={cap}
      aria-valuenow={numeric}
      aria-label={label}
    >
      <div
        className={`h-full rounded-full ${problem ? 'bg-warning' : 'bg-foreground-muted'}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
