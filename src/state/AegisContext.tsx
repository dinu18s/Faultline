import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  BASE_ACCURACY_TREND,
  GRAPH_EDGES,
  GRAPH_NODES,
  INITIAL_AUDIT_LOGS,
  INITIAL_CONSOLIDATED_PATTERNS,
  INITIAL_DEPLOYMENTS,
  INITIAL_EPISODIC_MEMORIES,
  INITIAL_PROCEDURAL_RULES,
  SIMULATOR_PRESETS,
} from '../data/seedData';
import {
  KnowledgeBase,
  TeachFailureInput,
  analyzePreFlight,
  synthesizeMemoryFromFailure,
} from '../engine/riskEngine';
import {
  AccuracyTrendPoint,
  AgentRunMode,
  AuditLogEntry,
  ConsolidatedPattern,
  DeploymentRecord,
  EpisodicMemory,
  PreFlightAnalysisResult,
  ProceduralRule,
  ViewId,
} from '../types/aegis';

const STORAGE_KEY = 'aegisdeploy_state_v1';

interface PersistedState {
  theme: 'dark' | 'light';
  runMode: AgentRunMode;
  episodicMemories: EpisodicMemory[];
  consolidatedPatterns: ConsolidatedPattern[];
  proceduralRules: ProceduralRule[];
  deployments: DeploymentRecord[];
  auditLogs: AuditLogEntry[];
  extraOutagesPrevented: number;
  avgLatencyMs: number;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (
        Array.isArray(parsed.episodicMemories) &&
        Array.isArray(parsed.consolidatedPatterns) &&
        Array.isArray(parsed.proceduralRules) &&
        Array.isArray(parsed.deployments) &&
        Array.isArray(parsed.auditLogs)
      ) {
        return {
          theme: parsed.theme === 'light' ? 'light' : 'dark',
          runMode: parsed.runMode ?? 'Review Gate',
          episodicMemories: parsed.episodicMemories,
          consolidatedPatterns: parsed.consolidatedPatterns,
          proceduralRules: parsed.proceduralRules,
          deployments: parsed.deployments,
          auditLogs: parsed.auditLogs,
          extraOutagesPrevented: parsed.extraOutagesPrevented ?? 0,
          avgLatencyMs: parsed.avgLatencyMs ?? 38,
        };
      }
    }
  } catch {
    // ignore corrupted storage
  }

  return {
    theme: 'dark',
    runMode: 'Review Gate',
    episodicMemories: INITIAL_EPISODIC_MEMORIES,
    consolidatedPatterns: INITIAL_CONSOLIDATED_PATTERNS,
    proceduralRules: INITIAL_PROCEDURAL_RULES,
    deployments: INITIAL_DEPLOYMENTS,
    auditLogs: INITIAL_AUDIT_LOGS,
    extraOutagesPrevented: 0,
    avgLatencyMs: 38,
  };
}

interface AegisContextValue {
  activeView: ViewId;
  setActiveView: (view: ViewId) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  runMode: AgentRunMode;
  setRunMode: (mode: AgentRunMode) => void;
  preferLiveApi: boolean;
  setPreferLiveApi: (v: boolean) => void;

  episodicMemories: EpisodicMemory[];
  consolidatedPatterns: ConsolidatedPattern[];
  proceduralRules: ProceduralRule[];
  deployments: DeploymentRecord[];
  auditLogs: AuditLogEntry[];
  knowledgeBase: KnowledgeBase;

  activeSimulation: PreFlightAnalysisResult | null;
  setActiveSimulation: (res: PreFlightAnalysisResult | null) => void;
  simulatorInput: {
    presetId: string;
    branch: string;
    author: string;
    diff: string;
    files: string[];
  };
  setSimulatorInput: React.Dispatch<
    React.SetStateAction<{
      presetId: string;
      branch: string;
      author: string;
      diff: string;
      files: string[];
    }>
  >;

  inspectedDeployment: DeploymentRecord | null;
  openDeploymentInspector: (deployIdOrIncidentId: string) => void;
  closeDeploymentInspector: () => void;

  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (v: boolean) => void;

