import { ArrowUpRight } from 'lucide-react';
import { ChartBar, TrendUp, WarningDiamond, Sparkle } from '@phosphor-icons/react';
import { formatNumber, formatPercent, formatText, hasItems } from '../../utils/formatters';
import { EmptyState, StageCard3D, StaggerGroup, StaggerItem } from '../ui/MotionPrimitives';
import KpiTickBar from '../ui/KpiTickBar';

export default function ReportsPanel({ reportData }) {
  const data = reportData ?? {};
  const aiSummary = data.aiSummary ?? {};
  const recommendedResources = aiSummary.recommendedResources ?? [];
  const overall = data.overallAverage;
  const lowestScore = data.lowestAverageScore;
  const overallProblem = typeof overall === 'number' && overall < 50;
  const lowestProblem = typeof lowestScore === 'number' && lowestScore < 50;
  const lowestLabName = data.lowestAverageLab;

  return (
    <StaggerGroup className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
      <div className="space-y-6">
        <StaggerItem>
          <StageCard3D maxTilt={2.5} hoverLift={-2} className="p-6">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-xl font-bold tracking-tight text-foreground">Lecturer reports</h3>
              <div className="rounded-lg bg-surface-secondary p-2.5 text-foreground-secondary">
                <ChartBar weight="duotone" className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-surface-secondary/80 p-3.5" title="Official-lab average · pass line 50">
                <p className="text-xs font-medium text-foreground-muted">Overall average</p>
                <p className={`mt-1.5 text-xl font-medium tabular-nums sm:text-2xl ${
                  overallProblem ? 'text-warning-text' : 'text-foreground'
                }`}
                >
                  {formatPercent(overall)}
                </p>
                <p className="mt-1 text-xs text-foreground-muted">of 100</p>
                <KpiTickBar value={overall} max={100} problem={overallProblem} label="Overall average" />
              </div>
              <div
                className="rounded-xl bg-surface-secondary/80 p-3.5"
                title="Lab with the lowest average"
              >
                <p className="text-xs font-medium text-foreground-muted">Lowest average lab</p>
                <p className="mt-1.5 text-xl font-medium text-foreground sm:text-2xl">
                  {formatText(lowestLabName)}
                </p>
              </div>
              <div className="rounded-xl bg-surface-secondary/80 p-3.5" title="Lowest lab average · pass line 50">
                <p className="text-xs font-medium text-foreground-muted">Lowest average score</p>
                <p className={`mt-1.5 text-xl font-medium tabular-nums sm:text-2xl ${
                  lowestProblem ? 'text-warning-text' : 'text-foreground'
                }`}
                >
                  {formatPercent(lowestScore)}
                </p>
                <p className="mt-1 text-xs text-foreground-muted">of 100</p>
                <KpiTickBar value={lowestScore} max={100} problem={lowestProblem} label="Lowest average score" />
              </div>
              <div className="rounded-xl bg-surface-secondary/80 p-3.5">
                <p className="text-xs font-medium text-foreground-muted">Most difficult topic</p>
                <p className="mt-1.5 text-xl font-medium text-foreground sm:text-2xl">
                  {formatText(data.mostDifficultTopic)}
                </p>
              </div>
            </div>
          </StageCard3D>
        </StaggerItem>

        <StaggerItem>
          <StageCard3D maxTilt={2.5} hoverLift={-2} className="p-6">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-xl font-bold tracking-tight text-foreground">Average scores by lab</h3>
              <div className="rounded-lg bg-surface-secondary p-2.5 text-foreground-secondary">
                <TrendUp weight="duotone" className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>

            <div className="mt-6 space-y-1">
              {hasItems(data.labTrend) ? (
                data.labTrend.map((item) => {
                  const pct = Number(item.averageScore);
                  const isLowest = lowestLabName != null
                    && String(item.labName) === String(lowestLabName);
                  const problem = (typeof pct === 'number' && pct < 50) || isLowest;
                  return (
                    <div
                      key={item.labId ?? item.labName}
                      className="border-t border-border-subtle py-3 first:border-t-0"
                      title={`${formatNumber(item.submissionCount)} submissions`}
                    >
                      <div className="flex items-center justify-between gap-4">
                        <p className={`min-w-0 truncate text-sm font-medium ${
                          problem ? 'text-warning-text' : 'text-foreground'
                        }`}
                        >
                          {formatText(item.labName)}
                        </p>
                        <p className={`text-lg font-medium tabular-nums ${
                          problem ? 'text-warning-text' : 'text-foreground'
                        }`}
                        >
                          {formatPercent(item.averageScore)}
                        </p>
                      </div>
                      <KpiTickBar
                        value={item.averageScore}
                        max={100}
                        problem={problem}
                        label={item.labName}
                      />
                    </div>
                  );
                })
              ) : (
                <EmptyState compact title="No trend data available" description="Lab average scores will appear once students submit solutions." />
              )}
            </div>
          </StageCard3D>
        </StaggerItem>
      </div>

      <div className="space-y-6">
        <StaggerItem>
          <StageCard3D maxTilt={2.5} hoverLift={-2} className="p-6">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-xl font-bold tracking-tight text-foreground">Labs & students</h3>
              <div className={`rounded-lg p-2.5 ${
                hasItems(data.atRiskLabs) || hasItems(data.atRiskStudents)
                  ? 'bg-warning-bg text-warning-text'
                  : 'bg-surface-secondary text-foreground-secondary'
              }`}
              >
                <WarningDiamond weight="duotone" className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>

            <div className="mt-6 space-y-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-foreground-muted">At-risk labs</p>
                {hasItems(data.atRiskLabs) ? (
                  <div className="mt-2 space-y-2.5">
                    {data.atRiskLabs.map((lab) => (
                      <div
                        key={lab.labId ?? lab.labName}
                        className="border-l-2 border-warning pl-3 py-0.5"
                        title={formatText(lab.reason)}
                      >
                        <p className="text-sm font-medium text-warning-text">{formatText(lab.labName)}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState compact title="No at-risk labs" />
                )}
              </div>

              <div className="border-t border-border-subtle pt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-foreground-muted">At-risk students</p>
                {hasItems(data.atRiskStudents) ? (
                  <div className="mt-2 space-y-2.5">
                    {data.atRiskStudents.map((student) => (
                      <div
                        key={student.studentId ?? student.studentName}
                        className="border-l-2 border-warning pl-3 py-0.5"
                        title={`Average ${formatPercent(student.currentAverage)}`}
                      >
                        <p className="text-sm font-medium text-foreground">{formatText(student.studentName)}</p>
                        <p className="text-xs tabular-nums text-foreground-muted">
                          {formatPercent(student.currentAverage)}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState compact title="No at-risk students" />
                )}
              </div>
            </div>
          </StageCard3D>
        </StaggerItem>

        <StaggerItem>
          <StageCard3D maxTilt={2.5} hoverLift={-2} className="p-6">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-xl font-bold tracking-tight text-foreground">Recommendations</h3>
              <div className="rounded-lg bg-surface-secondary p-2.5 text-foreground-secondary">
                <Sparkle weight="duotone" className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {aiSummary.details ? (
                <p className="text-sm leading-relaxed text-foreground-secondary">{formatText(aiSummary.details)}</p>
              ) : null}
              {hasItems(recommendedResources) ? (
                <div className="divide-y divide-border-subtle border-t border-border-subtle">
                  {recommendedResources.map((resource) => (
                    <a
                      key={resource.url ?? resource.title}
                      href={resource.url || '#'}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-2 py-2.5 text-sm font-medium text-primary-text transition-colors hover:text-primary"
                    >
                      <span>{formatText(resource.title)}</span>
                      <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </a>
                  ))}
                </div>
              ) : (
                <EmptyState compact title="No recommendations yet" />
              )}
            </div>
          </StageCard3D>
        </StaggerItem>
      </div>
    </StaggerGroup>
  );
}
