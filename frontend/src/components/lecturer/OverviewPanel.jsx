import { AnimatedCounter, StageCard3D, StaggerGroup, StaggerItem } from '../ui/MotionPrimitives';
import KpiTickBar from '../ui/KpiTickBar';

export default function OverviewPanel({ overviewCards, onSelect }) {
  return (
    <StaggerGroup className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
      {overviewCards.map((card) => {
        const problem = Boolean(card.problem);
        return (
          <StaggerItem key={card.id} className="h-full">
            <StageCard3D
              as="button"
              type="button"
              maxTilt={3.5}
              onClick={() => onSelect(card.id)}
              title={card.hint}
              className={`group h-full w-full cursor-pointer p-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                problem ? 'ring-1 ring-inset ring-warning/40' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-wider text-foreground-secondary">
                    {card.title}
                  </p>
                  <p className={`mt-2.5 text-2xl font-medium tracking-tight tabular-nums sm:text-3xl ${
                    problem ? 'text-warning-text' : 'text-foreground'
                  }`}
                  >
                    {typeof card.rawValue === 'number' && Number.isFinite(card.rawValue) ? (
                      <AnimatedCounter value={card.rawValue} formatter={card.formatter} />
                    ) : (
                      card.value
                    )}
                  </p>
                  {card.baseline ? (
                    <p className="mt-1 text-xs font-medium tabular-nums text-foreground-muted">
                      {card.baseline}
                    </p>
                  ) : null}
                </div>
                <div className={`shrink-0 rounded-lg p-2.5 ${card.iconSurface || 'bg-surface-secondary text-foreground-secondary'}`}>
                  {card.icon}
                </div>
              </div>
              {card.goal != null && card.rawValue != null ? (
                <KpiTickBar
                  value={card.rawValue}
                  max={card.goal}
                  problem={problem}
                  label={card.title}
                />
              ) : null}
            </StageCard3D>
          </StaggerItem>
        );
      })}
    </StaggerGroup>
  );
}