  metrics: {
    outagesPrevented: number;
    downtimeAvoidedMins: number;
    meanPrecisionPct: number;
    activeMemoryPatterns: number;
    avgCheckLatencyMs: number;
  };
  accuracyTrend: AccuracyTrendPoint[];

  // Actions
  teachFailure: (input: TeachFailureInput) => {
    episodic: EpisodicMemory;
    pattern: ConsolidatedPattern;
    rule: ProceduralRule;
  };
  updateEpisodicMemory: (id: string, patch: Partial<EpisodicMemory>) => void;
  deleteEpisodicMemory: (id: string) => void;
  togglePinEpisodic: (id: string) => void;

  updatePattern: (id: string, patch: Partial<ConsolidatedPattern>) => void;
  deletePattern: (id: string) => void;
  togglePinPattern: (id: string) => void;

  toggleRuleEnabled: (id: string) => void;
  updateRule: (id: string, patch: Partial<ProceduralRule>) => void;
  deleteRule: (id: string) => void;
  togglePinRule: (id: string) => void;

  recordGovernanceDecision: (
    decision: 'Blocked' | 'Canary 5%' | 'Overridden',
    reason: string
  ) => void;
  recordProductionOutcome: (outcome: 'Succeeded' | 'Failed') => void;
  ingestDeploymentToMemory: (deployId: string) => void;
  updateLatencySample: (ms: number) => void;
  resetDemo: () => void;
}

const AegisContext = createContext<AegisContextValue | null>(null);

