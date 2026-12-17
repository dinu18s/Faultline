export type ViewId =
  | 'command-center'
  | 'simulator'
  | 'topology'
  | 'memory-vault'
  | 'deployments'
  | 'architecture';

export type AgentRunMode = 'Read-Only' | 'Review Gate' | 'Autonomous Canary';

export type ChangeCategory = 'Infra' | 'DB Migration' | 'Config' | 'App Code';

export type DeploymentStatus =
  | 'Blocked'
  | 'Canary Approved'
  | 'Passed'
  | 'Rolled Back';

export type RiskBand = 'Low' | 'Elevated' | 'Critical';

export interface TimelineEvent {
  stage: 'Commit' | 'Build' | 'Infra Plan' | 'Canary' | 'Alert' | 'Rollback' | 'Memory Learned' | 'Pre-Flight Gate' | 'Production';
  timestamp: string;
  actor: string;
  detail: string;
  status: 'ok' | 'warn' | 'error' | 'info';
}

export interface DeploymentRecord {
  id: string;
  incidentId?: string;
  timestamp: string;
  branch: string;
  commitSha: string;
  author: string;
  team: string;
  changeType: ChangeCategory;
  targetService: string;
  diffSummary: string;
  diffSnippet: string;
  predictedRisk: number;
  actualOutcome: 'Clean' | 'Degraded' | 'Outage' | 'Prevented';
  status: DeploymentStatus;
  downstreamImpact: string;
  mttrMinutes: number;
  rootCauseLink?: string;
  ingestedToMemory: boolean;
  timeline: TimelineEvent[];
}

export interface EpisodicMemory {
  id: string;
  deployId: string;
  incidentId: string;
  title: string;
  service: string;
  changeType: ChangeCategory;
  commitSha: string;
  timestamp: string;
  keywords: string[];
  filesPattern: string[];
  rootCause: string;
  downstreamImpact: string;
  affectedServices: string[];
  mttrMinutes: number;
  resolution: string;
  severity: 'Critical' | 'High' | 'Medium';
  pinned: boolean;
  source: 'Seeded' | 'Learned' | 'Manual';
}

export interface ConsolidatedPattern {
  id: string;
  signature: string;
  description: string;
  changeType: ChangeCategory;
  keywords: string[];
  targetNodes: string[];
  occurrenceCount: number;
  confidence: number; // 0-100
  avgMttrMinutes: number;
  linkedEpisodicIds: string[];
  pinned: boolean;
}

export interface ProceduralRule {
  id: string;
  name: string;
  conditionSummary: string;
  triggerKeywords: string[];
  targetNodes: string[];
  action: 'Block' | 'Require Canary' | 'Advisory';
  riskWeightBoost: number; // Added weight when matched
  mitigationChecklist: string[];
  rollbackCommand: string;
  retentionTtl: '90 days' | 'Permanent';
  enabled: boolean;
  pinned: boolean;
  createdFromId?: string;
}

export interface GraphNode {
  id: string;
  label: string;
  kind: 'infra' | 'service';
  tier: number; // 0 = Edge/Gateway, 1 = Core Services, 2 = Workers/Events, 3 = Data/Infra
  x: number;
  y: number;
  slaTarget: string;
  criticality: 'Tier-0' | 'Tier-1' | 'Tier-2';
  baseFailureProb: number; // 0-100
  guardrails: string[];
  description: string;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  protocol: string;
  latencyBudgetMs: number;
  failureAmplification: number; // 1.0 - 2.0
  description: string;
}

export interface SimulatorPreset {
  id: string;
  name: string;
  subtitle: string;
  branch: string;
  author: string;
  changeType: ChangeCategory;
  targetNodeId: string;
  files: string[];
  diff: string;
}

export interface RiskBreakdown {
  patternMatch: number; // 0-35
  blastRadius: number; // 0-25
  historicalMttr: number; // 0-15
  infraSensitivity: number; // 0-15
  recentChurn: number; // 0-10
}

export interface MatchedMemoryCitation {
  episodicId: string;
  deployId: string;
  incidentId: string;
  title: string;
  similarityScore: number; // 0-100
  mttrMinutes: number;
  rootCause: string;
  downstreamImpact: string;
  matchedTokens: string[];
}

export interface MatchedPatternInfo {
  patternId: string;
  signature: string;
  confidence: number;
  occurrenceCount: number;
}

export interface MatchedRuleInfo {
  ruleId: string;
  name: string;
  action: 'Block' | 'Require Canary' | 'Advisory';
  riskWeightBoost: number;
}

export interface BlastRadiusResult {
  originNodeId: string;
  impactedNodeIds: string[];
  impactedEdgeIds: string[];
  maxDepth: number;
  affectedSlas: string[];
  estimatedCustomerImpact: string;
}

export interface PreFlightAnalysisResult {
  runId: string;
  timestamp: string;
  latencyMs: number;
  engineMode: 'Demo Mode (Local Engine)' | 'Live Foundry API';
  parsedChange: {
    files: string[];
    resources: string[];
    blastTags: string[];
    changeCategory: ChangeCategory;
    inferredOriginNodeId: string;
    tokens: string[];
  };
  riskScore: number; // 0-100
  riskBand: RiskBand;
  recommendedGate: 'Pass' | 'Canary 5%' | 'Block';
  breakdown: RiskBreakdown;
  memoryMatchConfidence: number; // 0-100
  citations: MatchedMemoryCitation[];
  matchedPatterns: MatchedPatternInfo[];
  triggeredRules: MatchedRuleInfo[];
  blastRadius: BlastRadiusResult;
  mitigationChecklist: string[];
  patchOrRollbackCommand: string;
  summaryVerdict: string;
  governanceDecision?: 'Blocked' | 'Canary 5%' | 'Overridden';
  governanceReason?: string;
  productionOutcome?: 'Succeeded' | 'Failed';
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action:
    | 'BLOCK_DEPLOY'
    | 'CANARY_APPROVED'
    | 'OVERRIDE_APPROVE'
    | 'MEMORY_ADDED'
    | 'MEMORY_EDITED'
    | 'MEMORY_DELETED'
    | 'RULE_TOGGLED'
    | 'OUTCOME_FEEDBACK'
    | 'MODE_CHANGED'
    | 'DEMO_RESET';
  targetId: string;
  summary: string;
  justification: string;
}

export interface AccuracyTrendPoint {
  week: string;
  memoryCount: number;
  failureRatePct: number;
  predictionPrecisionPct: number;
  outagesPrevented: number;
}
