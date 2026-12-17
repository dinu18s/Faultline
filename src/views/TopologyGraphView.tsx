import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Cpu,
  Database,
  Info,
  Shield,
  X,
} from 'lucide-react';
import { Card } from '../components/Badge';
import { GRAPH_EDGES, GRAPH_NODES } from '../data/seedData';
import { computeBlastRadius } from '../engine/riskEngine';
import { useAegis } from '../state/AegisContext';
import { GraphEdge, GraphNode } from '../types/aegis';

type OverlayMode = 'all' | 'hotspots' | 'blast';

export function TopologyGraphView() {
  const {
    activeSimulation,
    episodicMemories,
    proceduralRules,
    openDeploymentInspector,
    setActiveView,
  } = useAegis();

  const [overlay, setOverlay] = useState<OverlayMode>('blast');
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<GraphEdge | null>(null);

  // Dynamically compute incident counts & learned probability per node from episodicMemories
  const nodeTelemetry = useMemo(() => {
    const map = new Map<
      string,
      { incidentCount: number; learnedProb: number; matchingMemories: typeof episodicMemories }
    >();
    for (const node of GRAPH_NODES) {
      const matching = episodicMemories.filter(
        (m) =>
          m.service.toLowerCase() === node.label.toLowerCase() ||
          m.affectedServices.some((s) => s.toLowerCase() === node.label.toLowerCase())
      );
      const directCount = episodicMemories.filter(
        (m) => m.service.toLowerCase() === node.label.toLowerCase()
      ).length;
      const learnedProb = Math.min(95, node.baseFailureProb + directCount * 11);
      map.set(node.id, {
        incidentCount: matching.length,
        learnedProb,
        matchingMemories: matching,
      });
    }
    return map;
  }, [episodicMemories]);

  const blast = activeSimulation?.blastRadius;
  const impactedNodeSet = new Set(blast?.impactedNodeIds ?? []);
  const impactedEdgeSet = new Set(blast?.impactedEdgeIds ?? []);

  const nodeMap = useMemo(() => new Map(GRAPH_NODES.map((n) => [n.id, n])), []);

  const selectedNodeBlast = useMemo(() => {
    if (!selectedNode) return null;
    return computeBlastRadius(selectedNode.id, GRAPH_NODES, GRAPH_EDGES, false);
  }, [selectedNode]);

  return (
    <div className="space-y-5">
      {/* Header + Overlay Toggles */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Failure Memory & Blast-Radius Topology
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Click any service, database node, or dependency edge to inspect historical incidents, learned failure probabilities, and guardrails.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] p-1 self-start">
          {(
            [
              { id: 'all', label: 'All Dependencies' },
              { id: 'hotspots', label: 'Failure Hotspots' },
              { id: 'blast', label: 'Simulated Blast Radius' },
            ] as Array<{ id: OverlayMode; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setOverlay(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                overlay === tab.id
                  ? 'bg-[#0078D4] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#162033]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Active Simulation Context Strip */}
      {overlay === 'blast' && activeSimulation && (
        <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/8 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 text-xs">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="text-slate-800 dark:text-slate-200">
              Showing active simulator blast radius from{' '}
              <strong className="font-mono text-red-500">
                {nodeMap.get(blast?.originNodeId ?? '')?.label ?? blast?.originNodeId}
              </strong>{' '}
              — <strong>{blast?.impactedNodeIds.length ?? 0}</strong> nodes impacted (Risk{' '}
              <span className="font-mono font-bold">{activeSimulation.riskScore}/100</span>).
            </span>
          </div>
          <button
            onClick={() => setActiveView('simulator')}
            className="text-xs font-semibold text-[#0078D4] dark:text-[#60A5FA] hover:underline inline-flex items-center gap-1 shrink-0"
          >
            Back to Simulator <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Interactive SVG Topology Canvas */}
      <Card className="p-4 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded border border-blue-500 bg-blue-500/20" />
              Infrastructure Node
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full border border-emerald-500 bg-emerald-500/20" />
              Microservice
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-red-500" />
              Origin / Critical Hotspot
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-amber-500" />
              Downstream Ripple
            </span>
          </div>
          <span className="font-mono text-[11px]">
            {GRAPH_NODES.length} Nodes · {GRAPH_EDGES.length} Dependency Edges
          </span>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox="0 0 960 510"
            className="w-full min-w-[720px] h-auto select-none rounded-lg bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-[#1F2937]"
          >
            <defs>
              <marker
                id="arrow-muted"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" opacity="0.6" />
              </marker>
              <marker
                id="arrow-hot"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#F59E0B" />
              </marker>
            </defs>

            {/* Tier Background Bands */}
            {[
              { y: 16, h: 86, label: 'EDGE INGRESS' },
              { y: 132, h: 94, label: 'CORE MICROSERVICES' },
              { y: 256, h: 94, label: 'ASYNC WORKERS & EVENTS' },
              { y: 382, h: 108, label: 'AZURE INFRASTRUCTURE & DATA STORES' },
            ].map((band) => (
              <g key={band.label}>
                <rect
                  x={14}
                  y={band.y}
                  width={932}
                  height={band.h}
                  rx={10}
                  fill="currentColor"
                  className="text-slate-200/35 dark:text-slate-800/25"
                />
                <text
                  x={26}
                  y={band.y + 18}
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="600"
                  fill="#64748B"
                >
                  {band.label}
                </text>
              </g>
            ))}

            {/* Edges */}
            {GRAPH_EDGES.map((edge, edgeIdx) => {
              const src = nodeMap.get(edge.source);
              const tgt = nodeMap.get(edge.target);
              if (!src || !tgt) return null;

              const isImpacted = overlay === 'blast' && impactedEdgeSet.has(edge.id);
              const isSelected = selectedEdge?.id === edge.id;
              const isHotEdge =
                overlay === 'hotspots' && edge.failureAmplification >= 1.8;

              // Stagger badge position along the edge to prevent label overlap on crossing lines
              const tPos = edgeIdx % 2 === 0 ? 0.36 : 0.64;
              const mx = src.x + (tgt.x - src.x) * tPos;
              const my = src.y + (tgt.y - src.y) * tPos;

              // Shorten line endpoints slightly so arrows stay visible outside node boxes
              const dx = tgt.x - src.x;
              const dy = tgt.y - src.y;
              const len = Math.hypot(dx, dy) || 1;
              const ux = dx / len;
              const uy = dy / len;
              const x1 = src.x + ux * 36;
              const y1 = src.y + uy * 24;
              const x2 = tgt.x - ux * 38;
              const y2 = tgt.y - uy * 26;

              return (
                <g
                  key={edge.id}
                  onClick={() => {
                    setSelectedEdge(edge);
                    setSelectedNode(null);
                  }}
                  className="cursor-pointer group"
                >
                  {/* Wider invisible hit target */}
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth={14} />
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={
                      isSelected
                        ? '#3B82F6'
                        : isImpacted
                          ? '#F59E0B'
                          : isHotEdge
                            ? '#EF4444'
                            : '#64748B'
                    }
                    strokeOpacity={
                      overlay === 'blast' && !isImpacted && !isSelected ? 0.22 : 0.78
                    }
                    strokeWidth={isImpacted || isSelected ? 2.6 : 1.5}
                    className={isImpacted ? 'animate-dash-flow' : ''}
                    markerEnd={isImpacted ? 'url(#arrow-hot)' : 'url(#arrow-muted)'}
                  />
                  {(isImpacted || isSelected) && (
                    <g transform={`translate(${mx}, ${my})`}>
                      <rect
                        x={-28}
                        y={-9}
                        width={56}
                        height={18}
                        rx={4}
                        fill="#0B0F19"
                        stroke="#F59E0B"
                        strokeOpacity={0.6}
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize="9"
                        fontFamily="JetBrains Mono, monospace"
                        fill="#FBBF24"
                      >
                        {edge.failureAmplification}x amp
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Nodes */}
            {GRAPH_NODES.map((node) => {
              const tel = nodeTelemetry.get(node.id);
              const isOrigin = overlay === 'blast' && blast?.originNodeId === node.id;
              const isImpacted = overlay === 'blast' && impactedNodeSet.has(node.id);
              const isHotspot =
                overlay === 'hotspots' && (tel?.learnedProb ?? 0) >= 35;
              const isSelected = selectedNode?.id === node.id;
              const dimmed = overlay === 'blast' && !isImpacted && !isSelected;

              const strokeColor = isOrigin
                ? '#EF4444'
                : isImpacted
                  ? '#F59E0B'
                  : isHotspot
                    ? '#EF4444'
                    : isSelected
                      ? '#3B82F6'
                      : node.kind === 'infra'
                        ? '#3B82F6'
                        : '#10B981';

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  onClick={() => {
                    setSelectedNode(node);
                    setSelectedEdge(null);
                  }}
                  className="cursor-pointer"
                  opacity={dimmed ? 0.35 : 1}
                >
                  {(isOrigin || isHotspot) && (
                    <circle
                      r={38}
                      fill="none"
                      stroke="#EF4444"
                      strokeWidth={2}
                      className="animate-pulse-ring"
                    />
                  )}

                  <rect
                    x={-68}
                    y={-26}
                    width={136}
                    height={52}
                    rx={node.kind === 'infra' ? 8 : 22}
                    className="fill-white dark:fill-[#111827] transition-all"
                    stroke={strokeColor}
                    strokeWidth={isSelected || isOrigin ? 2.5 : 1.5}
                  />

                  <text
                    y={-5}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="600"
                    className="fill-slate-900 dark:fill-slate-100"
                  >
                    {node.label}
                  </text>
                  <text
                    y={13}
                    textAnchor="middle"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                    fill={
                      isOrigin
                        ? '#EF4444'
                        : isImpacted
                          ? '#F59E0B'
                          : '#94A3B8'
                    }
                  >
                    {node.criticality} · {tel?.learnedProb ?? node.baseFailureProb}% risk
                  </text>

                  {/* Incident count pill */}
                  {(tel?.incidentCount ?? 0) > 0 && (
                    <g transform="translate(56, -24)">
                      <circle r={10} fill={isOrigin || isHotspot ? '#EF4444' : '#1F2937'} stroke={strokeColor} strokeWidth={1} />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize="9"
                        fontFamily="JetBrains Mono, monospace"
                        fontWeight="700"
                        fill="#FFFFFF"
                      >
                        {tel?.incidentCount}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </Card>

      {/* Slide-over Impact Inspector Drawer */}
      {(selectedNode || selectedEdge) && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/45"
          onClick={() => {
            setSelectedNode(null);
            setSelectedEdge(null);
          }}
        >
          <div
            className="w-full max-w-md h-full bg-white dark:bg-[#111827] border-l border-slate-200 dark:border-[#1F2937] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {selectedNode && (
              <>
                <div className="px-5 py-4 border-b border-slate-200 dark:border-[#1F2937] flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      {selectedNode.kind === 'infra' ? (
                        <Database className="w-4 h-4 text-[#3B82F6]" />
                      ) : (
                        <Cpu className="w-4 h-4 text-emerald-500" />
                      )}
                      <span className="font-mono text-xs uppercase text-slate-400">
                        {selectedNode.kind} · {selectedNode.criticality}
                      </span>
                    </div>
                    <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                      {selectedNode.label}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {selectedNode.description}
                    </p>
                  </div>
                  <button
                    onClick={() => setSelectedNode(null)}
                    className="p-1 rounded hover:bg-slate-100 dark:hover:bg-[#162033] text-slate-400"
                    aria-label="Close node inspector"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-5 space-y-5">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19]">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Learned Failure Prob.
                      </div>
                      <div className="mt-1 font-mono text-lg font-bold text-amber-500">
                        {nodeTelemetry.get(selectedNode.id)?.learnedProb}%
                      </div>
                    </div>
                    <div className="p-3 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19]">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        SLA Target
                      </div>
                      <div className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-white">
                        {selectedNode.slaTarget}
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                      Blast Radius if {selectedNode.label} Degrades
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedNodeBlast?.impactedNodeIds.map((id) => (
                        <span
                          key={id}
                          className={`font-mono text-[11px] px-2 py-0.5 rounded border ${
                            id === selectedNode.id
                              ? 'bg-red-500/15 text-red-500 border-red-500/30'
                              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25'
                          }`}
                        >
                          {nodeMap.get(id)?.label ?? id}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                      Historical Incidents (
                      {nodeTelemetry.get(selectedNode.id)?.matchingMemories.length ?? 0})
                    </h4>
                    <div className="space-y-2">
                      {(nodeTelemetry.get(selectedNode.id)?.matchingMemories ?? []).length === 0 ? (
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          No episodic failures recorded on this node yet.
                        </div>
                      ) : (
                        nodeTelemetry.get(selectedNode.id)?.matchingMemories.map((m) => (
                          <div
                            key={m.id}
                            className="p-2.5 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19]"
                          >
                            <div className="flex items-center justify-between">
                              <button
                                onClick={() => openDeploymentInspector(m.deployId)}
                                className="font-mono text-xs font-semibold text-[#0078D4] dark:text-[#60A5FA] hover:underline"
                              >
                                {m.deployId} · {m.incidentId}
                              </button>
                              <span className="font-mono text-[11px] text-slate-400">
                                {m.mttrMinutes}m MTTR
                              </span>
                            </div>
                            <div className="mt-1 text-xs font-medium text-slate-800 dark:text-slate-200">
                              {m.title}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                      Recommended Guardrails & Active Rules
                    </h4>
                    <ul className="space-y-2">
                      {selectedNode.guardrails.map((g, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300"
                        >
                          <Shield className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{g}</span>
                        </li>
                      ))}
                      {proceduralRules
                        .filter((r) => r.enabled && r.targetNodes.includes(selectedNode.id))
                        .map((r) => (
                          <li
                            key={r.id}
                            className="flex items-start gap-2 text-xs text-[#0078D4] dark:text-[#60A5FA]"
                          >
                            <Activity className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>
                              <strong className="font-mono">{r.id}</strong>: {r.name}
                            </span>
                          </li>
                        ))}
                    </ul>
                  </div>
                </div>
              </>
            )}

            {selectedEdge && (
              <>
                <div className="px-5 py-4 border-b border-slate-200 dark:border-[#1F2937] flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-mono text-[#3B82F6]">
                      <Info className="w-4 h-4" />
                      DEPENDENCY EDGE
                    </div>
                    <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                      {nodeMap.get(selectedEdge.source)?.label} →{' '}
                      {nodeMap.get(selectedEdge.target)?.label}
                    </h3>
                  </div>
                  <button
                    onClick={() => setSelectedEdge(null)}
                    className="p-1 rounded hover:bg-slate-100 dark:hover:bg-[#162033] text-slate-400"
                    aria-label="Close edge inspector"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-5 space-y-4">
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    {selectedEdge.description}
                  </p>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="p-3 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19]">
                      <div className="text-[10px] uppercase text-slate-400">Protocol</div>
                      <div className="mt-1 font-mono text-xs font-semibold">
                        {selectedEdge.protocol}
                      </div>
                    </div>
                    <div className="p-3 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19]">
                      <div className="text-[10px] uppercase text-slate-400">Latency Budget</div>
                      <div className="mt-1 font-mono text-xs font-semibold">
                        {selectedEdge.latencyBudgetMs}ms
                      </div>
                    </div>
                    <div className="p-3 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19]">
                      <div className="text-[10px] uppercase text-slate-400">Amplification</div>
                      <div className="mt-1 font-mono text-xs font-semibold text-amber-500">
                        {selectedEdge.failureAmplification}x
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