export function AegisProvider({ children }: { children: React.ReactNode }) {
  const [persisted, setPersisted] = useState<PersistedState>(loadInitialState);
  const [activeView, setActiveView] = useState<ViewId>('command-center');
  const [preferLiveApi, setPreferLiveApi] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [inspectedDeployment, setInspectedDeployment] = useState<DeploymentRecord | null>(null);

  const defaultPreset = SIMULATOR_PRESETS[0];
  const [simulatorInput, setSimulatorInput] = useState({
    presetId: defaultPreset.id,
    branch: defaultPreset.branch,
    author: defaultPreset.author,
    diff: defaultPreset.diff,
    files: defaultPreset.files,
  });

  const [activeSimulation, setActiveSimulation] = useState<PreFlightAnalysisResult | null>(() =>
    analyzePreFlight(
      {
        diff: defaultPreset.diff,
        files: defaultPreset.files,
        changeTypeHint: defaultPreset.changeType,
        targetNodeHint: defaultPreset.targetNodeId,
        branch: defaultPreset.branch,
        author: defaultPreset.author,
      },
      {
        episodicMemories: persisted.episodicMemories,
        consolidatedPatterns: persisted.consolidatedPatterns,
        proceduralRules: persisted.proceduralRules,
        deployments: persisted.deployments,
        nodes: GRAPH_NODES,
        edges: GRAPH_EDGES,
      }
    )
  );

  // Sync dark/light class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (persisted.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [persisted.theme]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      // ignore quota errors
    }
  }, [persisted]);

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const knowledgeBase = useMemo<KnowledgeBase>(
    () => ({
      episodicMemories: persisted.episodicMemories,
      consolidatedPatterns: persisted.consolidatedPatterns,
      proceduralRules: persisted.proceduralRules,
      deployments: persisted.deployments,
      nodes: GRAPH_NODES,
      edges: GRAPH_EDGES,
    }),
    [
      persisted.episodicMemories,
      persisted.consolidatedPatterns,
      persisted.proceduralRules,
      persisted.deployments,
    ]
  );

  const appendAudit = (
    prev: PersistedState,
    entry: Omit<AuditLogEntry, 'id' | 'timestamp'>
  ): AuditLogEntry[] => {
    const nextEntry: AuditLogEntry = {
      ...entry,
      id: `AUD-${909 + prev.auditLogs.length}`,
      timestamp: new Date().toISOString(),
    };
    return [nextEntry, ...prev.auditLogs];
  };

  const toggleTheme = () => {
    setPersisted((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const setRunMode = (mode: AgentRunMode) => {
    setPersisted((prev) => ({
      ...prev,
      runMode: mode,
      auditLogs: appendAudit(prev, {
        actor: 'Current Operator',
        role: 'Platform Admin',
        action: 'MODE_CHANGED',
        targetId: 'AEGIS-GATE',
        summary: `Switched Agent Run Mode to ${mode}`,
        justification: `Operator updated pre-flight enforcement posture to ${mode}.`,
      }),
    }));
  };

  const teachFailure = (input: TeachFailureInput) => {
    const created = synthesizeMemoryFromFailure(
      input,
      GRAPH_NODES,
      persisted.episodicMemories.length,
      persisted.consolidatedPatterns.length,
      persisted.proceduralRules.length
    );

    setPersisted((prev) => ({
      ...prev,
      episodicMemories: [created.episodic, ...prev.episodicMemories],
      consolidatedPatterns: [created.pattern, ...prev.consolidatedPatterns],
      proceduralRules: [created.rule, ...prev.proceduralRules],
      auditLogs: appendAudit(prev, {
        actor: 'Operator (Live Teach)',
        role: 'SRE / Platform Engineer',
        action: 'MEMORY_ADDED',
        targetId: created.episodic.id,
        summary: `Taught failure "${created.episodic.title}" & synthesized ${created.rule.id}`,
        justification: `Root cause: ${created.episodic.rootCause}`,
      }),
    }));

    return created;
  };

  const updateEpisodicMemory = (id: string, patch: Partial<EpisodicMemory>) => {
    setPersisted((prev) => ({
      ...prev,
      episodicMemories: prev.episodicMemories.map((m) =>
        m.id === id ? { ...m, ...patch } : m
      ),
      auditLogs: appendAudit(prev, {
        actor: 'Operator',
        role: 'Memory Steward',
        action: 'MEMORY_EDITED',
        targetId: id,
        summary: `Updated episodic memory ${id}`,
        justification: patch.title ? `Title/details updated: ${patch.title}` : 'Edited metadata or keywords.',
      }),
    }));
  };

  const deleteEpisodicMemory = (id: string) => {
    setPersisted((prev) => ({
      ...prev,
      episodicMemories: prev.episodicMemories.filter((m) => m.id !== id),
      auditLogs: appendAudit(prev, {
        actor: 'Operator',
        role: 'Memory Steward',
        action: 'MEMORY_DELETED',
        targetId: id,
        summary: `Removed episodic memory ${id}`,
        justification: 'Deleted from Memory Vault via operator governance action.',
      }),
    }));
  };

  const togglePinEpisodic = (id: string) => {
    setPersisted((prev) => ({
      ...prev,
      episodicMemories: prev.episodicMemories.map((m) =>
        m.id === id ? { ...m, pinned: !m.pinned } : m
      ),
    }));
  };

  const updatePattern = (id: string, patch: Partial<ConsolidatedPattern>) => {
    setPersisted((prev) => ({
      ...prev,
      consolidatedPatterns: prev.consolidatedPatterns.map((p) =>
        p.id === id ? { ...p, ...patch } : p
      ),
      auditLogs: appendAudit(prev, {
        actor: 'Operator',
        role: 'Memory Steward',
        action: 'MEMORY_EDITED',
        targetId: id,
        summary: `Edited consolidated pattern ${id}`,
        justification: 'Updated pattern signature or confidence weight.',
      }),
    }));
  };

  const deletePattern = (id: string) => {
    setPersisted((prev) => ({
      ...prev,
      consolidatedPatterns: prev.consolidatedPatterns.filter((p) => p.id !== id),
      auditLogs: appendAudit(prev, {
        actor: 'Operator',
        role: 'Memory Steward',
        action: 'MEMORY_DELETED',
        targetId: id,
        summary: `Deleted consolidated pattern ${id}`,
        justification: 'Pattern retired from active vault.',
      }),
    }));
  };

  const togglePinPattern = (id: string) => {
    setPersisted((prev) => ({
      ...prev,
      consolidatedPatterns: prev.consolidatedPatterns.map((p) =>
        p.id === id ? { ...p, pinned: !p.pinned } : p
      ),
    }));
  };

  const toggleRuleEnabled = (id: string) => {
    setPersisted((prev) => {
      const target = prev.proceduralRules.find((r) => r.id === id);
      const nextState = target ? !target.enabled : true;
      return {
        ...prev,
        proceduralRules: prev.proceduralRules.map((r) =>
          r.id === id ? { ...r, enabled: nextState } : r
        ),
        auditLogs: appendAudit(prev, {
          actor: 'Operator',
          role: 'Governance Admin',
          action: 'RULE_TOGGLED',
          targetId: id,
          summary: `${nextState ? 'Enabled' : 'Disabled'} procedural rule ${id}`,
          justification: target ? `Rule "${target.name}" toggled ${nextState ? 'ON' : 'OFF'}.` : 'Rule toggled.',
        }),
      };
    });
  };

  const updateRule = (id: string, patch: Partial<ProceduralRule>) => {
    setPersisted((prev) => ({
      ...prev,
      proceduralRules: prev.proceduralRules.map((r) =>
        r.id === id ? { ...r, ...patch } : r
      ),
      auditLogs: appendAudit(prev, {
        actor: 'Operator',
        role: 'Governance Admin',
        action: 'MEMORY_EDITED',
        targetId: id,
        summary: `Updated procedural rule ${id}`,
        justification: 'Modified rule thresholds or TTL retention policy.',
      }),
    }));
  };

  const deleteRule = (id: string) => {
    setPersisted((prev) => ({
      ...prev,
      proceduralRules: prev.proceduralRules.filter((r) => r.id !== id),
      auditLogs: appendAudit(prev, {
        actor: 'Operator',
        role: 'Governance Admin',
        action: 'MEMORY_DELETED',
        targetId: id,
        summary: `Deleted procedural rule ${id}`,
        justification: 'Rule removed from procedural memory.',
      }),
    }));
  };

  const togglePinRule = (id: string) => {
    setPersisted((prev) => ({
      ...prev,
      proceduralRules: prev.proceduralRules.map((r) =>
        r.id === id ? { ...r, pinned: !r.pinned } : r
      ),
    }));
  };

  const recordGovernanceDecision = (
    decision: 'Blocked' | 'Canary 5%' | 'Overridden',
    reason: string
  ) => {
    if (!activeSimulation) return;
    const node = GRAPH_NODES.find(
      (n) => n.id === activeSimulation.parsedChange.inferredOriginNodeId
    );
    const deployNum = 1049 + persisted.deployments.length - INITIAL_DEPLOYMENTS.length;
    const deployId = `DEP-${deployNum}`;

    const status =
      decision === 'Blocked'
        ? 'Blocked'
        : decision === 'Canary 5%'
          ? 'Canary Approved'
          : 'Passed';

    const newDeploy: DeploymentRecord = {
      id: deployId,
      timestamp: new Date().toISOString(),
      branch: simulatorInput.branch || 'feature/preflight-sim',
      commitSha: Math.random().toString(16).slice(2, 9),
      author: simulatorInput.author || 'Operator',
      team: 'Simulation Gate',
      changeType: activeSimulation.parsedChange.changeCategory,
      targetService: node?.label ?? 'Checkout',
      diffSummary:
        activeSimulation.parsedChange.files[0] +
        ` (${activeSimulation.parsedChange.blastTags.join(', ')})`,
      diffSnippet: simulatorInput.diff.slice(0, 140),
      predictedRisk: activeSimulation.riskScore,
      actualOutcome: decision === 'Blocked' ? 'Prevented' : 'Clean',
      status,
      downstreamImpact: activeSimulation.blastRadius.estimatedCustomerImpact,
      mttrMinutes: 0,
      rootCauseLink: activeSimulation.citations[0]?.incidentId,
      ingestedToMemory: false,
      timeline: [
        {
          stage: 'Commit',
          timestamp: new Date().toISOString(),
          actor: simulatorInput.author || 'Operator',
          detail: `Submitted diff on ${simulatorInput.branch}`,
          status: 'info',
        },
        {
          stage: 'Pre-Flight Gate',
          timestamp: new Date().toISOString(),
          actor: 'AegisDeploy',
          detail: `Risk Score ${activeSimulation.riskScore}/100 (${activeSimulation.riskBand})`,
          status: decision === 'Blocked' ? 'error' : decision === 'Canary 5%' ? 'warn' : 'ok',
        },
        {
          stage: decision === 'Canary 5%' ? 'Canary' : 'Production',
          timestamp: new Date().toISOString(),
          actor: `Gate (${persisted.runMode})`,
          detail: `Decision: ${decision} — ${reason}`,
          status: decision === 'Blocked' ? 'ok' : 'info',
        },
      ],
    };

    const actionType: AuditLogEntry['action'] =
      decision === 'Blocked'
        ? 'BLOCK_DEPLOY'
        : decision === 'Canary 5%'
          ? 'CANARY_APPROVED'
          : 'OVERRIDE_APPROVE';

    setActiveSimulation({
      ...activeSimulation,
      governanceDecision: decision,
      governanceReason: reason,
    });

    setPersisted((prev) => ({
      ...prev,
      deployments: [newDeploy, ...prev.deployments],
      extraOutagesPrevented:
        decision === 'Blocked' && activeSimulation.riskScore >= 55
          ? prev.extraOutagesPrevented + 1
          : prev.extraOutagesPrevented,
      auditLogs: appendAudit(prev, {
        actor: 'Current Operator',
        role: `${persisted.runMode} Approver`,
        action: actionType,
        targetId: deployId,
        summary: `${decision} ${simulatorInput.branch} (Risk ${activeSimulation.riskScore}/100)`,
        justification: reason,
      }),
    }));
  };

  const recordProductionOutcome = (outcome: 'Succeeded' | 'Failed') => {
    if (!activeSimulation) return;
    const node = GRAPH_NODES.find(
      (n) => n.id === activeSimulation.parsedChange.inferredOriginNodeId
    );
    setActiveSimulation({
      ...activeSimulation,
      productionOutcome: outcome,
    });

    if (outcome === 'Failed') {
      const created = synthesizeMemoryFromFailure(
        {
          title: `Prod regression on ${node?.label ?? 'Service'} (${simulatorInput.branch})`,
          service: node?.label ?? 'Checkout',
          changeType: activeSimulation.parsedChange.changeCategory,
          keywords: activeSimulation.parsedChange.tokens.slice(0, 6).join(', '),
          rootCause: `Closed-loop outcome feedback from ${activeSimulation.runId}: ${activeSimulation.parsedChange.blastTags.join(', ')} caused production degradation.`,
          downstreamImpact: activeSimulation.blastRadius.estimatedCustomerImpact,
          mttrMinutes: 28,
          resolution: activeSimulation.mitigationChecklist[0] ?? 'Rollback & apply pre-flight guardrail',
          severity: activeSimulation.riskScore >= 65 ? 'Critical' : 'High',
          filesPattern: activeSimulation.parsedChange.files.join(', '),
        },
        GRAPH_NODES,
        persisted.episodicMemories.length,
        persisted.consolidatedPatterns.length,
        persisted.proceduralRules.length
      );

      setPersisted((prev) => ({
        ...prev,
        episodicMemories: [created.episodic, ...prev.episodicMemories],
        consolidatedPatterns: [created.pattern, ...prev.consolidatedPatterns],
        proceduralRules: [created.rule, ...prev.proceduralRules],
        auditLogs: appendAudit(prev, {
          actor: 'Closed-Loop Feedback',
          role: 'Azure Monitor Hook',
          action: 'OUTCOME_FEEDBACK',
          targetId: created.episodic.id,
          summary: `Production FAILED on ${activeSimulation.runId} -> Learned ${created.episodic.id} & ${created.rule.id}`,
          justification: `Automatically consolidated new failure signature for ${node?.label ?? 'service'}.`,
        }),
      }));
    } else {
      setPersisted((prev) => ({
        ...prev,
        auditLogs: appendAudit(prev, {
          actor: 'Closed-Loop Feedback',
          role: 'Azure Monitor Hook',
          action: 'OUTCOME_FEEDBACK',
          targetId: activeSimulation.runId,
          summary: `Production SUCCEEDED on ${activeSimulation.runId} (Score ${activeSimulation.riskScore}/100)`,
          justification: 'Verified clean rollout telemetry; reinforced precision baseline.',
        }),
      }));
    }
  };

  const ingestDeploymentToMemory = (deployId: string) => {
    const dep = persisted.deployments.find((d) => d.id === deployId);
    if (!dep || dep.ingestedToMemory) return;

    const created = synthesizeMemoryFromFailure(
      {
        title: `${dep.targetService}: ${dep.diffSummary}`,
        service: dep.targetService,
        changeType: dep.changeType,
        keywords: `${dep.targetService.toLowerCase()}, ${dep.diffSnippet}`,
        rootCause: dep.diffSummary,
        downstreamImpact: dep.downstreamImpact,
        mttrMinutes: dep.mttrMinutes || 20,
        resolution: `Enforce pre-flight gate on ${dep.targetService} (${dep.changeType})`,
        severity: dep.predictedRisk >= 70 ? 'Critical' : 'High',
      },
      GRAPH_NODES,
      persisted.episodicMemories.length,
      persisted.consolidatedPatterns.length,
      persisted.proceduralRules.length
    );

    setPersisted((prev) => ({
      ...prev,
      deployments: prev.deployments.map((d) =>
        d.id === deployId ? { ...d, ingestedToMemory: true } : d
      ),
      episodicMemories: [created.episodic, ...prev.episodicMemories],
      consolidatedPatterns: [created.pattern, ...prev.consolidatedPatterns],
      proceduralRules: [created.rule, ...prev.proceduralRules],
      auditLogs: appendAudit(prev, {
        actor: 'Operator',
        role: 'Post-Mortem Ingestion',
        action: 'MEMORY_ADDED',
        targetId: dep.id,
        summary: `Ingested ${dep.id} into Memory Vault as ${created.episodic.id}`,
        justification: `Converted historical deployment record into active procedural rule ${created.rule.id}.`,
      }),
    }));
  };

  const updateLatencySample = (ms: number) => {
    setPersisted((prev) => ({
      ...prev,
      avgLatencyMs: Math.round((prev.avgLatencyMs * 3 + ms) / 4),
    }));
  };

  const openDeploymentInspector = (deployIdOrIncidentId: string) => {
    const match = persisted.deployments.find(
      (d) =>
        d.id === deployIdOrIncidentId ||
        d.incidentId === deployIdOrIncidentId ||
        d.rootCauseLink === deployIdOrIncidentId
    );
    if (match) {
      setInspectedDeployment(match);
    }
  };

  const closeDeploymentInspector = () => setInspectedDeployment(null);

  const resetDemo = () => {
    const fresh: PersistedState = {
      theme: persisted.theme,
      runMode: 'Review Gate',
      episodicMemories: INITIAL_EPISODIC_MEMORIES,
      consolidatedPatterns: INITIAL_CONSOLIDATED_PATTERNS,
      proceduralRules: INITIAL_PROCEDURAL_RULES,
      deployments: INITIAL_DEPLOYMENTS,
      auditLogs: [
        {
          id: 'AUD-RESET',
          timestamp: new Date().toISOString(),
          actor: 'Operator',
          role: 'Demo Controller',
          action: 'DEMO_RESET',
          targetId: 'WORKSPACE',
          summary: 'Reset AegisDeploy state to baseline seeded dataset',
          justification: 'Restored initial episodic memories, patterns, rules, and deployments.',
        },
        ...INITIAL_AUDIT_LOGS,
      ],
      extraOutagesPrevented: 0,
      avgLatencyMs: 38,
    };
    setPersisted(fresh);
    const p0 = SIMULATOR_PRESETS[0];
    setSimulatorInput({
      presetId: p0.id,
      branch: p0.branch,
      author: p0.author,
      diff: p0.diff,
      files: p0.files,
    });
    setActiveSimulation(
      analyzePreFlight(
        {
          diff: p0.diff,
          files: p0.files,
          changeTypeHint: p0.changeType,
          targetNodeHint: p0.targetNodeId,
          branch: p0.branch,
          author: p0.author,
        },
        {
          episodicMemories: INITIAL_EPISODIC_MEMORIES,
          consolidatedPatterns: INITIAL_CONSOLIDATED_PATTERNS,
          proceduralRules: INITIAL_PROCEDURAL_RULES,
          deployments: INITIAL_DEPLOYMENTS,
          nodes: GRAPH_NODES,
          edges: GRAPH_EDGES,
        }
      )
    );
  };

  const metrics = useMemo(() => {
    const blockedCount = persisted.deployments.filter(
      (d) => d.status === 'Blocked' || d.actualOutcome === 'Prevented'
    ).length;
    const outagesPrevented = blockedCount + persisted.extraOutagesPrevented;
    const downtimeAvoidedMins = outagesPrevented * 38;
    const enabledRules = persisted.proceduralRules.filter((r) => r.enabled).length;
    const activeMemoryPatterns =
      persisted.episodicMemories.length +
      persisted.consolidatedPatterns.length +
      enabledRules;

    // Precision scales realistically with active memories & rules
    const basePrecision = 89.2;
    const learnedBonus = Math.min(8.4, (persisted.episodicMemories.length - 4) * 0.6 + enabledRules * 0.45);
    const meanPrecisionPct = Number((basePrecision + Math.max(0, learnedBonus)).toFixed(1));

    return {
      outagesPrevented,
      downtimeAvoidedMins,
      meanPrecisionPct,
      activeMemoryPatterns,
      avgCheckLatencyMs: persisted.avgLatencyMs,
    };
  }, [persisted]);

  const accuracyTrend = useMemo<AccuracyTrendPoint[]>(() => {
    const base = [...BASE_ACCURACY_TREND];
    const latest = base[base.length - 1];
    base[base.length - 1] = {
      ...latest,
      memoryCount: persisted.episodicMemories.length + persisted.consolidatedPatterns.length,
      predictionPrecisionPct: metrics.meanPrecisionPct,
      outagesPrevented: metrics.outagesPrevented,
    };
    return base;
  }, [persisted.episodicMemories.length, persisted.consolidatedPatterns.length, metrics]);

  return (
    <AegisContext.Provider
      value={{
        activeView,
        setActiveView,
        theme: persisted.theme,
        toggleTheme,
        runMode: persisted.runMode,
        setRunMode,
        preferLiveApi,
        setPreferLiveApi,
        episodicMemories: persisted.episodicMemories,
        consolidatedPatterns: persisted.consolidatedPatterns,
        proceduralRules: persisted.proceduralRules,
        deployments: persisted.deployments,
        auditLogs: persisted.auditLogs,
        knowledgeBase,
        activeSimulation,
        setActiveSimulation,
        simulatorInput,
        setSimulatorInput,
        inspectedDeployment,
        openDeploymentInspector,
        closeDeploymentInspector,
        commandPaletteOpen,
        setCommandPaletteOpen,
        metrics,
        accuracyTrend,
        teachFailure,
        updateEpisodicMemory,
        deleteEpisodicMemory,
        togglePinEpisodic,
        updatePattern,
        deletePattern,
        togglePinPattern,
        toggleRuleEnabled,
        updateRule,
        deleteRule,
        togglePinRule,
        recordGovernanceDecision,
        recordProductionOutcome,
        ingestDeploymentToMemory,
        updateLatencySample,
        resetDemo,
      }}
    >
      {children}
    </AegisContext.Provider>
  );
}

export function useAegis() {
  const ctx = useContext(AegisContext);
  if (!ctx) {
    throw new Error('useAegis must be used within AegisProvider');
  }
  return ctx;
}
