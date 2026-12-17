import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Brain,
  CheckCircle2,
  Eye,
  Search,
} from 'lucide-react';
import {
  Card,
  ChangeTypeBadge,
  RiskScorePill,
  StatusBadge,
} from '../components/Badge';
import { useAegis } from '../state/AegisContext';

type SortKey = 'timestamp' | 'predictedRisk' | 'id';

export function DeploymentHistoryView() {
  const {
    deployments,
    openDeploymentInspector,
    ingestDeploymentToMemory,
  } = useAegis();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortKey, setSortKey] = useState<SortKey>('timestamp');
  const [sortAsc, setSortAsc] = useState(false);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = deployments.filter((d) => {
      if (typeFilter !== 'ALL' && d.changeType !== typeFilter) return false;
      if (statusFilter !== 'ALL' && d.status !== statusFilter) return false;
      if (!q) return true;
      return (
        d.id.toLowerCase().includes(q) ||
        d.author.toLowerCase().includes(q) ||
        d.team.toLowerCase().includes(q) ||
        d.branch.toLowerCase().includes(q) ||
        d.targetService.toLowerCase().includes(q) ||
        d.diffSummary.toLowerCase().includes(q) ||
        (d.rootCauseLink?.toLowerCase().includes(q) ?? false)
      );
    });

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'predictedRisk') {
        cmp = a.predictedRisk - b.predictedRisk;
      } else if (sortKey === 'id') {
        cmp = a.id.localeCompare(b.id);
      } else {
        cmp = new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [deployments, search, typeFilter, statusFilter, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Deployment History & Post-Mortem Timeline
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Auditable pipeline ledger across <span className="font-mono">main</span>,{' '}
            <span className="font-mono">release/*</span>, and{' '}
            <span className="font-mono">infra/*</span> branches ({deployments.length} records).
          </p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <Card className="p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by DEP ID, author, branch, service, or incident..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19] text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#0078D4]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by change type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19] text-xs"
          >
            <option value="ALL">All Change Types</option>
            <option value="Infra">Infra</option>
            <option value="DB Migration">DB Migration</option>
            <option value="Config">Config</option>
            <option value="App Code">App Code</option>
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19] text-xs"
          >
            <option value="ALL">All Statuses</option>
            <option value="Blocked">Blocked</option>
            <option value="Canary Approved">Canary Approved</option>
            <option value="Passed">Passed</option>
            <option value="Rolled Back">Rolled Back</option>
          </select>
        </div>
      </Card>

      {/* Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19] text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-3">
                  <button
                    onClick={() => toggleSort('id')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                  >
                    Deploy <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 hidden xl:table-cell">
                  <button
                    onClick={() => toggleSort('timestamp')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                  >
                    Time <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 hidden md:table-cell">Author</th>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Diff Summary</th>
                <th className="py-2.5 px-3">
                  <button
                    onClick={() => toggleSort('predictedRisk')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                  >
                    Risk & Status <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 hidden lg:table-cell">Impact</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#1F2937] text-xs">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500 dark:text-slate-400">
                    No deployment records match your filter criteria.
                  </td>
                </tr>
              ) : (
                rows.map((d) => (
                  <tr
                    key={d.id}
                    className="hover:bg-slate-50 dark:hover:bg-[#162033] transition-colors"
                  >
                    <td className="py-2.5 px-3 font-mono font-semibold whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => openDeploymentInspector(d.id)}
                          className="text-[#0078D4] dark:text-[#60A5FA] hover:underline"
                        >
                          {d.id}
                        </button>
                        {d.rootCauseLink && (
                          <button
                            onClick={() => openDeploymentInspector(d.rootCauseLink!)}
                            className="px-1 py-0.5 rounded bg-red-500/12 text-red-500 hover:underline text-[10px]"
                          >
                            {d.rootCauseLink}
                          </button>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 max-w-[130px] truncate">
                        {d.branch}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap hidden xl:table-cell">
                      {d.timestamp.replace('T', ' ').slice(0, 16)}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap hidden md:table-cell">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {d.author}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        {d.team}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <ChangeTypeBadge type={d.changeType} />
                    </td>
                    <td className="py-2.5 px-3 max-w-[190px]">
                      <div className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {d.diffSummary}
                      </div>
                      <div className="font-mono text-[10px] text-slate-400 truncate">
                        {d.targetService} · {d.commitSha}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap space-y-1">
                      <div className="flex items-center gap-1.5">
                        <RiskScorePill score={d.predictedRisk} />
                        <StatusBadge status={d.status} />
                      </div>
                      <div className="font-mono text-[10px] text-slate-400">
                        {d.actualOutcome}
                        {d.mttrMinutes > 0 ? ` (${d.mttrMinutes}m MTTR)` : ''}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 max-w-[175px] text-slate-600 dark:text-slate-300 hidden lg:table-cell">
                      <div className="line-clamp-2">{d.downstreamImpact}</div>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => openDeploymentInspector(d.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-[#1F2937] hover:bg-slate-100 dark:hover:bg-[#0B0F19] text-[11px] font-medium"
                        >
                          <Eye className="w-3 h-3" />
                          Inspect
                        </button>
                        {!d.ingestedToMemory ? (
                          <button
                            onClick={() => ingestDeploymentToMemory(d.id)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#0078D4]/12 text-[#0078D4] dark:text-[#60A5FA] hover:bg-[#0078D4]/20 text-[11px] font-semibold"
                            title="Convert deployment record into Episodic & Procedural memory"
                          >
                            <Brain className="w-3 h-3" />
                            Ingest
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-1.5 py-1 text-[11px] text-emerald-500 font-mono">
                            <CheckCircle2 className="w-3 h-3" />
                            Learned
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
