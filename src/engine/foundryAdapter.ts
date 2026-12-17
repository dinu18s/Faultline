import { PreFlightAnalysisResult } from '../types/aegis';
import { AnalyzeInput, KnowledgeBase, analyzePreFlight } from './riskEngine';

export interface FoundryAdapterConfig {
  endpoint: string;
  modelDeployment: string;
  isLiveConfigured: boolean;
}

export function getFoundryConfig(): FoundryAdapterConfig {
  const endpoint = import.meta.env.VITE_AZURE_FOUNDRY_ENDPOINT || '';
  const modelDeployment = import.meta.env.VITE_MODEL_DEPLOYMENT || 'gpt-4o-aegis-reasoning';
  return {
    endpoint,
    modelDeployment,
    isLiveConfigured: Boolean(endpoint && endpoint.trim().length > 0),
  };
}

/**
 * Clean service adapter for Microsoft Foundry Agent Service + Agent Framework.
 * Falls back transparently to the deterministic local Risk & Memory Engine
 * when VITE_AZURE_FOUNDRY_ENDPOINT is unset or unreachable.
 */
export async function executePreflightAnalysis(
  input: AnalyzeInput,
  kb: KnowledgeBase,
  preferLiveApi: boolean
): Promise<PreFlightAnalysisResult> {
  const cfg = getFoundryConfig();

  if (preferLiveApi && cfg.isLiveConfigured) {
    try {
      const response = await fetch(`${cfg.endpoint.replace(/\/$/, '')}/api/preflight/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Aegis-Model-Deployment': cfg.modelDeployment,
        },
        body: JSON.stringify({
          branch: input.branch ?? 'HEAD',
          author: input.author ?? 'ci-bot',
          changeTypeHint: input.changeTypeHint,
          files: input.files ?? [],
          diff: input.diff,
          memoryContextCount: kb.episodicMemories.length,
          activeRuleCount: kb.proceduralRules.filter((r) => r.enabled).length,
        }),
      });

      if (response.ok) {
        const remote = (await response.json()) as PreFlightAnalysisResult;
        return {
          ...remote,
          engineMode: 'Live Foundry API',
        };
      }
    } catch {
      // Graceful fallback to deterministic local engine
    }
  }

  return analyzePreFlight(
    {
      ...input,
      engineMode: 'Demo Mode (Local Engine)',
    },
    kb
  );
}
