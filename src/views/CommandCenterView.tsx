import { useMemo } from 'react';
import {
  ArrowRight,
  Brain,
  Clock,
  ShieldCheck,
  Target,
  TrendingDown,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Card,
  ChangeTypeBadge,
  InfoTooltip,
  RiskScorePill,
  StatusBadge,
} from '../components/Badge';
import { useAegis } from '../state/AegisContext';

export function CommandCenterView() {
  const {
    metrics,
    deployments,
    episodicMemories,
    proceduralRules,
    accuracyTrend,
    setActiveView,
    openDeploymentInspector,
    runMode,
    theme,
  } = useAegis();

  const categoryStats = useMemo(() => {
    const isIssueDeploy = (outcome: string) =>
      outcome === 'Outage' || outcome === 'Degraded' || outcome === 'Prevented';

    const specs: Array<{
      category: string;
      matchMem: (m: (typeof episodicMemories)[number]) => boolean;
      matchDep: (d: (typeof deployments)[number]) => boolean;
    }> = [
      {
        category: 'Infra',
        matchMem: (m) => m.changeType === 'Infra',
        matchDep: (d) => d.changeType === 'Infra',
      },
      {
        category: 'DB Migration',
        matchMem: (m) => m.changeType === 'DB Migration',
        matchDep: (d) => d.changeType === 'DB Migration',
      },
      {
        category: 'Configuration Changes',
        matchMem: (m) => m.changeType === 'Config',
        matchDep: (d) => d.changeType === 'Config',
      },
      {
        category: 'API Changes',
        matchMem: (m) =>
          /api|gateway|order events|checkout/i.test(m.service) ||
          /timeout|retry|gateway|routes|avro|endpoint/i.test(`${m.title} ${m.keywords.join(' ')}`),
        matchDep: (d) =>
          /api|gateway|order events/i.test(d.targetService) ||
          /gateway|timeout|api|avro/i.test(d.diffSummary),
      },
      {
        category: 'Authentication Changes',
        matchMem: (m) =>
          /auth|key vault/i.test(m.service) ||
          /auth|jwt|session|signing|key vault|oauth|rbac/i.test(`${m.title} ${m.keywords.join(' ')}`),
        matchDep: (d) =>
          /auth|key vault/i.test(d.targetService) ||
          /session|jwt|key vault|auth/i.test(d.diffSummary),
      },
    ];

    return specs
      .map((spec) => {
        const memCount = episodicMemories.filter(spec.matchMem).length;
        const depIssues = deployments.filter(
          (d) => spec.matchDep(d) && isIssueDeploy(d.actualOutcome)
        ).length;
        const matchedDeps = deployments.filter(spec.matchDep);
        const avgRisk = Math.round(
          matchedDeps.reduce((sum, d) => sum + d.predictedRisk, 0) /
            Math.max(matchedDeps.length, 1)
        );
        return {
          category: spec.category,
          incidents: memCount + depIssues,
          avgRisk,
        };
      })
      .sort((a, b) => b.incidents - a.incidents);
  }, [episodicMemories, deployments]);

  const recentStream = deployments.slice(0, 7);
  const enabledRulesCount = proceduralRules.filter((r) => r.enabled).length;
  const gridColor = theme === 'dark' ? '#1F2937' : '#E2E8F0';
  const tickColor = theme === 'dark' ? '#94A3B8' : '#64748B';

  return (
    <div className="space-y-6">
      {/* Executive Hero Strip */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] p-5 lg:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-200 dark:border-[#1F2937]">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono text-[#0078D4] dark:text-[#60A5FA] uppercase tracking-wider font-semibold">
              <ShieldCheck className="w-4 h-4" />
              Closed-Loop Pre-Deployment Memory Gate
            </div>
            <h1 className="mt-1 text-xl lg:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              AegisDeploy Command Center
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
              Predicts production regressions before merge by correlating live diffs against{' '}
              <span className="font-mono text-slate-800 dark:text-slate-200 font-semibold">
                {episodicMemories.length}
              </span>{' '}
              episodic failures, downstream dependency blast radius, and{' '}
              <span className="font-mono text-slate-800 dark:text-slate-200 font-semibold">
                {enabledRulesCount}
              </span>{' '}
              active procedural guardrails. Mode:{' '}
              <span className="font-semibold text-[#0078D4] dark:text-[#60A5FA]">{runMode}</span>.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => setActiveView('memory-vault')}
              className="px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19] hover:bg-slate-100 dark:hover:bg-[#162033] text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
            >
              Inspect Memory Vault
            </button>
            <button
              onClick={() => setActiveView('simulator')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0078D4] hover:bg-[#106EBE] text-white text-sm font-semibold shadow-sm transition-colors"
            >
              Run Pre-Flight Risk Simulation
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4 Dynamic KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 pt-5">
          <div className="p-4 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50/70 dark:bg-[#0B0F19]">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center font-medium">
                Outages Prevented
                <InfoTooltip text="Count of high-risk deployments blocked by the Pre-Flight Gate plus avoided downtime estimate (38m avg MTTR)." />
              </span>
              <TrendingDown className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="text-2xl font-bold font-mono text-slate-900 dark:text-white">
                {metrics.outagesPrevented}
              </span>
              <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                ~{Math.round(metrics.downtimeAvoidedMins / 60 * 10) / 10}h downtime avoided
              </span>
            </div>
          </div>

          <div className="p-4 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50/70 dark:bg-[#0B0F19]">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center font-medium">
                Mean Prediction Precision
                <InfoTooltip text="Share of pre-flight verdicts matching verified production outcomes; increases as episodic memories & rules grow." />
              </span>
              <Target className="w-4 h-4 text-[#3B82F6]" />
            </div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="text-2xl font-bold font-mono text-slate-900 dark:text-white">
                {metrics.meanPrecisionPct}%
              </span>
              <span className="text-xs font-mono text-[#3B82F6]">+26.6% vs W1 baseline</span>
            </div>
          </div>

          <div className="p-4 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50/70 dark:bg-[#0B0F19]">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center font-medium">
                Active Memory Patterns
                <InfoTooltip text="Sum of stored episodic failure memories, consolidated signatures, and enabled procedural guardrail rules." />
              </span>
              <Brain className="w-4 h-4 text-amber-500" />
            </div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="text-2xl font-bold font-mono text-slate-900 dark:text-white">
                {metrics.activeMemoryPatterns}
              </span>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {episodicMemories.length} episodic · {enabledRulesCount} rules
              </span>
            </div>
          </div>

          <div className="p-4 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50/70 dark:bg-[#0B0F19]">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center font-medium">
                Avg. Pre-Flight Latency
                <InfoTooltip text="Median end-to-end latency for diff parsing, TF-IDF memory retrieval, and blast-radius graph traversal." />
              </span>
              <Clock className="w-4 h-4 text-sky-500" />
            </div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="text-2xl font-bold font-mono text-slate-900 dark:text-white">
                {metrics.avgCheckLatencyMs}ms
              </span>
              <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                &lt; 150ms CI SLA
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center">
                Deployment Reliability & Prediction Accuracy
                <InfoTooltip text="Demonstrates closed-loop learning across deployment dates and IDs: as persistent memory grows, deployment failure rate drops while risk prediction accuracy rises." />
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Risk prediction accuracy vs. production failure rate by deployment milestone
              </p>
            </div>
            <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
              Closed-Loop Active
            </span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={accuracyTrend} margin={{ top: 20, right: 18, left: -10, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis
                  dataKey="week"
                  interval={0}
                  tick={{ fontSize: 10, fill: tickColor }}
                  tickMargin={8}
                />
                <YAxis
                  yAxisId="left"
                  domain={[55, 105]}
                  tick={{ fontSize: 11, fill: tickColor }}
                  unit="%"
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[0, 20]}
                  tick={{ fontSize: 11, fill: tickColor }}
                  unit="%"
                />
                <Tooltip
                  formatter={(value: number, name: string) => [`${value}%`, name]}
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#0B0F19' : '#FFFFFF',
                    borderColor: gridColor,
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11, paddingTop: 6 }} />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="predictionPrecisionPct"
                  name="Agent Prediction Accuracy (%)"
                  stroke="#3B82F6"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#3B82F6' }}
                >
                  <LabelList
                    dataKey="predictionPrecisionPct"
                    position="top"
                    offset={8}
                    formatter={(v: number) => `${v}%`}
                    style={{ fontSize: 10, fontFamily: 'JetBrains Mono, monospace', fill: '#3B82F6', fontWeight: 600 }}
                  />
                </Line>
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="failureRatePct"
                  name="Deployment Failure Rate (%)"
                  stroke="#EF4444"
                  strokeWidth={2.2}
                  dot={{ r: 4, fill: '#EF4444' }}
                >
                  <LabelList
                    dataKey="failureRatePct"
                    position="top"
                    offset={8}
                    formatter={(v: number) => `${v}%`}
                    style={{ fontSize: 10, fontFamily: 'JetBrains Mono, monospace', fill: '#EF4444', fontWeight: 600 }}
                  />
                </Line>
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center">
                Top Risk-Inducing Change Categories
                <InfoTooltip text="Aggregates historical episodic incidents and prevented/degraded deployments across Infra, DB Migration, API, Authentication, and Configuration changes." />
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Linked production incidents &amp; blocked rollouts by change category
              </p>
            </div>
            <span className="font-mono text-[11px] text-slate-400">Live Vault Telemetry</span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryStats}
                layout="vertical"
                margin={{ top: 6, right: 32, left: 8, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: tickColor }} />
                <YAxis
                  type="category"
                  dataKey="category"
                  width={150}
                  tick={{ fontSize: 11, fill: tickColor }}
                />
                <Tooltip
                  formatter={(value: number) => [`${value} incidents/blocks`, 'Linked Incidents & Blocks']}
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#0B0F19' : '#FFFFFF',
                    borderColor: gridColor,
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar
                  dataKey="incidents"
                  name="Linked Incidents & Blocks"
                  radius={[0, 4, 4, 0]}
                  barSize={18}
                >
                  <LabelList
                    dataKey="incidents"
                    position="right"
                    offset={6}
                    style={{ fontSize: 11, fontFamily: 'JetBrains Mono, monospace', fill: tickColor, fontWeight: 600 }}
                  />
                  {categoryStats.map((entry, i) => {
                    const palette = ['#EF4444', '#F59E0B', '#3B82F6', '#0EA5E9', '#10B981'];
                    return <Cell key={entry.category} fill={palette[i % palette.length]} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Live Deployment Pipeline Stream */}
      <Card className="overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#1F2937] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Live Deployment Pipeline Stream
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click any pipeline run to inspect its pre-flight reasoning, timeline, and memory link
            </p>
          </div>
          <button
            onClick={() => setActiveView('deployments')}
            className="text-xs font-semibold text-[#0078D4] dark:text-[#60A5FA] hover:underline inline-flex items-center gap-1"
          >
            View all {deployments.length} deployments
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#1F2937] bg-slate-50/80 dark:bg-[#0B0F19] text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-3">Deploy ID</th>
                <th className="py-2.5 px-3">Target / Branch</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Change Summary</th>
                <th className="py-2.5 px-3">Risk Score</th>
                <th className="py-2.5 px-3">Gate Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#1F2937] text-sm">
              {recentStream.map((dep) => (
                <tr
                  key={dep.id}
                  onClick={() => openDeploymentInspector(dep.id)}
                  className="hover:bg-slate-50 dark:hover:bg-[#162033] cursor-pointer transition-colors"
                >
                  <td className="py-2.5 px-3 font-mono text-xs font-semibold text-[#0078D4] dark:text-[#60A5FA] whitespace-nowrap">
                    {dep.id}
                    {dep.incidentId && (
                      <span className="ml-1 text-[10px] text-red-500">({dep.incidentId})</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 max-w-[170px]">
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {dep.targetService}
                    </div>
                    <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {dep.branch}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <ChangeTypeBadge type={dep.changeType} />
                  </td>
                  <td className="py-2.5 px-3 max-w-[260px]">
                    <div className="text-xs text-slate-700 dark:text-slate-300 truncate">
                      {dep.diffSummary}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <RiskScorePill score={dep.predictedRisk} />
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <StatusBadge status={dep.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
