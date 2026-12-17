import { useEffect, useState } from 'react';
import {
  AlertOctagon,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Database,
  FileCode2,
  GitPullRequest,
  Network,
  Play,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { Card, ChangeTypeBadge, InfoTooltip, RiskScorePill } from '../components/Badge';
import { GRAPH_NODES, SIMULATOR_PRESETS } from '../data/seedData';
import { executePreflightAnalysis } from '../engine/foundryAdapter';
import { useAegis } from '../state/AegisContext';
import { SimulatorPreset } from '../types/aegis';

const TRACE_STEPS = [
  { id: 1, title: 'Change Parser', subtitle: 'Extracting files, resources & blast tags' },
  { id: 2, title: 'Memory Retrieval', subtitle: 'Extract -> Consolidate -> Semantic Match' },
  { id: 3, title: 'Blast-Radius Traversal', subtitle: 'Walking service dependency graph & SLAs' },
  { id: 4, title: 'Pre-Flight Verdict', subtitle: 'Scoring risk & evaluating governance gate' },
];

export function PreFlightSimulatorView() {
  const {
    knowledgeBase,
    activeSimulation,
    setActiveSimulation,
    simulatorInput,
    setSimulatorInput,
    preferLiveApi,
    runMode,
    setRunMode,
    recordGovernanceDecision,
    recordProductionOutcome,
    openDeploymentInspector,
    setActiveView,
    updateLatencySample,
  } = useAegis();

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [traceStep, setTraceStep] = useState<number>(4);
  const [overrideOpen, setOverrideOpen] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  const selectPreset = (preset: SimulatorPreset) => {
    setSimulatorInput({
      presetId: preset.id,
      branch: preset.branch,
      author: preset.author,
      diff: preset.diff,
      files: preset.files,
    });
    setFeedbackBanner(null);
    setOverrideOpen(false);
  };

  const runAnalysis = async () => {
    setIsAnalyzing(true);
    setTraceStep(1);
    setFeedbackBanner(null);
    setOverrideOpen(false);

    const matchedPreset = SIMULATOR_PRESETS.find((p) => p.id === simulatorInput.presetId);
    const useHints = matchedPreset && matchedPreset.diff.trim() === simulatorInput.diff.trim();

    // Animate 4-stage reasoning trace cleanly
    setTimeout(() => setTraceStep(2), 260);
    setTimeout(() => setTraceStep(3), 560);

    const resultPromise = executePreflightAnalysis(
      {
        diff: simulatorInput.diff,
        files: useHints ? matchedPreset.files : undefined,
        changeTypeHint: useHints ? matchedPreset.changeType : undefined,
        targetNodeHint: useHints ? matchedPreset.targetNodeId : undefined,
        branch: simulatorInput.branch,
        author: simulatorInput.author,
      },
      knowledgeBase,
      preferLiveApi
    );

    setTimeout(async () => {
      const res = await resultPromise;
      setTraceStep(4);
      setActiveSimulation(res);
      updateLatencySample(res.latencyMs);
      setIsAnalyzing(false);
    }, 880);
  };

  // Keep traceStep at 4 when simulation already exists
  useEffect(() => {
    if (activeSimulation && !isAnalyzing) {
      setTraceStep(4);
    }
  }, [activeSimulation, isAnalyzing]);

  const handleCopyCommand = () => {
    if (!activeSimulation) return;
    navigator.clipboard?.writeText(activeSimulation.patchOrRollbackCommand);
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 1800);
  };

  const handleOutcome = (outcome: 'Succeeded' | 'Failed') => {
    recordProductionOutcome(outcome);
    if (outcome === 'Failed') {
      setFeedbackBanner(
        'Failure ingested! Added new Episodic Memory, Consolidated Pattern & Procedural Rule to the Vault. Re-run "Analyze Before Production" to observe the adapted Risk Score.'
      );
    } else {
      setFeedbackBanner(
        'Production success recorded in the Audit Trail and baseline precision telemetry.'
      );
    }
  };

  const originNode = activeSimulation
    ? GRAPH_NODES.find((n) => n.id === activeSimulation.parsedChange.inferredOriginNodeId)
    : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Pre-Flight Risk Simulator
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Test any PR diff, Terraform plan, Bicep template, or YAML config against persistent memory before production.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono px-2.5 py-1 rounded-md border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300">
            Gate Mode: <strong className="text-[#0078D4] dark:text-[#60A5FA]">{runMode}</strong>
          </span>
        </div>
      </div>

      {/* 4 One-Click Preset Scenario Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {SIMULATOR_PRESETS.map((preset) => {
          const isSelected = simulatorInput.presetId === preset.id;
          return (
            <button
              key={preset.id}
              onClick={() => selectPreset(preset)}
              className={`text-left p-3.5 rounded-xl border transition-all ${
                isSelected
                  ? 'border-[#0078D4] bg-[#0078D4]/8 dark:bg-[#0078D4]/15 shadow-sm'
                  : 'border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-[#162033]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <ChangeTypeBadge type={preset.changeType} />
                {isSelected && (
                  <span className="text-[10px] font-mono font-semibold text-[#0078D4] dark:text-[#60A5FA]">
                    ACTIVE
                  </span>
                )}
              </div>
              <div className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                {preset.name}
              </div>
              <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {preset.subtitle}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Diff Editor + Analyze Trigger */}
        <Card className="xl:col-span-5 p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileCode2 className="w-4 h-4 text-[#3B82F6]" />
              <span className="text-sm font-semibold text-slate-900 dark:text-white">
                Candidate Change Diff / IaC Snippet
              </span>
            </div>
            <span className="font-mono text-[11px] text-slate-400">TF / Bicep / YAML / SQL</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-slate-400 mb-1">
                Branch
              </label>
              <input
                value={simulatorInput.branch}
                onChange={(e) =>
                  setSimulatorInput((prev) => ({ ...prev, branch: e.target.value }))
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19] font-mono text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#0078D4]"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-slate-400 mb-1">
                Author
              </label>
              <input
                value={simulatorInput.author}
                onChange={(e) =>
                  setSimulatorInput((prev) => ({ ...prev, author: e.target.value }))
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19] font-mono text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#0078D4]"
              />
            </div>
          </div>

          <textarea
            aria-label="Git diff or infrastructure snippet"
            value={simulatorInput.diff}
            onChange={(e) =>
              setSimulatorInput((prev) => ({
                ...prev,
                presetId: 'custom',
                diff: e.target.value,
              }))
            }
            rows={15}
            spellCheck={false}
            className="w-full flex-1 p-3 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed focus:outline-none focus:border-[#0078D4] resize-y"
          />

          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Vault: <strong className="font-mono">{knowledgeBase.episodicMemories.length}</strong>{' '}
              incidents ·{' '}
              <strong className="font-mono">
                {knowledgeBase.proceduralRules.filter((r) => r.enabled).length}
              </strong>{' '}
              active rules
            </span>
            <button
              onClick={runAnalysis}
              disabled={isAnalyzing || !simulatorInput.diff.trim()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0078D4] hover:bg-[#106EBE] disabled:opacity-50 text-white text-sm font-semibold shadow-sm transition-colors"
            >
              <Play className="w-4 h-4 fill-current" />
              {isAnalyzing ? 'Analyzing Memory...' : 'Analyze Before Production'}
            </button>
          </div>
        </Card>

        {/* Right: 4-Step Reasoning Trace + Verdict & Governance Gate */}
        <div className="xl:col-span-7 space-y-4">
          {/* 4-Step Animated Trace Bar */}
          <Card className="p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                4-Stage Agent Reasoning Trace
              </span>
              {activeSimulation && !isAnalyzing && (
                <span className="font-mono text-[11px] text-slate-400">
                  Run {activeSimulation.runId} · {activeSimulation.latencyMs}ms ·{' '}
                  {activeSimulation.engineMode}
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              {TRACE_STEPS.map((st) => {
                const done = !isAnalyzing && activeSimulation ? true : traceStep > st.id;
                const active = isAnalyzing && traceStep === st.id;
                return (
                  <div
                    key={st.id}
                    className={`p-2.5 rounded-lg border transition-all duration-300 ${
                      active
                        ? 'border-[#0078D4] bg-[#0078D4]/12 dark:bg-[#0078D4]/20'
                        : done
                          ? 'border-emerald-500/30 bg-emerald-500/8'
                          : 'border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19] opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-bold text-slate-500 dark:text-slate-400">
                        STEP 0{st.id}
                      </span>
                      {active ? (
                        <span className="w-2 h-2 rounded-full bg-[#3B82F6] animate-ping" />
                      ) : done ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      ) : null}
                    </div>
                    <div className="mt-1 text-xs font-semibold text-slate-900 dark:text-white">
                      {st.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
                      {st.subtitle}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {activeSimulation && !isAnalyzing && (
            <>
              {/* Verdict Header + Weighted Risk Breakdown */}
              <Card className="p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-[#1F2937]">
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-16 h-16 rounded-2xl flex flex-col items-center justify-center border-2 shrink-0 ${
                        activeSimulation.riskBand === 'Critical'
                          ? 'border-red-500/40 bg-red-500/10 text-red-500'
                          : activeSimulation.riskBand === 'Elevated'
                            ? 'border-amber-500/40 bg-amber-500/10 text-amber-500'
                            : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500'
                      }`}
                    >
                      <span className="font-mono text-2xl font-bold leading-none">
                        {activeSimulation.riskScore}
                      </span>
                      <span className="font-mono text-[10px] uppercase mt-0.5">/ 100</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          Gate Verdict: {activeSimulation.recommendedGate}
                        </span>
                        <RiskScorePill score={activeSimulation.riskScore} />
                        <ChangeTypeBadge type={activeSimulation.parsedChange.changeCategory} />
                      </div>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {activeSimulation.summaryVerdict}
                      </p>
                    </div>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Memory Confidence
                    </div>
                    <div className="font-mono text-lg font-bold text-[#0078D4] dark:text-[#60A5FA]">
                      {activeSimulation.memoryMatchConfidence}%
                    </div>
                  </div>
                </div>

                {/* Transparent 5-Factor Breakdown */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center">
                      Transparent Weighted Risk Breakdown
                      <InfoTooltip text="Sum of Pattern Match (0-35), Blast Radius (0-25), Historical MTTR (0-15), Infra Sensitivity (0-15), and Recent Churn (0-10)." />
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">
                      Origin: {originNode?.label ?? activeSimulation.parsedChange.inferredOriginNodeId}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    {[
                      { label: 'Pattern Match', val: activeSimulation.breakdown.patternMatch, max: 35 },
                      { label: 'Blast Radius', val: activeSimulation.breakdown.blastRadius, max: 25 },
                      { label: 'Hist. MTTR', val: activeSimulation.breakdown.historicalMttr, max: 15 },
                      { label: 'Infra Sens.', val: activeSimulation.breakdown.infraSensitivity, max: 15 },
                      { label: 'Recent Churn', val: activeSimulation.breakdown.recentChurn, max: 10 },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="p-2.5 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19]"
                      >
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {item.label}
                        </div>
                        <div className="mt-1 font-mono text-sm font-bold text-slate-900 dark:text-white">
                          {item.val}
                          <span className="text-[11px] font-normal text-slate-400">
                            /{item.max}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              item.val / item.max > 0.65
                                ? 'bg-red-500'
                                : item.val / item.max > 0.35
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.min(100, (item.val / item.max) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Parsed Tokens & Blast Radius Summary */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  <div className="p-3 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19]">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <Database className="w-3.5 h-3.5 text-[#3B82F6]" />
                      Parsed Files & Blast Tags
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {activeSimulation.parsedChange.files.map((f) => (
                        <span
                          key={f}
                          className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-200/70 dark:bg-[#1F2937] text-slate-700 dark:text-slate-200"
                        >
                          {f}
                        </span>
                      ))}
                      {activeSimulation.parsedChange.blastTags.map((t) => (
                        <span
                          key={t}
                          className="font-mono text-[11px] px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="p-3 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19]">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Network className="w-3.5 h-3.5 text-amber-500" />
                        Downstream Blast Radius ({activeSimulation.blastRadius.impactedNodeIds.length} nodes)
                      </span>
                      <button
                        onClick={() => setActiveView('topology')}
                        className="text-[11px] font-semibold text-[#0078D4] dark:text-[#60A5FA] hover:underline"
                      >
                        Inspect Graph →
                      </button>
                    </div>
                    <div className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                      {activeSimulation.blastRadius.estimatedCustomerImpact}
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {activeSimulation.blastRadius.affectedSlas.slice(0, 4).map((s) => (
                        <span
                          key={s}
                          className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>

              {/* Historical Evidence Citations + Mitigation Playbook */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Card className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Historical Evidence Citations ({activeSimulation.citations.length})
                    </h3>
                    {activeSimulation.triggeredRules.length > 0 && (
                      <span className="font-mono text-[11px] text-amber-500">
                        {activeSimulation.triggeredRules.length} rule(s) triggered
                      </span>
                    )}
                  </div>

                  {activeSimulation.citations.length === 0 ? (
                    <div className="p-4 rounded-lg border border-dashed border-slate-200 dark:border-[#1F2937] text-xs text-slate-500 dark:text-slate-400">
                      No matching failure incidents found in the Memory Vault for this signature.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {activeSimulation.citations.map((cit) => (
                        <div
                          key={cit.episodicId}
                          className="p-3 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <button
                                onClick={() => openDeploymentInspector(cit.deployId)}
                                className="font-mono text-xs font-bold text-[#0078D4] dark:text-[#60A5FA] hover:underline"
                              >
                                {cit.deployId}
                              </button>
                              <button
                                onClick={() => openDeploymentInspector(cit.incidentId)}
                                className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-red-500/15 text-red-500 hover:underline"
                              >
                                {cit.incidentId}
                              </button>
                            </div>
                            <span className="font-mono text-[11px] font-semibold text-amber-500">
                              {cit.similarityScore}% match · {cit.mttrMinutes}m MTTR
                            </span>
                          </div>
                          <div className="mt-1 text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {cit.title}
                          </div>
                          <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                            {cit.rootCause}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>

                <Card className="p-4 space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Actionable Mitigation Playbook
                  </h3>
                  <ul className="space-y-2">
                    {activeSimulation.mitigationChecklist.map((item, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-200"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="pt-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        Ready-to-Copy Patch / Rollback Command
                      </span>
                      <button
                        onClick={handleCopyCommand}
                        className="inline-flex items-center gap-1 text-[11px] font-mono text-[#0078D4] dark:text-[#60A5FA] hover:underline"
                      >
                        {copiedCmd ? (
                          <>
                            <Check className="w-3 h-3" /> Copied
                          </>
                        ) : (
                          <>
                            <ClipboardCopy className="w-3 h-3" /> Copy
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="p-2.5 rounded-lg bg-slate-950 text-emerald-400 font-mono text-[11px] overflow-x-auto border border-slate-800">
                      {activeSimulation.patchOrRollbackCommand}
                    </pre>
                  </div>
                </Card>
              </div>

              {/* Governed Action Controls + Closed-Loop Feedback */}
              <Card className="p-4 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#0078D4]" />
                      Human-in-the-Loop Governance Gate
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Every decision is cryptographically attributed and written to the immutable Audit Log.
                    </p>
                  </div>

                  {runMode === 'Read-Only' && (
                    <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg border border-amber-500/30 bg-amber-500/10 text-xs text-amber-600 dark:text-amber-400">
                      <span>Read-Only Advisory Mode</span>
                      <button
                        onClick={() => setRunMode('Review Gate')}
                        className="font-semibold underline"
                      >
                        Enable Review Gate
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    onClick={() =>
                      recordGovernanceDecision(
                        'Blocked',
                        `Blocked via Pre-Flight Gate (${activeSimulation.riskScore}/100) citing ${activeSimulation.citations[0]?.incidentId ?? 'structural blast radius'}.`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors"
                  >
                    <AlertOctagon className="w-3.5 h-3.5" />
                    Block Deployment
                  </button>

                  <button
                    onClick={() =>
                      recordGovernanceDecision(
                        'Canary 5%',
                        `Routed to 5% Canary ring with automated rollback guardrails.`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-semibold transition-colors"
                  >
                    <GitPullRequest className="w-3.5 h-3.5" />
                    Deploy to 5% Canary
                  </button>

                  <button
                    onClick={() => setOverrideOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-[#162033] text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
                  >
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                    Override & Approve
                  </button>

                  {activeSimulation.governanceDecision && (
                    <span className="ml-auto font-mono text-xs px-2.5 py-1 rounded-md bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                      Logged: {activeSimulation.governanceDecision}
                    </span>
                  )}
                </div>

                {overrideOpen && (
                  <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/5 space-y-2">
                    <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Mandatory Override Justification (Logged to Entra Governance Audit Trail)
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        value={overrideReason}
                        onChange={(e) => setOverrideReason(e.target.value)}
                        placeholder="e.g., Hotfix ticket INC-902 approved by VP Eng with dual-read flag enabled"
                        className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-[#1F2937] bg-white dark:bg-[#0B0F19] text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0078D4]"
                      />
                      <button
                        disabled={!overrideReason.trim()}
                        onClick={() => {
                          recordGovernanceDecision('Overridden', overrideReason.trim());
                          setOverrideOpen(false);
                          setOverrideReason('');
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-[#0078D4] disabled:opacity-40 text-white text-xs font-semibold"
                      >
                        Confirm Override
                      </button>
                    </div>
                  </div>
                )}

                {/* Closed-Loop Production Outcome Feedback */}
                <div className="pt-3 border-t border-slate-200 dark:border-[#1F2937] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <Sparkles className="w-4 h-4 text-[#3B82F6] shrink-0" />
                    <span>
                      <strong>Closed-Loop Memory Feedback:</strong> Mark actual production outcome to train the Vault.
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleOutcome('Succeeded')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-semibold transition-colors"
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      Outcome: Succeeded
                    </button>
                    <button
                      onClick={() => handleOutcome('Failed')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 text-xs font-semibold transition-colors"
                    >
                      <ThumbsDown className="w-3.5 h-3.5" />
                      Outcome: Failed (Learn)
                    </button>
                  </div>
                </div>

                {feedbackBanner && (
                  <div className="p-3 rounded-lg border border-[#0078D4]/30 bg-[#0078D4]/10 text-xs text-slate-800 dark:text-slate-100 flex items-center justify-between gap-3">
                    <span>{feedbackBanner}</span>
                    <button
                      onClick={runAnalysis}
                      className="shrink-0 px-2.5 py-1 rounded bg-[#0078D4] text-white font-semibold"
                    >
                      Re-Analyze Now
                    </button>
                  </div>
                )}
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
