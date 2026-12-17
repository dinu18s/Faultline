import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Brain,
  GitBranch,
  Layers,
  Network,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAegis } from '../state/AegisContext';
import { ViewId } from '../types/aegis';

export function CommandPaletteModal() {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    setActiveView,
    deployments,
    episodicMemories,
    proceduralRules,
    openDeploymentInspector,
  } = useAegis();
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (commandPaletteOpen) setQuery('');
  }, [commandPaletteOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const navItems: Array<{ id: ViewId; label: string; desc: string }> = [
      { id: 'command-center', label: 'Command Center', desc: 'Executive overview & pipeline stream' },
      { id: 'simulator', label: 'Pre-Flight Risk Simulator', desc: 'Analyze diffs with 4-stage reasoning trace' },
      { id: 'topology', label: 'Blast-Radius Graph', desc: 'Interactive dependency & failure topology' },
      { id: 'memory-vault', label: 'Agent Memory Vault', desc: 'Episodic, consolidated patterns & rules CRUD' },
      { id: 'deployments', label: 'Deployment History', desc: '18+ deployments & post-mortem timeline' },
      { id: 'architecture', label: 'Microsoft Architecture & Governance', desc: 'Foundry, MCP, Entra ID & Webhook tester' },
    ];

    const matchedNav = navItems.filter(
      (n) => !q || n.label.toLowerCase().includes(q) || n.desc.toLowerCase().includes(q)
    );

    const matchedDeps = deployments
      .filter(
        (d) =>
          !q ||
          d.id.toLowerCase().includes(q) ||
          d.diffSummary.toLowerCase().includes(q) ||
          d.targetService.toLowerCase().includes(q) ||
          (d.incidentId?.toLowerCase().includes(q) ?? false)
      )
      .slice(0, 4);

    const matchedMems = episodicMemories
      .filter(
        (m) =>
          !q ||
          m.id.toLowerCase().includes(q) ||
          m.title.toLowerCase().includes(q) ||
          m.incidentId.toLowerCase().includes(q)
      )
      .slice(0, 4);

    const matchedRules = proceduralRules
      .filter(
        (r) =>
          !q ||
          r.id.toLowerCase().includes(q) ||
          r.name.toLowerCase().includes(q)
      )
      .slice(0, 3);

    return { matchedNav, matchedDeps, matchedMems, matchedRules };
  }, [query, deployments, episodicMemories, proceduralRules]);

  if (!commandPaletteOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/60 backdrop-blur-sm"
      onClick={() => setCommandPaletteOpen(false)}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-[#1F2937]">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search views, deployments (DEP-1042), incidents (INC-881), or rules..."
            className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            onClick={() => setCommandPaletteOpen(false)}
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-[#162033] text-slate-400"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2 space-y-3">
          {results.matchedNav.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Views
              </div>
              {results.matchedNav.map((nav) => (
                <button
                  key={nav.id}
                  onClick={() => {
                    setActiveView(nav.id);
                    setCommandPaletteOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-left hover:bg-slate-100 dark:hover:bg-[#162033] transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    {nav.id === 'command-center' && <Activity className="w-4 h-4 text-[#3B82F6]" />}
                    {nav.id === 'simulator' && <ShieldCheck className="w-4 h-4 text-[#3B82F6]" />}
                    {nav.id === 'topology' && <Network className="w-4 h-4 text-[#3B82F6]" />}
                    {nav.id === 'memory-vault' && <Brain className="w-4 h-4 text-[#3B82F6]" />}
                    {nav.id === 'deployments' && <GitBranch className="w-4 h-4 text-[#3B82F6]" />}
                    {nav.id === 'architecture' && <Layers className="w-4 h-4 text-[#3B82F6]" />}
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {nav.label}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{nav.desc}</div>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">Jump</span>
                </button>
              ))}
            </div>
          )}

          {results.matchedDeps.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Deployments & Post-Mortems
              </div>
              {results.matchedDeps.map((d) => (
                <button
                  key={d.id}
                  onClick={() => {
                    openDeploymentInspector(d.id);
                    setCommandPaletteOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-left hover:bg-slate-100 dark:hover:bg-[#162033] transition-colors"
                >
                  <div className="min-w-0 pr-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#3B82F6]">{d.id}</span>
                      {d.incidentId && (
                        <span className="font-mono text-[11px] text-red-400">{d.incidentId}</span>
                      )}
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {d.targetService}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 truncate">
                      {d.diffSummary}
                    </div>
                  </div>
                  <span className="font-mono text-xs text-slate-400 shrink-0">
                    {d.predictedRisk}/100
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.matchedMems.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Episodic Memories
              </div>
              {results.matchedMems.map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    setActiveView('memory-vault');
                    setCommandPaletteOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-left hover:bg-slate-100 dark:hover:bg-[#162033] transition-colors"
                >
                  <div className="min-w-0 pr-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-amber-500">{m.id}</span>
                      <span className="font-mono text-[11px] text-slate-400">{m.incidentId}</span>
                    </div>
                    <div className="text-xs text-slate-700 dark:text-slate-300 truncate">
                      {m.title}
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0">{m.service}</span>
                </button>
              ))}
            </div>
          )}

          {results.matchedRules.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Procedural Rules
              </div>
              {results.matchedRules.map((r) => (
                <button
                  key={r.id}
                  onClick={() => {
                    setActiveView('memory-vault');
                    setCommandPaletteOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-left hover:bg-slate-100 dark:hover:bg-[#162033] transition-colors"
                >
                  <div className="min-w-0 pr-3">
                    <span className="font-mono text-xs font-semibold text-emerald-500 mr-2">
                      {r.id}
                    </span>
                    <span className="text-xs text-slate-700 dark:text-slate-300">{r.name}</span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 shrink-0">{r.action}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
