import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  Clock,
  GitCommit,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useAegis } from '../state/AegisContext';
import { ChangeTypeBadge, RiskScorePill, StatusBadge } from './Badge';

export function DeploymentDrawer() {
  const { inspectedDeployment, closeDeploymentInspector, ingestDeploymentToMemory } = useAegis();

  if (!inspectedDeployment) return null;

  const d = inspectedDeployment;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]"
      onClick={closeDeploymentInspector}
    >
      <div
        className="w-full max-w-xl h-full bg-white dark:bg-[#111827] border-l border-slate-200 dark:border-[#1F2937] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between px-6 py-4 border-b border-slate-200 dark:border-[#1F2937]">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-sm font-bold text-[#3B82F6]">{d.id}</span>
              {d.incidentId && (
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-red-500/15 text-red-500 border border-red-500/30">
                  {d.incidentId}
                </span>
              )}
              <ChangeTypeBadge type={d.changeType} />
              <StatusBadge status={d.status} />
            </div>
            <h3 className="mt-1.5 text-base font-semibold text-slate-900 dark:text-slate-100">
              {d.diffSummary}
            </h3>
            <div className="mt-1 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-mono">
              <span className="inline-flex items-center gap-1">
                <GitCommit className="w-3.5 h-3.5" />
                {d.commitSha}
              </span>
              <span>{d.branch}</span>
              <span>{d.author}</span>
            </div>
          </div>
          <button
            onClick={closeDeploymentInspector}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-[#162033]"
            aria-label="Close post-mortem drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19]">
              <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Predicted Risk
              </div>
              <div className="mt-1.5">
                <RiskScorePill score={d.predictedRisk} />
              </div>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19]">
              <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Actual Outcome
              </div>
              <div className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {d.actualOutcome}
              </div>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19]">
              <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                MTTR
              </div>
              <div className="mt-1.5 font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
                {d.mttrMinutes > 0 ? `${d.mttrMinutes}m` : '0m (Clean)'}
              </div>
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Diff Signature & Downstream Impact
            </div>
            <div className="p-3 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-900 text-slate-100 font-mono text-xs overflow-x-auto">
              {d.diffSnippet}
            </div>
            <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                Downstream Impact:
              </span>{' '}
              {d.downstreamImpact}
            </p>
          </div>

          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
              Post-Mortem Execution Timeline
            </div>
            <div className="space-y-3 border-l-2 border-slate-200 dark:border-[#1F2937] ml-2 pl-4">
              {d.timeline.map((ev, idx) => (
                <div key={idx} className="relative">
                  <span
                    className={`absolute -left-[23px] top-1 w-3 h-3 rounded-full border-2 border-white dark:border-[#111827] ${
                      ev.status === 'error'
                        ? 'bg-red-500'
                        : ev.status === 'warn'
                          ? 'bg-amber-500'
                          : ev.status === 'ok'
                            ? 'bg-emerald-500'
                            : 'bg-blue-500'
                    }`}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {ev.stage}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {ev.timestamp.replace('T', ' ').slice(0, 19)}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    {ev.detail}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                    Actor: {ev.actor}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19] flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs">
            {d.ingestedToMemory ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                <CheckCircle2 className="w-4 h-4" />
                Ingested into Agent Memory Vault
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                Not yet consolidated into procedural memory
              </span>
            )}
          </div>
          {!d.ingestedToMemory && (
            <button
              onClick={() => ingestDeploymentToMemory(d.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0078D4] hover:bg-[#106EBE] text-white transition-colors"
            >
              <Brain className="w-3.5 h-3.5" />
              Ingest to Memory
            </button>
          )}
          {d.ingestedToMemory && (
            <span className="inline-flex items-center gap-1 text-xs font-mono text-slate-400">
              <ShieldAlert className="w-3.5 h-3.5" />
              Protected
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
