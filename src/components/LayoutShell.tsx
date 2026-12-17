import React, { useState } from 'react';
import {
  Activity,
  Brain,
  GitBranch,
  Layers,
  Menu,
  Moon,
  Network,
  RotateCcw,
  Search,
  Shield,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { getFoundryConfig } from '../engine/foundryAdapter';
import { useAegis } from '../state/AegisContext';
import { AgentRunMode, ViewId } from '../types/aegis';

const NAV_ITEMS: Array<{
  id: ViewId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'command-center', label: 'Command Center', shortLabel: 'Overview', icon: Activity },
  { id: 'simulator', label: 'Pre-Flight Simulator', shortLabel: 'Simulator', icon: ShieldCheck },
  { id: 'topology', label: 'Blast-Radius Graph', shortLabel: 'Topology', icon: Network },
  { id: 'memory-vault', label: 'Agent Memory Vault', shortLabel: 'Memory', icon: Brain },
  { id: 'deployments', label: 'Deployment History', shortLabel: 'History', icon: GitBranch },
  { id: 'architecture', label: 'Microsoft Architecture', shortLabel: 'Platform', icon: Layers },
];

const RUN_MODES: AgentRunMode[] = ['Read-Only', 'Review Gate', 'Autonomous Canary'];

export function LayoutShell({ children }: { children: React.ReactNode }) {
  const {
    activeView,
    setActiveView,
    theme,
    toggleTheme,
    runMode,
    setRunMode,
    setCommandPaletteOpen,
    resetDemo,
    metrics,
    preferLiveApi,
    setPreferLiveApi,
  } = useAegis();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [resetToast, setResetToast] = useState(false);
  const foundryCfg = getFoundryConfig();

  const handleReset = () => {
    resetDemo();
    setResetToast(true);
    setTimeout(() => setResetToast(false), 2200);
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Navigation Rail */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 shrink-0 border-r border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#0F1422] flex flex-col transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200 dark:border-[#1F2937]">
          <button
            onClick={() => {
              setActiveView('command-center');
              setMobileMenuOpen(false);
            }}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="w-8 h-8 rounded-lg bg-[#0078D4] flex items-center justify-center text-white shadow-sm">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-slate-900 dark:text-white leading-none">
                AegisDeploy
              </div>
              <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                PIPELINE MEMORY AGENT
              </div>
            </div>
          </button>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1 rounded text-slate-400 hover:text-slate-200"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Main navigation">
          <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Control Plane
          </div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveView(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#0078D4]/12 text-[#0078D4] dark:bg-[#0078D4]/20 dark:text-[#60A5FA] border border-[#0078D4]/25'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#162033] border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'memory-vault' && (
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#1F2937] text-slate-600 dark:text-slate-300">
                    {metrics.activeMemoryPatterns}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Engine Adapter Status Footer */}
        <div className="p-3 border-t border-slate-200 dark:border-[#1F2937] space-y-2.5">
          <div className="p-2.5 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#0B0F19]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                Inference Adapter
              </span>
              <span
                className={`w-2 h-2 rounded-full ${
                  preferLiveApi && foundryCfg.isLiveConfigured
                    ? 'bg-blue-500 animate-pulse'
                    : 'bg-emerald-500'
                }`}
              />
            </div>
            <div className="mt-1 font-mono text-[10px] text-slate-500 dark:text-slate-400">
              {preferLiveApi && foundryCfg.isLiveConfigured
                ? 'Live Foundry API'
                : 'Demo Mode (Local Engine)'}
            </div>
            <button
              onClick={() => setPreferLiveApi(!preferLiveApi)}
              className="mt-2 w-full text-left font-mono text-[10px] text-[#0078D4] dark:text-[#60A5FA] hover:underline"
              title={
                foundryCfg.isLiveConfigured
                  ? `Connected to ${foundryCfg.endpoint}`
                  : 'VITE_AZURE_FOUNDRY_ENDPOINT unset — local deterministic engine active'
              }
            >
              {foundryCfg.isLiveConfigured
                ? preferLiveApi
                  ? 'Switch to Local Engine'
                  : 'Switch to Live Foundry API'
                : 'Foundry Endpoint: Local Fallback'}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Command Bar */}
        <header className="sticky top-0 z-30 h-14 px-4 lg:px-6 border-b border-slate-200 dark:border-[#1F2937] bg-white/90 dark:bg-[#0B0F19]/90 backdrop-blur-md flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border border-slate-200 dark:border-[#1F2937] text-slate-600 dark:text-slate-300 shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Environment Badge */}
            <div className="hidden xl:inline-flex items-center gap-2 px-2.5 py-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-mono text-[11px] font-semibold shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              PROD-US-EAST / DEMO LIVE
            </div>

            {/* Global Search Trigger */}
            <button
              onClick={() => setCommandPaletteOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#111827] hover:bg-slate-100 dark:hover:bg-[#162033] text-xs text-slate-500 dark:text-slate-400 transition-colors w-full max-w-[270px] min-w-0 justify-between"
            >
              <span className="flex items-center gap-2 truncate min-w-0">
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Search incidents, rules, deploys...</span>
              </span>
              <kbd className="hidden xl:inline-block font-mono text-[10px] px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 shrink-0">
                Ctrl+K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Agent Run Mode Selector */}
            <div className="hidden lg:flex items-center rounded-lg border border-slate-200 dark:border-[#1F2937] bg-slate-50 dark:bg-[#111827] p-0.5">
              {RUN_MODES.map((mode) => {
                const active = runMode === mode;
                return (
                  <button
                    key={mode}
                    onClick={() => setRunMode(mode)}
                    title={`Set Agent Run Mode to ${mode}`}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                      active
                        ? mode === 'Autonomous Canary'
                          ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400 font-semibold'
                          : mode === 'Review Gate'
                            ? 'bg-[#0078D4] text-white font-semibold'
                            : 'bg-slate-200 dark:bg-[#1F2937] text-slate-900 dark:text-white font-semibold'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>

            {/* Mobile/Tablet Run Mode Select */}
            <select
              aria-label="Agent Run Mode"
              value={runMode}
              onChange={(e) => setRunMode(e.target.value as AgentRunMode)}
              className="lg:hidden text-xs rounded-lg border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] px-2 py-1.5 text-slate-700 dark:text-slate-200"
            >
              {RUN_MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            {/* Light / Dark Mode Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] hover:bg-slate-100 dark:hover:bg-[#162033] text-slate-600 dark:text-slate-300 transition-colors"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Reset Demo Button */}
            <button
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#1F2937] bg-white dark:bg-[#111827] hover:bg-slate-100 dark:hover:bg-[#162033] text-xs font-medium text-slate-600 dark:text-slate-300 transition-colors"
              title="Reset Demo state to baseline seeded dataset"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {resetToast ? 'Demo Reset!' : 'Reset Demo'}
              </span>
            </button>
          </div>
        </header>

        {/* Page Container */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
