import {
  BlastRadiusResult,
  ChangeCategory,
  ConsolidatedPattern,
  DeploymentRecord,
  EpisodicMemory,
  GraphEdge,
  GraphNode,
  MatchedMemoryCitation,
  MatchedPatternInfo,
  MatchedRuleInfo,
  PreFlightAnalysisResult,
  ProceduralRule,
  RiskBand,
  RiskBreakdown,
} from '../types/aegis';

export interface AnalyzeInput {
  diff: string;
  files?: string[];
  changeTypeHint?: ChangeCategory;
  targetNodeHint?: string;
  branch?: string;
  author?: string;
  engineMode?: 'Demo Mode (Local Engine)' | 'Live Foundry API';
}

export interface KnowledgeBase {
  episodicMemories: EpisodicMemory[];
  consolidatedPatterns: ConsolidatedPattern[];
  proceduralRules: ProceduralRule[];
  deployments: DeploymentRecord[];
  nodes: GraphNode[];
  edges: GraphEdge[];
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'into', 'are', 'was',
  'were', 'have', 'has', 'had', 'not', 'but', 'all', 'can', 'will', 'set',
  'get', 'true', 'false', 'null', 'const', 'export', 'return', 'function',
  'string', 'number', 'resource', 'module', 'name', 'value', 'diff', 'git',
]);

