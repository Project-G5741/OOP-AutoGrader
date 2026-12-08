import { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { formatNumber } from '../../utils/formatters';

const BUCKET_ORDER = ['0-49', '50-69', '70-84', '85-100'];

export default function GradeDistributionChart({ distribution = [] }) {
  const reducedMotion = useReducedMotion();
  const buckets = useMemo(() => {
    const countsByRange = Object.fromEntries(
      distribution.map((bucket) => [bucket.range, bucket.count ?? 0]),
    );
    return BUCKET_ORDER.map((range) => ({
      range,
      count: countsByRange[range] ?? 0,
      problem: range === '0-49',
    }));
  }, [distribution]);

  const maxCount = Math.max(...buckets.map((bucket) => bucket.count), 1);
  const hasData = buckets.some((bucket) => bucket.count > 0);

  if (!hasData) {
    return <p className="mt-3 text-sm text-foreground-secondary">No data available</p>;
  }

  return (
    <div className="mt-3 space-y-2.5" role="img" aria-label="Grade distribution bar chart">
      {buckets.map(({ range, count, problem }, idx) => {
        const widthPercent = count > 0 ? Math.max((count / maxCount) * 100, 6) : 0;
        const barClass = problem && count > 0 ? 'bg-warning' : 'bg-foreground-muted/40';

        return (
          <div key={range} className="grid grid-cols-[4.5rem_minmax(0,1fr)_2rem] items-center gap-x-2.5">
            <span className={`text-right font-mono text-xs tabular-nums ${
              problem && count > 0 ? 'text-warning-text' : 'text-foreground-secondary'
            }`}
            >
              {range}
            </span>
            <div className="h-[3px] overflow-hidden rounded-full bg-surface-secondary">
              {reducedMotion ? (
                <div
                  className={`h-full rounded-full ${barClass}`}
                  style={{ width: `${widthPercent}%` }}
                  title={`${range}: ${count}`}
                />
              ) : (
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${widthPercent}%` }}
                  transition={{ duration: 0.45, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
                  className={`h-full rounded-full ${barClass}`}
                  title={`${range}: ${count}`}
                />
              )}
            </div>
            <span className="text-right text-sm font-medium tabular-nums text-foreground">{formatNumber(count)}</span>
          </div>
        );
      })}
    </div>
  );
}
