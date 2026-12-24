/**
 * Query hook for a task's past training runs and the settings each one used.
 */

import { RunHistory, RunSettings } from '@/types/run';
import { mockRunHistory } from '@/lib/mock-runs';
import { createAuthQuery } from './create-auth-query';

/** The most the API returns. Each entry is small. */
const MAX_RUNS = 50;

interface ApiRunSettings {
  file_id: string;
  filename: string | null;
  target_column: string;
  exclude_columns: string[];
  exclude_rows: number[];
  early_stop_on_perfect_auc: boolean | null;
  enable_parsimonious: boolean | null;
}

interface ApiRunHistory {
  total_count: number;
  runs: {
    job_id: string;
    status: string;
    created_at: string | null;
    completed_at: string | null;
    error: string | null;
    best_model: string | null;
    scores: Record<string, number>;
    training_version: string | null;
    settings: ApiRunSettings;
  }[];
  suggested: { project_name: string; settings: ApiRunSettings } | null;
}

function toSettings(api: ApiRunSettings): RunSettings {
  return {
    fileId: api.file_id,
    filename: api.filename,
    targetColumn: api.target_column,
    excludeColumns: api.exclude_columns,
    excludeRows: api.exclude_rows,
    earlyStop: api.early_stop_on_perfect_auc,
    enableParsimonious: api.enable_parsimonious,
  };
}

function toRunHistory(api: ApiRunHistory): RunHistory {
  return {
    totalCount: api.total_count,
    runs: api.runs.map((run) => ({
      jobId: run.job_id,
      status: run.status,
      createdAt: run.created_at ? new Date(run.created_at) : null,
      completedAt: run.completed_at ? new Date(run.completed_at) : null,
      error: run.error,
      bestModel: run.best_model,
      scores: run.scores,
      trainingVersion: run.training_version,
      settings: toSettings(run.settings),
    })),
    suggested: api.suggested && {
      taskName: api.suggested.project_name,
      settings: toSettings(api.suggested.settings),
    },
  };
}

export const useRuns = createAuthQuery<RunHistory, ApiRunHistory>({
  queryKeyPrefix: 'runs',
  getEndpoint: (projectId) =>
    `/projects/${projectId}/training/runs?limit=${MAX_RUNS}`,
  fetchMock: async (projectId) => mockRunHistory(projectId),
  transformResponse: toRunHistory,
  refetchOnMount: 'always',
});