export function tokenize(text: string): string[] {
  const normalized = text
    .toLowerCase()
    .replace(/[`'"(){}[\],;]/g, ' ')
    .replace(/\s+/g, ' ');

  const rawWords = normalized.split(/[^a-z0-9_.:/-]+/).filter(Boolean);
  const tokens = new Set<string>();

  for (const w of rawWords) {
    if (w.length >= 2 && !STOP_WORDS.has(w)) {
      tokens.add(w);
    }
    // Split compound identifiers like request_timeout_ms or session:v2
    const parts = w.split(/[_.:/-]+/).filter((p) => p.length >= 2 && !STOP_WORDS.has(p));
    for (const p of parts) {
      tokens.add(p);
    }
  }

  return Array.from(tokens);
}

function isLowRiskDocsOrCssOnly(files: string[], diff: string): boolean {
  const hasCodeOrInfraFiles = files.some((f) =>
    /\.(tf|bicep|sql|yaml|yml|ini|avsc|ts|tsx|js|go|py|cs)$/i.test(f) &&
    !/\.css$/i.test(f) &&
    !/\.md$/i.test(f)
  );
  if (files.length > 0 && !hasCodeOrInfraFiles) {
    const allSafe = files.every((f) => /\.(md|txt|css|scss|svg|png|json)$/i.test(f));
    if (allSafe && !/max_connections|timeout|redis|alter table|pgbouncer|key_vault/i.test(diff)) {
      return true;
    }
  }
  const hasInfraSignal =
    /max_connections|pgbouncer|default_pool_size|pool_mode|request_timeout|timeout_ms|max_retries|redis|session:v2|key_prefix|alter table|lock_timeout|hpa|stabilizationwindowseconds|oomkill|key_vault|signing|jwt|avro|terraform|bicep|helm/i.test(
      diff
    );
  return !hasInfraSignal && /\.(md|css)/i.test(diff) && files.length === 0;
}

export function parseChangeSnippet(input: AnalyzeInput, nodes: GraphNode[]) {
  const diff = input.diff || '';
  const extractedFiles = new Set<string>(input.files ?? []);

  const fileMatches = diff.matchAll(/^(?:\+\+\+\s+b\/|---\s+a\/)([^\s]+)/gm);
  for (const m of fileMatches) {
    if (m[1] && m[1] !== '/dev/null') {
      extractedFiles.add(m[1].trim());
    }
  }
  const files = Array.from(extractedFiles);

  const resources = new Set<string>();
  const resourceMatches = diff.matchAll(/resource\s+"([^"]+)"\s+"([^"]+)"/g);
  for (const m of resourceMatches) {
    resources.add(`${m[1]}.${m[2]}`);
  }
  const clusterMatches = diff.matchAll(/(?:cluster|service|server_id|vault|deployment)[:=]\s*([^\s,\n]+)/gi);
  for (const m of clusterMatches) {
    resources.add(m[1].replace(/['"]/g, ''));
  }

  const lowerAll = `${files.join(' ')} ${diff}`.toLowerCase();
  const safeStaticOnly = isLowRiskDocsOrCssOnly(files, diff);

  // Infer change category
  let changeCategory: ChangeCategory = input.changeTypeHint ?? 'App Code';
  if (!input.changeTypeHint) {
    if (
      files.some((f) => /\.sql$/i.test(f) || /migrations\//i.test(f)) ||
      /\b(alter table|create index|add column|lock_timeout|migration)\b/i.test(lowerAll)
    ) {
      changeCategory = 'DB Migration';
    } else if (
      files.some((f) => /\.(tf|bicep)$/i.test(f) || /helm\/|infra\//i.test(f)) ||
      /\b(azurerm_|max_connections|terraform|bicep|helm|hpa|stabilizationwindowseconds|key_vault)\b/i.test(
        lowerAll
      )
    ) {
      changeCategory = 'Infra';
    } else if (
      files.some((f) => /\.(yaml|yml|ini|conf|env)$/i.test(f) || /config\//i.test(f)) ||
      /\b(request_timeout|timeout_ms|max_retries|pool_mode|routes:|cache-policy)\b/i.test(lowerAll)
    ) {
      changeCategory = 'Config';
    } else {
      changeCategory = 'App Code';
    }
  }

  // Extract blast tags
  const blastTags: string[] = [];
  if (/max_connections|pgbouncer|default_pool_size|pool_mode|pool_size/.test(lowerAll)) {
    blastTags.push('connection-pool-budget');
  }
  if (/request_timeout|timeout_ms|max_retries|backoff|gateway/.test(lowerAll)) {
    blastTags.push('retry-amplification');
  }
  if (/redis|session:v2|key_prefix|ttl_seconds|jitter|invalidate_legacy/.test(lowerAll)) {
    blastTags.push('cache-stampede');
  }
  if (/alter table|not null|lock_timeout|add column|drop column/.test(lowerAll)) {
    blastTags.push('ddl-table-lock');
  }
  if (/cpu|limits|hpa|stabilizationwindowseconds|oomkill|memory/.test(lowerAll)) {
    blastTags.push('pod-autoscaling');
  }
  if (/key_vault|keyvault|jwt|signing|rotation|secret/.test(lowerAll)) {
    blastTags.push('auth-secret-rotation');
  }
  if (/avro|schema|order_events|service bus|dead-letter/.test(lowerAll)) {
    blastTags.push('event-contract');
  }
  if (safeStaticOnly) {
    blastTags.push('non-runtime-ui-docs');
  } else if (blastTags.length === 0) {
    blastTags.push('runtime-change');
  }

  // Infer origin node via token matching
  const tokens = tokenize(`${files.join(' ')} ${diff}`);
  let bestNodeId = input.targetNodeHint || 'checkout';
  let bestNodeScore = -1;

  const nodeKeywordHints: Record<string, string[]> = {
    pgbouncer: ['pgbouncer', 'default_pool_size', 'pool_mode', 'max_client_conn', 'max_connections'],
    'azure-sql': ['azure_sql', 'postgresql', 'alter', 'table', 'orders', 'invoices', 'migration', 'sql', 'lock_timeout'],
    'api-gateway': ['gateway', 'envoy', 'routes', 'request_timeout_ms', 'ingress', 'apim'],
    'redis-cache': ['redis', 'cache', 'session', 'ttl', 'jitter', 'key_prefix'],
    'auth-api': ['auth', 'jwt', 'oidc', 'entra', 'jwks', 'token'],
    checkout: ['checkout', 'cart', 'payment', 'retry-policy'],
    'billing-worker': ['billing', 'invoice', 'ledger', 'settlement'],
    'order-events': ['order-events', 'avro', 'service_bus', 'order_placed', 'topic'],
    'key-vault': ['keyvault', 'key_vault', 'rotation', 'signing', 'certificate'],
    'aks-cluster': ['aks', 'helm', 'hpa', 'stabilizationwindowseconds', 'nodepool', 'kubectl'],
    'notification-service': ['notification', 'email', 'webhook', 'runbook', 'css', 'badge'],
  };

  for (const node of nodes) {
    const hints = nodeKeywordHints[node.id] ?? [];
    let score = 0;
    for (const h of hints) {
      if (lowerAll.includes(h)) score += 3;
    }
    if (lowerAll.includes(node.label.toLowerCase())) score += 4;
    if (score > bestNodeScore) {
      bestNodeScore = score;
      bestNodeId = node.id;
    }
  }

  if (safeStaticOnly) {
    bestNodeId = 'notification-service';
  }

  return {
    files,
    resources: Array.from(resources),
    blastTags,
    changeCategory,
    inferredOriginNodeId: bestNodeId,
    tokens,
    safeStaticOnly,
    lowerAll,
  };
}

function computeCorpusIdf(kb: KnowledgeBase): Map<string, number> {
  const docs: string[][] = [];
  for (const m of kb.episodicMemories) {
    docs.push(tokenize(`${m.title} ${m.service} ${m.keywords.join(' ')} ${m.rootCause} ${m.filesPattern.join(' ')}`));
  }
  for (const p of kb.consolidatedPatterns) {
    docs.push(tokenize(`${p.signature} ${p.keywords.join(' ')} ${p.description}`));
  }
  const df = new Map<string, number>();
  for (const d of docs) {
    const uniq = new Set(d);
    for (const t of uniq) {
      df.set(t, (df.get(t) ?? 0) + 1);
    }
  }
  const total = Math.max(docs.length, 1);
  const idf = new Map<string, number>();
  for (const [term, count] of df.entries()) {
    idf.set(term, Math.log((total + 1) / (count + 1)) + 1);
  }
  return idf;
}

function computeWeightedOverlap(
  queryTokens: Set<string>,
  queryText: string,
  targetKeywords: string[],
  targetFullText: string,
  idf: Map<string, number>
): { score: number; matchedTokens: string[] } {
  const matched = new Set<string>();
  let numerator = 0;
  let denominator = 0;

  // Exact keyword phrase checks get strong IDF-weighted boost
  for (const kw of targetKeywords) {
    const kLower = kw.toLowerCase();
    const w = (idf.get(kLower) ?? 1.8) * 1.6;
    denominator += w;
    if (queryText.includes(kLower)) {
      numerator += w * 1.15;
      matched.add(kw);
    } else {
      const subTokens = tokenize(kLower);
      const hits = subTokens.filter((st) => queryTokens.has(st));
      if (hits.length > 0 && hits.length === subTokens.length) {
        numerator += w * 0.85;
        matched.add(kw);
      }
    }
  }

  const targetTokens = tokenize(targetFullText);
  for (const tt of targetTokens) {
    const w = idf.get(tt) ?? 1.1;
    denominator += w * 0.35;
    if (queryTokens.has(tt)) {
      numerator += w * 0.35;
      matched.add(tt);
    }
  }

  if (denominator <= 0) return { score: 0, matchedTokens: [] };
  const raw = Math.min(1, numerator / (denominator * 0.42));
  return {
    score: Math.round(raw * 100),
    matchedTokens: Array.from(matched).slice(0, 6),
  };
}

export function computeBlastRadius(
  originNodeId: string,
  nodes: GraphNode[],
  edges: GraphEdge[],
  safeStaticOnly: boolean
): BlastRadiusResult {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const origin = nodeMap.get(originNodeId);

  if (safeStaticOnly || !origin) {
    return {
      originNodeId,
      impactedNodeIds: [originNodeId],
      impactedEdgeIds: [],
      maxDepth: 0,
      affectedSlas: origin ? [`${origin.label} (${origin.slaTarget})`] : [],
      estimatedCustomerImpact: 'None — non-runtime documentation/UI styling only.',
    };
  }

  const visited = new Map<string, number>([[originNodeId, 0]]);
  const impactedEdges = new Set<string>();
  const queue: Array<{ id: string; depth: number }> = [{ id: originNodeId, depth: 0 }];
  const maxAllowedDepth = origin.kind === 'infra' || origin.id === 'api-gateway' ? 2 : 2;

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current.depth >= maxAllowedDepth) continue;

    const currNode = nodeMap.get(current.id);
    if (!currNode) continue;

    for (const edge of edges) {
      let nextId: string | null = null;

      // Failure at an infra/data dependency propagates upstream to callers (reverse edge)
      if (edge.target === current.id && (currNode.kind === 'infra' || current.depth > 0)) {
        nextId = edge.source;
      }
      // Failure at a gateway/service/orchestrator also cascades downstream along high-amplification call paths
      if (edge.source === current.id && (currNode.id === 'api-gateway' || currNode.id === 'pgbouncer' || currNode.id === 'aks-cluster' || currNode.id === 'checkout' || currNode.id === 'order-events')) {
        if (edge.failureAmplification >= 1.4 || current.depth === 0) {
          nextId = edge.target;
        }
      }

      if (nextId && nextId !== originNodeId) {
        impactedEdges.add(edge.id);
        const nextDepth = current.depth + 1;
        const prevDepth = visited.get(nextId);
        if (prevDepth === undefined || nextDepth < prevDepth) {
          visited.set(nextId, nextDepth);
          queue.push({ id: nextId, depth: nextDepth });
        }
      }
    }
  }

  const impactedNodeIds = Array.from(visited.keys());
  const maxDepth = Math.max(0, ...Array.from(visited.values()));
  const affectedSlas = impactedNodeIds
    .map((id) => nodeMap.get(id))
    .filter((n): n is GraphNode => Boolean(n))
    .filter((n) => n.criticality === 'Tier-0' || n.criticality === 'Tier-1')
    .map((n) => `${n.label} (${n.slaTarget})`);

  const tier0Count = impactedNodeIds.filter((id) => nodeMap.get(id)?.criticality === 'Tier-0').length;
  const estimatedCustomerImpact =
    tier0Count >= 3
      ? `High — ${tier0Count} Tier-0 revenue/auth paths exposed (~18–25% peak traffic at risk)`
      : tier0Count >= 1
        ? `Moderate — ${tier0Count} Tier-0 path(s) exposed across ${impactedNodeIds.length} nodes`
        : `Low — isolated to ${impactedNodeIds.length} non-critical component(s)`;

  return {
    originNodeId,
    impactedNodeIds,
    impactedEdgeIds: Array.from(impactedEdges),
    maxDepth,
    affectedSlas,
    estimatedCustomerImpact,
  };
}

export function analyzePreFlight(input: AnalyzeInput, kb: KnowledgeBase): PreFlightAnalysisResult {
  const start = performance.now();
  const parsed = parseChangeSnippet(input, kb.nodes);
  const queryTokenSet = new Set(parsed.tokens);
  const idf = computeCorpusIdf(kb);

  // 1. Score Episodic Memories
  const citations: MatchedMemoryCitation[] = [];
  let hasDirectSafeFileFailureMatch = false;
  for (const mem of kb.episodicMemories) {
    const { score, matchedTokens } = computeWeightedOverlap(
      queryTokenSet,
      parsed.lowerAll,
      mem.keywords,
      `${mem.title} ${mem.service} ${mem.rootCause} ${mem.filesPattern.join(' ')}`,
      idf
    );

    // Boost if file pattern matches directly
    let adjustedScore = score;
    if (
      parsed.files.some((pf) =>
        mem.filesPattern.some((mf) => pf.toLowerCase().includes(mf.toLowerCase()) || mf.toLowerCase().includes(pf.toLowerCase()))
      )
    ) {
      adjustedScore = Math.min(99, adjustedScore + 18);
    }
    if (mem.changeType === parsed.changeCategory && adjustedScore > 20) {
      adjustedScore = Math.min(99, adjustedScore + 6);
    }
    if (mem.source !== 'Seeded' && adjustedScore >= 32) {
      hasDirectSafeFileFailureMatch = true;
    }
    if (parsed.safeStaticOnly && mem.source === 'Seeded') {
      adjustedScore = Math.min(adjustedScore, 6);
    }

    if (adjustedScore >= 24) {
      citations.push({
        episodicId: mem.id,
        deployId: mem.deployId,
        incidentId: mem.incidentId,
        title: mem.title,
        similarityScore: adjustedScore,
        mttrMinutes: mem.mttrMinutes,
        rootCause: mem.rootCause,
        downstreamImpact: mem.downstreamImpact,
        matchedTokens,
      });
    }
  }
  citations.sort((a, b) => b.similarityScore - a.similarityScore);
  const topCitations = citations.slice(0, 4);
  const effectiveSafeStatic = parsed.safeStaticOnly && !hasDirectSafeFileFailureMatch;

  // 2. Score Consolidated Patterns
  const matchedPatterns: MatchedPatternInfo[] = [];
  for (const pat of kb.consolidatedPatterns) {
    const { score } = computeWeightedOverlap(
      queryTokenSet,
      parsed.lowerAll,
      pat.keywords,
      `${pat.signature} ${pat.description}`,
      idf
    );
    const adjusted = effectiveSafeStatic ? 0 : score;
    if (adjusted >= 28) {
      matchedPatterns.push({
        patternId: pat.id,
        signature: pat.signature,
        confidence: Math.min(99, Math.round((adjusted * 0.55) + (pat.confidence * 0.45))),
        occurrenceCount: pat.occurrenceCount,
      });
    }
  }
  matchedPatterns.sort((a, b) => b.confidence - a.confidence);

  // 3. Evaluate Enabled Procedural Rules
  const triggeredRules: MatchedRuleInfo[] = [];
  const checklistSet = new Set<string>();
  let preferredRollback = '';

  for (const rule of kb.proceduralRules) {
    if (!rule.enabled || effectiveSafeStatic) continue;
    const { score } = computeWeightedOverlap(
      queryTokenSet,
      parsed.lowerAll,
      rule.triggerKeywords,
      `${rule.name} ${rule.conditionSummary}`,
      idf
    );
    const nodeMatch = rule.targetNodes.includes(parsed.inferredOriginNodeId);
    if (score >= 30 || (nodeMatch && score >= 18)) {
      triggeredRules.push({
        ruleId: rule.id,
        name: rule.name,
        action: rule.action,
        riskWeightBoost: rule.riskWeightBoost,
      });
      for (const item of rule.mitigationChecklist) {
        checklistSet.add(item);
      }
      if (!preferredRollback) {
        preferredRollback = rule.rollbackCommand;
      }
    }
  }

  // Mitigation awareness: if diff explicitly sets safe guardrails, reduce pattern weight slightly
  const hasMitigationGuard =
    /cache_dual_read\s*=\s*true|jitter_enabled:\s*true|set\s+lock_timeout|concurrently/i.test(
      parsed.lowerAll
    );

  // 4. Compute Blast Radius
  const blastRadius = computeBlastRadius(
    parsed.inferredOriginNodeId,
    kb.nodes,
    kb.edges,
    effectiveSafeStatic
  );

  // 5. Transparent Weighted Breakdown (0-100)
  const topSim = topCitations[0]?.similarityScore ?? 0;
  const topPatConf = matchedPatterns[0]?.confidence ?? 0;
  const ruleBoost = triggeredRules.reduce((acc, r) => acc + r.riskWeightBoost, 0);

  let patternMatch = Math.min(
    35,
    Math.round((topSim * 0.24) + (topPatConf * 0.11) + Math.min(12, ruleBoost * 0.55))
  );
  if (hasMitigationGuard) {
    patternMatch = Math.max(4, Math.round(patternMatch * 0.55));
  }
  if (effectiveSafeStatic) {
    patternMatch = 1;
  }

  const nodeMap = new Map(kb.nodes.map((n) => [n.id, n]));
  const tier0Impacted = blastRadius.impactedNodeIds.filter(
    (id) => nodeMap.get(id)?.criticality === 'Tier-0'
  ).length;
  const blastRadiusScore = effectiveSafeStatic
    ? 2
    : Math.min(25, Math.round(blastRadius.impactedNodeIds.length * 2.5 + tier0Impacted * 2.6));

  const avgMttr =
    topCitations.length > 0
      ? topCitations.reduce((sum, c) => sum + c.mttrMinutes, 0) / topCitations.length
      : 0;
  const historicalMttr = effectiveSafeStatic
    ? 0
    : Math.min(15, Math.round((avgMttr / 48) * 15));

  const categoryBase: Record<ChangeCategory, number> = {
    Infra: 12,
    'DB Migration': 13,
    Config: 9,
    'App Code': 5,
  };
  const originNode = nodeMap.get(parsed.inferredOriginNodeId);
  const originCritBonus = originNode?.criticality === 'Tier-0' ? 3 : originNode?.criticality === 'Tier-1' ? 1 : 0;
  const infraSensitivity = effectiveSafeStatic
    ? 2
    : Math.min(15, categoryBase[parsed.changeCategory] + originCritBonus);

  // Recent churn computed dynamically from deployment records touching same service or changeType
  const recentRelated = kb.deployments.filter(
    (d) =>
      d.targetService.toLowerCase() === (originNode?.label.toLowerCase() ?? '') ||
      (d.changeType === parsed.changeCategory && d.actualOutcome !== 'Clean')
  );
  const recentChurn = effectiveSafeStatic
    ? 2
    : Math.min(10, 2 + Math.min(8, recentRelated.length * 2));

  const breakdown: RiskBreakdown = {
    patternMatch,
    blastRadius: blastRadiusScore,
    historicalMttr,
    infraSensitivity,
    recentChurn,
  };

  let riskScore =
    breakdown.patternMatch +
    breakdown.blastRadius +
    breakdown.historicalMttr +
    breakdown.infraSensitivity +
    breakdown.recentChurn;

  if (effectiveSafeStatic) {
    riskScore = Math.min(12, Math.max(4, riskScore));
  } else {
    riskScore = Math.min(99, Math.max(5, riskScore));
  }

  const riskBand: RiskBand =
    riskScore >= 70 ? 'Critical' : riskScore >= 35 ? 'Elevated' : 'Low';

  const hasBlockRule = triggeredRules.some((r) => r.action === 'Block');
  const recommendedGate: 'Pass' | 'Canary 5%' | 'Block' =
    riskScore >= 70 || (hasBlockRule && riskScore >= 60)
      ? 'Block'
      : riskScore >= 35 || triggeredRules.length > 0
        ? 'Canary 5%'
        : 'Pass';

  const memoryMatchConfidence =
    topCitations.length > 0
      ? Math.min(98, Math.round(topCitations[0].similarityScore * 0.7 + (topPatConf || topCitations[0].similarityScore) * 0.3))
      : effectiveSafeStatic
        ? 94
        : 38;

  if (checklistSet.size === 0) {
    if (effectiveSafeStatic) {
      checklistSet.add('Verify CSS/Markdown lint passes in CI');
      checklistSet.add('Confirm zero runtime config or infra files modified');
    } else {
      checklistSet.add(`Validate ${originNode?.label ?? 'target service'} telemetry baseline before rollout`);
      checklistSet.add('Confirm automated rollback trigger on P99 latency > +25%');
    }
  }

  if (!preferredRollback) {
    preferredRollback = effectiveSafeStatic
      ? 'git revert HEAD --no-edit # Safe static asset rollback'
      : `kubectl rollout undo deployment/${parsed.inferredOriginNodeId} -n core-prod`;
  }

  const summaryVerdict = effectiveSafeStatic
    ? `Low-risk static/UI change (${riskScore}/100). Zero historical outage signatures matched; safe for automated promotion.`
    : topCitations.length > 0
      ? `High-confidence match (${memoryMatchConfidence}%) to ${topCitations[0].incidentId} (${topCitations[0].deployId}). Blast radius spans ${blastRadius.impactedNodeIds.length} nodes including ${tier0Impacted} Tier-0 services.`
      : `Novel ${parsed.changeCategory} change targeting ${originNode?.label ?? parsed.inferredOriginNodeId}. No exact outage match in memory; routed by structural blast-radius weight.`;

  const elapsed = Math.max(18, Math.round(performance.now() - start + 34));

  return {
    runId: `PRE-${Math.floor(1000 + Math.random() * 9000)}`,
    timestamp: new Date().toISOString(),
    latencyMs: elapsed,
    engineMode: input.engineMode ?? 'Demo Mode (Local Engine)',
    parsedChange: {
      files: parsed.files.length > 0 ? parsed.files : [`${parsed.inferredOriginNodeId}/change.diff`],
      resources: parsed.resources,
      blastTags: parsed.blastTags,
      changeCategory: parsed.changeCategory,
      inferredOriginNodeId: parsed.inferredOriginNodeId,
      tokens: parsed.tokens.slice(0, 14),
    },
    riskScore,
    riskBand,
    recommendedGate,
    breakdown,
    memoryMatchConfidence,
    citations: topCitations,
    matchedPatterns: matchedPatterns.slice(0, 3),
    triggeredRules,
    blastRadius,
    mitigationChecklist: Array.from(checklistSet).slice(0, 5),
    patchOrRollbackCommand: preferredRollback,
    summaryVerdict,
  };
}

export interface TeachFailureInput {
  title: string;
  service: string;
  changeType: ChangeCategory;
  keywords: string;
  rootCause: string;
  downstreamImpact: string;
  mttrMinutes: number;
  resolution: string;
  severity: 'Critical' | 'High' | 'Medium';
  filesPattern?: string;
}

export function synthesizeMemoryFromFailure(
  input: TeachFailureInput,
  nodes: GraphNode[],
  existingEpisodicCount: number,
  existingPatternCount: number,
  existingRuleCount: number
): {
  episodic: EpisodicMemory;
  pattern: ConsolidatedPattern;
  rule: ProceduralRule;
} {
  const cleanKeywords = input.keywords
    .split(',')
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);
  const derivedTokens = tokenize(`${input.title} ${input.rootCause}`);
  const finalKeywords = Array.from(new Set([...cleanKeywords, ...derivedTokens.slice(0, 5)]));

  const matchedNode = nodes.find(
    (n) => n.label.toLowerCase() === input.service.toLowerCase() || n.id === input.service.toLowerCase()
  );
  const nodeId = matchedNode?.id ?? 'checkout';
  const serviceLabel = matchedNode?.label ?? input.service;

  const num = existingEpisodicCount + 1;
  const deployId = `DEP-${1049 + num}`;
  const incidentId = `INC-${890 + num}`;
  const episodicId = `MEM-E${String(num).padStart(2, '0')}`;

  const episodic: EpisodicMemory = {
    id: episodicId,
    deployId,
    incidentId,
    title: input.title,
    service: serviceLabel,
    changeType: input.changeType,
    commitSha: Math.random().toString(16).slice(2, 9),
    timestamp: new Date().toISOString(),
    keywords: finalKeywords,
    filesPattern: input.filesPattern
      ? input.filesPattern.split(',').map((s) => s.trim()).filter(Boolean)
      : [`services/${nodeId}/config.yaml`],
    rootCause: input.rootCause,
    downstreamImpact: input.downstreamImpact,
    affectedServices: [serviceLabel, 'API Gateway'],
    mttrMinutes: input.mttrMinutes || 25,
    resolution: input.resolution,
    severity: input.severity,
    pinned: true,
    source: 'Manual',
  };

  const patId = `PAT-${String(existingPatternCount + 1).padStart(2, '0')}`;
  const pattern: ConsolidatedPattern = {
    id: patId,
    signature: `${serviceLabel}: ${input.title} -> ${input.downstreamImpact.slice(0, 68)}`,
    description: input.rootCause,
    changeType: input.changeType,
    keywords: finalKeywords,
    targetNodes: [nodeId],
    occurrenceCount: 1,
    confidence: input.severity === 'Critical' ? 91 : 83,
    avgMttrMinutes: input.mttrMinutes || 25,
    linkedEpisodicIds: [episodicId],
    pinned: true,
  };

  const ruleId = `RULE-${String(existingRuleCount + 1).padStart(2, '0')}`;
  const rule: ProceduralRule = {
    id: ruleId,
    name: `Guardrail: ${input.title.slice(0, 54)}`,
    conditionSummary: `Learned from ${incidentId}: triggers on [${finalKeywords.slice(0, 4).join(', ')}] targeting ${serviceLabel}.`,
    triggerKeywords: finalKeywords,
    targetNodes: [nodeId],
    action: input.severity === 'Critical' ? 'Block' : 'Require Canary',
    riskWeightBoost: input.severity === 'Critical' ? 18 : 13,
    mitigationChecklist: [
      input.resolution || `Verify ${serviceLabel} parameters before production merge`,
      `Require 5% Canary soak for ${serviceLabel} changes matching ${incidentId}`,
    ],
    rollbackCommand: `kubectl rollout undo deployment/${nodeId} -n core-prod`,
    retentionTtl: 'Permanent',
    enabled: true,
    pinned: true,
    createdFromId: episodicId,
  };

  return { episodic, pattern, rule };
}
