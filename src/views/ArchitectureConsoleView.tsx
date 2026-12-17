import { useState } from 'react';
import {
  Check,
  ClipboardCopy,
  Cloud,
  Cpu,
  Lock,
  Play,
  Plug,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { Card } from '../components/Badge';
import { GITHUB_WORKFLOW_YAML } from '../data/seedData';
import { executePreflightAnalysis, getFoundryConfig } from '../engine/foundryAdapter';
import { useAegis } from '../state/AegisContext';

const ARCH_LAYERS = [
  {
    id: 'reasoning',
    title: 'Reasoning & Memory Layer',
    accent: 'border-[#0078D4] bg-[#0078D4]/8',
    icon: Cpu,
    components: [
      {
        name: 'Microsoft Foundry Agent Service',
        detail:
          'Long-term Episodic + Procedural memory store with TTL retention policies, semantic retrieval, and operator CRUD.',
      },
      {
        name: 'Microsoft Agent Framework',
        detail:
          'Orchestrates the 4-stage pipeline: Change Parser -> Memory Retrieval -> Blast-Radius Graph BFS -> Governance Gate.',
      },
    ],
  },
  {
    id: 'tooling',
    title: 'Tooling & Ingestion Layer (MCP)',
    accent: 'border-emerald-500/40 bg-emerald-500/8',
    icon: Plug,
    components: [
      {
        name: 'MCP CI/CD Connectors',
        detail:
          'Model Context Protocol tools for GitHub Actions PR diffs, Azure DevOps Pipelines, and Terraform/Bicep state plans.',
      },
      {
        name: 'Azure Monitor & App Insights',
        detail:
          'Closed-loop post-deploy telemetry feedback ingesting P99 latency regressions & 5xx spikes back into memory.',
      },
    ],
  },
  {
    id: 'governance',
    title: 'Security & Governance Layer',
    accent: 'border-amber-500/40 bg-amber-500/8',
    icon: Lock,
    components: [
      {
        name: 'Microsoft Entra Agent ID',
        detail:
          'Least-privilege Workload Identity Federation RBAC separating Read-Only, Review Gate, and Autonomous Canary scopes.',
      },
      {
        name: 'Prompt-Injection & Audit Gate',
        detail:
          'Sanitizes untrusted PR diff comments before agent reasoning and records every decision to the immutable Audit Log.',
      },
    ],
  },
];

const DEFAULT_WEBHOOK_PAYLOAD = JSON.stringify(
  {
    repo: 'contoso/commerce-platform',
    branch: 'infra/pg-pool-tuning',
    commitSha: 'd84f21e',
    author: 'd.patel@contoso.dev',
    files: ['infra/terraform/postgres.tf', 'helm/pgbouncer/values.yaml'],
    diff: 'max_connections = "120"\ndefault_pool_size: 180\npool_mode: transaction',
  },
  null,
  2
);

export function ArchitectureConsoleView() {
  const { knowledgeBase, preferLiveApi, auditLogs, runMode } = useAegis();
  const cfg = getFoundryConfig();

  const [selectedLayer, setSelectedLayer] = useState<string>('reasoning');
  const [payloadText, setPayloadText] = useState(DEFAULT_WEBHOOK_PAYLOAD);
  const [responseJson, setResponseJson] = useState<string | null>(null);
  const [payloadError, setPayloadError] = useState<string | null>(null);
  const [testingWebhook, setTestingWebhook] = useState(false);
  const [copiedYaml, setCopiedYaml] = useState(false);

  const handleTestWebhook = async () => {
    setPayloadError(null);
    setTestingWebhook(true);
    try {
      const parsed = JSON.parse(payloadText) as {
        branch?: string;
        author?: string;
        files?: string[];
        diff?: string;
      };
      const res = await executePreflightAnalysis(
        {
          diff: parsed.diff ?? '',
          files: parsed.files ?? [],
          branch: parsed.branch,
          author: parsed.author,
        },
        knowledgeBase,
        preferLiveApi
      );
      setResponseJson(
        JSON.stringify(
          {
            runId: res.runId,
            engineMode: res.engineMode,
            latencyMs: res.latencyMs,
            riskScore: res.riskScore,
            riskBand: res.riskBand,
            recommendedGate: res.recommendedGate,
            memoryMatchConfidence: res.memoryMatchConfidence,
            breakdown: res.breakdown,
            citations: res.citations.map((c) => ({
              incidentId: c.incidentId,
              deployId: c.deployId,
              similarityScore: c.similarityScore,
            })),
            impactedNodes: res.blastRadius.impactedNodeIds,
            triggeredRules: res.triggeredRules.map((r) => r.ruleId),
          },
          null,
          2
        )
      );
    } catch (err) {
      setPayloadError(
        err instanceof Error ? `Invalid JSON payload: ${err.message}` : 'Invalid JSON payload'
      );
    } finally {
      setTestingWebhook(false);
    }
  };

  const handleCopyYaml = () => {
    navigator.clipboard?.writeText(GITHUB_WORKFLOW_YAML);
    setCopiedYaml(true);
    setTimeout(() => setCopiedYaml(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Microsoft Architecture & Governance Console
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Enterprise blueprint mapping AegisDeploy to Microsoft Foundry, MCP connectors, Entra Agent ID, and CI/CD webhooks.
          </p>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827]">
          <Cloud className="w-4 h-4 text-[#0078D4]" />
          <span>
            {cfg.isLiveConfigured ? `Foundry: ${cfg.modelDeployment}` : 'Adapter: Demo Mode (Local Engine)'}
          </span>
        </div>
      </div>

      {/* Interactive 3-Layer Microsoft Architecture Map */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {ARCH_LAYERS.map((layer) => {
          const Icon = layer.icon;
          const active = selectedLayer === layer.id;
          return (
            <div
              key={layer.id}
              onClick={() => setSelectedLayer(layer.id)}
              className={`cursor-pointer rounded-xl border p-4 transition-all ${
                active
                  ? `${layer.accent} shadow-sm`
                  : 'border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-[#162033]'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Icon className="w-4 h-4 text-[#0078D4] dark:text-[#60A5FA]" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    {layer.title}
                  </h2>
                </div>
                <span className="font-mono text-[10px] uppercase text-slate-400">
                  {active ? 'Selected' : 'Inspect'}
                </span>
              </div>

              <div className="mt-3 space-y-2.5">
                {layer.components.map((c) => (
                  <div
                    key={c.name}
                    className="p-3 rounded-lg border border-slate-200/80 dark:border-[#1F2937] bg-white/80 dark:bg-[#0B0F19]"
                  >
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {c.name}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                      {c.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Security Guardrail Strip */}
      <Card className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-600 dark:text-slate-300">
            <strong className="text-slate-900 dark:text-white">
              Active Governance Posture ({runMode}):
            </strong>{' '}
            Entra Agent ID enforces least-privilege read access on repo diffs, sanitizes PR comment payloads against prompt injection, and requires explicit human justification for any Risk ≥ 70 override.
          </div>
        </div>
        <span className="font-mono text-[11px] px-2.5 py-1 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 shrink-0">
          Zero-Trust Verified
        </span>
      </Card>

      {/* Webhook Payload Tester + GitHub Actions Workflow */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-[#3B82F6]" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Webhook Tester: POST /api/preflight/analyze
              </h3>
            </div>
            <button
              onClick={handleTestWebhook}
              disabled={testingWebhook}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0078D4] hover:bg-[#106EBE] text-white text-xs font-semibold"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {testingWebhook ? 'Sending...' : 'Send Test Payload'}
            </button>
          </div>

          <textarea
            aria-label="Webhook JSON payload"
            value={payloadText}
            onChange={(e) => setPayloadText(e.target.value)}
            rows={10}
            spellCheck={false}
            className="w-full p-3 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-950 text-slate-100 font-mono text-xs focus:outline-none focus:border-[#0078D4]"
          />

          {payloadError && (
            <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-500 font-mono">
              {payloadError}
            </div>
          )}

          {responseJson && (
            <div>
              <div className="text-[11px] font-mono text-emerald-500 mb-1">
                200 OK — Live Engine Response
              </div>
              <pre className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-emerald-300 font-mono text-[11px] overflow-x-auto max-h-60">
                {responseJson}
              </pre>
            </div>
          )}
        </Card>

        <Card className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Drop-In GitHub Actions Gate (.github/workflows/aegis-gate.yml)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Uses Entra Workload Identity Federation (OIDC) — zero static secrets.
              </p>
            </div>
            <button
              onClick={handleCopyYaml}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#1F2937] text-xs font-mono hover:bg-slate-100 dark:hover:bg-[#162033]"
            >
              {copiedYaml ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" /> Copied
                </>
              ) : (
                <>
                  <ClipboardCopy className="w-3.5 h-3.5" /> Copy YAML
                </>
              )}
            </button>
          </div>

          <pre className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 font-mono text-[11px] overflow-x-auto max-h-[370px] leading-relaxed">
            {GITHUB_WORKFLOW_YAML}
          </pre>
        </Card>
      </div>

      {/* Immutable Governance Audit Log */}
      <Card className="overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#1F2937] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Immutable Governance Audit Log
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Append-only ledger of overrides, canary approvals, blocks, memory edits, and rule toggles ({auditLogs.length} entries).
            </p>
          </div>
          <span className="font-mono text-[11px] text-slate-400">Append-Only</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19] text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-4">Event ID</th>
                <th className="py-2.5 px-4">Timestamp</th>
                <th className="py-2.5 px-4">Actor / Entra Role</th>
                <th className="py-2.5 px-4">Action</th>
                <th className="py-2.5 px-4">Target</th>
                <th className="py-2.5 px-4">Summary & Justification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#1F2937] text-xs">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-[#162033]">
                  <td className="py-2.5 px-4 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {log.id}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                    {log.timestamp.replace('T', ' ').slice(0, 19)}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    <div className="font-medium text-slate-900 dark:text-slate-100">
                      {log.actor}
                    </div>
                    <div className="font-mono text-[10px] text-slate-400">{log.role}</div>
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    <span
                      className={`font-mono text-[10px] px-2 py-0.5 rounded border ${
                        log.action === 'BLOCK_DEPLOY'
                          ? 'bg-red-500/12 text-red-500 border-red-500/25'
                          : log.action === 'OVERRIDE_APPROVE'
                            ? 'bg-amber-500/12 text-amber-500 border-amber-500/25'
                            : log.action === 'CANARY_APPROVED'
                              ? 'bg-blue-500/12 text-blue-500 border-blue-500/25'
                              : 'bg-emerald-500/12 text-emerald-500 border-emerald-500/25'
                      }`}
                    >
                      {log.action}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 font-mono font-semibold text-[#0078D4] dark:text-[#60A5FA] whitespace-nowrap">
                    {log.targetId}
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="font-medium text-slate-800 dark:text-slate-200">
                      {log.summary}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {log.justification}
                    </div>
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
