import React, { useMemo, useState } from 'react';
import {
  Brain,
  Edit3,
  Layers,
  Pin,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { Card, ChangeTypeBadge } from '../components/Badge';
import { GRAPH_NODES } from '../data/seedData';
import { TeachFailureInput } from '../engine/riskEngine';
import { useAegis } from '../state/AegisContext';
import { ChangeCategory, EpisodicMemory } from '../types/aegis';

type VaultTab = 'episodic' | 'patterns' | 'procedural';

export function MemoryVaultView() {
  const {
    episodicMemories,
    consolidatedPatterns,
    proceduralRules,
    teachFailure,
    updateEpisodicMemory,
    deleteEpisodicMemory,
    togglePinEpisodic,
    deletePattern,
    togglePinPattern,
    toggleRuleEnabled,
    updateRule,
    deleteRule,
    togglePinRule,
    openDeploymentInspector,
    setActiveView,
  } = useAegis();

  const [tab, setTab] = useState<VaultTab>('episodic');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('ALL');
  const [teachModalOpen, setTeachModalOpen] = useState(false);
  const [editingEpisodic, setEditingEpisodic] = useState<EpisodicMemory | null>(null);
  const [justLearnedBanner, setJustLearnedBanner] = useState<string | null>(null);

  const [teachForm, setTeachForm] = useState<TeachFailureInput>({
    title: '',
    service: 'Checkout',
    changeType: 'Config',
    keywords: '',
    rootCause: '',
    downstreamImpact: '',
    mttrMinutes: 30,
    resolution: '',
    severity: 'Critical',
    filesPattern: '',
  });

  const filteredEpisodic = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...episodicMemories]
      .sort((a, b) => Number(b.pinned) - Number(a.pinned))
      .filter((m) => {
        if (catFilter !== 'ALL' && m.changeType !== catFilter) return false;
        if (!q) return true;
        return (
          m.title.toLowerCase().includes(q) ||
          m.service.toLowerCase().includes(q) ||
          m.rootCause.toLowerCase().includes(q) ||
          m.incidentId.toLowerCase().includes(q) ||
          m.keywords.some((k) => k.toLowerCase().includes(q))
        );
      });
  }, [episodicMemories, search, catFilter]);

  const filteredPatterns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...consolidatedPatterns]
      .sort((a, b) => Number(b.pinned) - Number(a.pinned))
      .filter((p) => {
        if (catFilter !== 'ALL' && p.changeType !== catFilter) return false;
        if (!q) return true;
        return (
          p.signature.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.keywords.some((k) => k.toLowerCase().includes(q))
        );
      });
  }, [consolidatedPatterns, search, catFilter]);

  const filteredRules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...proceduralRules]
      .sort((a, b) => Number(b.pinned) - Number(a.pinned))
      .filter((r) => {
        if (!q) return true;
        return (
          r.name.toLowerCase().includes(q) ||
          r.conditionSummary.toLowerCase().includes(q) ||
          r.triggerKeywords.some((k) => k.toLowerCase().includes(q))
        );
      });
  }, [proceduralRules, search]);

  const handleTeachSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teachForm.title.trim() || !teachForm.rootCause.trim()) return;
    const created = teachFailure(teachForm);
    setTeachModalOpen(false);
    setTeachForm({
      title: '',
      service: 'Checkout',
      changeType: 'Config',
      keywords: '',
      rootCause: '',
      downstreamImpact: '',
      mttrMinutes: 30,
      resolution: '',
      severity: 'Critical',
      filesPattern: '',
    });
    setJustLearnedBanner(
      `Learned ${created.episodic.id} (${created.episodic.incidentId}), synthesized ${created.pattern.id}, and activated ${created.rule.id}.`
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Transparent Agent Memory Vault
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Inspect, curate, pin, toggle, or teach failure signatures. Changes immediately recalculate Pre-Flight Risk Scores.
          </p>
        </div>

        <button
          onClick={() => setTeachModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0078D4] hover:bg-[#106EBE] text-white text-sm font-semibold shadow-sm transition-colors self-start"
        >
          <Plus className="w-4 h-4" />
          Teach Agent a New Failure
        </button>
      </div>

      {justLearnedBanner && (
        <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-emerald-700 dark:text-emerald-300">
          <span>
            <strong>Closed-Loop Memory Updated:</strong> {justLearnedBanner}
          </span>
          <button
            onClick={() => setActiveView('simulator')}
            className="px-3 py-1 rounded-md bg-emerald-600 text-white font-semibold shrink-0 self-start sm:self-auto"
          >
            Test in Pre-Flight Simulator →
          </button>
        </div>
      )}

      {/* Tabs + Search/Filter Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] p-1 self-start">
          <button
            onClick={() => setTab('episodic')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              tab === 'episodic'
                ? 'bg-[#0078D4] text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#162033]'
            }`}
          >
            <Brain className="w-3.5 h-3.5" />
            Episodic Memory ({episodicMemories.length})
          </button>
          <button
            onClick={() => setTab('patterns')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              tab === 'patterns'
                ? 'bg-[#0078D4] text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#162033]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Consolidated Patterns ({consolidatedPatterns.length})
          </button>
          <button
            onClick={() => setTab('procedural')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              tab === 'procedural'
                ? 'bg-[#0078D4] text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#162033]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Procedural Rules ({proceduralRules.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter memories, keywords, IDs..."
              className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#0078D4] w-60"
            />
          </div>
          {tab !== 'procedural' && (
            <select
              aria-label="Filter by change category"
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] text-xs text-slate-700 dark:text-slate-200"
            >
              <option value="ALL">All Categories</option>
              <option value="Infra">Infra</option>
              <option value="DB Migration">DB Migration</option>
              <option value="Config">Config</option>
              <option value="App Code">App Code</option>
            </select>
          )}
        </div>
      </div>

      {/* TAB 1: EPISODIC MEMORY */}
      {tab === 'episodic' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredEpisodic.length === 0 ? (
            <Card className="md:col-span-2 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No episodic memories match your filter. Click "Teach Agent a New Failure" to add one.
            </Card>
          ) : (
            filteredEpisodic.map((mem) => (
              <Card key={mem.id} className="p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-[#0078D4] dark:text-[#60A5FA]">
                        {mem.id}
                      </span>
                      <button
                        onClick={() => openDeploymentInspector(mem.deployId)}
                        className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-red-500/12 text-red-500 hover:underline"
                      >
                        {mem.incidentId} / {mem.deployId}
                      </button>
                      <ChangeTypeBadge type={mem.changeType} />
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#1F2937] text-slate-600 dark:text-slate-300">
                        {mem.service}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => togglePinEpisodic(mem.id)}
                        title={mem.pinned ? 'Unpin memory' : 'Pin memory'}
                        className={`p-1 rounded hover:bg-slate-100 dark:hover:bg-[#162033] ${
                          mem.pinned ? 'text-amber-500' : 'text-slate-400'
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setEditingEpisodic(mem)}
                        title="Edit episodic memory"
                        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-[#162033] text-slate-400 hover:text-slate-200"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteEpisodicMemory(mem.id)}
                        title="Delete episodic memory"
                        className="p-1 rounded hover:bg-red-500/10 text-slate-400 hover:text-red-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <h3 className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                    {mem.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    <strong>Root Cause:</strong> {mem.rootCause}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    <strong>Downstream Impact:</strong> {mem.downstreamImpact}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-[#1F2937] space-y-2">
                  <div className="flex flex-wrap gap-1">
                    {mem.keywords.slice(0, 6).map((kw) => (
                      <span
                        key={kw}
                        className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#0B0F19] border border-slate-200 dark:border-[#1F2937] text-slate-600 dark:text-slate-300"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                    <span>SHA: {mem.commitSha}</span>
                    <span>MTTR: {mem.mttrMinutes}m · Source: {mem.source}</span>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* TAB 2: CONSOLIDATED PATTERNS */}
      {tab === 'patterns' && (
        <div className="space-y-3">
          {filteredPatterns.length === 0 ? (
            <Card className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No consolidated patterns match your search.
            </Card>
          ) : (
            filteredPatterns.map((pat) => (
              <Card key={pat.id} className="p-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-amber-500">{pat.id}</span>
                      <ChangeTypeBadge type={pat.changeType} />
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                        {pat.confidence}% confidence
                      </span>
                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                        {pat.occurrenceCount}x occurrences · avg {pat.avgMttrMinutes}m MTTR
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {pat.signature}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {pat.description}
                    </p>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {pat.keywords.map((k) => (
                        <span
                          key={k}
                          className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#0B0F19] border border-slate-200 dark:border-[#1F2937] text-slate-600 dark:text-slate-300"
                        >
                          {k}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => togglePinPattern(pat.id)}
                      className={`p-1.5 rounded hover:bg-slate-100 dark:hover:bg-[#162033] ${
                        pat.pinned ? 'text-amber-500' : 'text-slate-400'
                      }`}
                      title="Pin pattern"
                    >
                      <Pin className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => deletePattern(pat.id)}
                      className="p-1.5 rounded hover:bg-red-500/10 text-slate-400 hover:text-red-500"
                      title="Delete pattern"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* TAB 3: PROCEDURAL MEMORY (PLAYBOOK RULES) */}
      {tab === 'procedural' && (
        <div className="space-y-3">
          {filteredRules.length === 0 ? (
            <Card className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No procedural rules match your filter.
            </Card>
          ) : (
            filteredRules.map((rule) => (
              <Card
                key={rule.id}
                className={`p-4 transition-opacity ${rule.enabled ? '' : 'opacity-60'}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-emerald-500">
                        {rule.id}
                      </span>
                      <span
                        className={`font-mono text-[11px] px-2 py-0.5 rounded border ${
                          rule.action === 'Block'
                            ? 'bg-red-500/12 text-red-500 border-red-500/25'
                            : rule.action === 'Require Canary'
                              ? 'bg-amber-500/12 text-amber-500 border-amber-500/25'
                              : 'bg-blue-500/12 text-blue-500 border-blue-500/25'
                        }`}
                      >
                        {rule.action}
                      </span>
                      <button
                        onClick={() =>
                          updateRule(rule.id, {
                            retentionTtl:
                              rule.retentionTtl === 'Permanent' ? '90 days' : 'Permanent',
                          })
                        }
                        title="Click to toggle Retention TTL policy"
                        className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-[#0B0F19] border border-slate-200 dark:border-[#1F2937] text-slate-600 dark:text-slate-300 hover:border-[#0078D4]"
                      >
                        TTL: {rule.retentionTtl}
                      </button>
                      <span className="font-mono text-[11px] text-slate-400">
                        +{rule.riskWeightBoost} risk weight
                      </span>
                    </div>

                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {rule.name}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {rule.conditionSummary}
                    </p>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {rule.triggerKeywords.map((k) => (
                        <span
                          key={k}
                          className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#0B0F19] border border-slate-200 dark:border-[#1F2937] text-slate-500 dark:text-slate-400"
                        >
                          {k}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => toggleRuleEnabled(rule.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                        rule.enabled
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                          : 'bg-slate-200 dark:bg-[#1F2937] text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {rule.enabled ? 'Enabled' : 'Disabled'}
                    </button>
                    <button
                      onClick={() => togglePinRule(rule.id)}
                      className={`p-1.5 rounded hover:bg-slate-100 dark:hover:bg-[#162033] ${
                        rule.pinned ? 'text-amber-500' : 'text-slate-400'
                      }`}
                      title="Pin rule"
                    >
                      <Pin className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => deleteRule(rule.id)}
                      className="p-1.5 rounded hover:bg-red-500/10 text-slate-400 hover:text-red-500"
                      title="Delete rule"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* TEACH AGENT A NEW FAILURE MODAL */}
      {teachModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setTeachModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-[#1F2937] flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Teach Agent a New Failure
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Creates an Episodic Memory, Consolidated Pattern, and active Procedural Rule.
                </p>
              </div>
              <button
                onClick={() => setTeachModalOpen(false)}
                className="p-1 rounded text-slate-400 hover:text-slate-200"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleTeachSubmit} className="p-5 space-y-3.5 max-h-[80vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold mb-1">Incident Title *</label>
                <input
                  required
                  value={teachForm.title}
                  onChange={(e) => setTeachForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g., Envoy circuit breaker max_pending_requests set too low"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19] text-xs"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold mb-1">Service / Node</label>
                  <select
                    value={teachForm.service}
                    onChange={(e) => setTeachForm((p) => ({ ...p, service: e.target.value }))}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19] text-xs"
                  >
                    {GRAPH_NODES.map((n) => (
                      <option key={n.id} value={n.label}>
                        {n.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Change Type</label>
                  <select
                    value={teachForm.changeType}
                    onChange={(e) =>
                      setTeachForm((p) => ({
                        ...p,
                        changeType: e.target.value as ChangeCategory,
                      }))
                    }
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19] text-xs"
                  >
                    <option value="Infra">Infra</option>
                    <option value="DB Migration">DB Migration</option>
                    <option value="Config">Config</option>
                    <option value="App Code">App Code</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Severity</label>
                  <select
                    value={teachForm.severity}
                    onChange={(e) =>
                      setTeachForm((p) => ({
                        ...p,
                        severity: e.target.value as 'Critical' | 'High' | 'Medium',
                      }))
                    }
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19] text-xs"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Diff Trigger Keywords (comma-separated) *
                </label>
                <input
                  required
                  value={teachForm.keywords}
                  onChange={(e) => setTeachForm((p) => ({ ...p, keywords: e.target.value }))}
                  placeholder="e.g., max_pending_requests, circuit_breaker, envoy, badge-spacing"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19] font-mono text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Root Cause *</label>
                <textarea
                  required
                  rows={2}
                  value={teachForm.rootCause}
                  onChange={(e) => setTeachForm((p) => ({ ...p, rootCause: e.target.value }))}
                  placeholder="Explain why the change caused production failure..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19] text-xs"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold mb-1">Downstream Impact</label>
                  <input
                    value={teachForm.downstreamImpact}
                    onChange={(e) =>
                      setTeachForm((p) => ({ ...p, downstreamImpact: e.target.value }))
                    }
                    placeholder="e.g., Checkout 503 overflow during burst traffic"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">MTTR (mins)</label>
                  <input
                    type="number"
                    min={1}
                    max={480}
                    value={teachForm.mttrMinutes}
                    onChange={(e) =>
                      setTeachForm((p) => ({ ...p, mttrMinutes: Number(e.target.value) || 20 }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19] font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Recommended Guardrail / Resolution
                </label>
                <input
                  value={teachForm.resolution}
                  onChange={(e) => setTeachForm((p) => ({ ...p, resolution: e.target.value }))}
                  placeholder="e.g., Enforce max_pending_requests >= 1024 in Envoy config"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19] text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTeachModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-[#1F2937] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0078D4] hover:bg-[#106EBE] text-white text-xs font-semibold"
                >
                  Save & Consolidate Memory
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT EPISODIC MEMORY MODAL */}
      {editingEpisodic && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setEditingEpisodic(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] shadow-2xl p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Edit Episodic Memory ({editingEpisodic.id})
              </h3>
              <button
                onClick={() => setEditingEpisodic(null)}
                className="text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Title</label>
              <input
                value={editingEpisodic.title}
                onChange={(e) =>
                  setEditingEpisodic({ ...editingEpisodic, title: e.target.value })
                }
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Keywords (comma-separated)</label>
              <input
                value={editingEpisodic.keywords.join(', ')}
                onChange={(e) =>
                  setEditingEpisodic({
                    ...editingEpisodic,
                    keywords: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19] font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Root Cause</label>
              <textarea
                rows={3}
                value={editingEpisodic.rootCause}
                onChange={(e) =>
                  setEditingEpisodic({ ...editingEpisodic, rootCause: e.target.value })
                }
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19] text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setEditingEpisodic(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#1F2937] text-xs"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  updateEpisodicMemory(editingEpisodic.id, {
                    title: editingEpisodic.title,
                    keywords: editingEpisodic.keywords,
                    rootCause: editingEpisodic.rootCause,
                  });
                  setEditingEpisodic(null);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-[#0078D4] text-white text-xs font-semibold"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
