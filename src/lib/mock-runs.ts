import { mockProjects } from '@/lib/mock-data';
import { RunHistory, TrainingRun } from '@/types/run';

const HOUR = 60 * 60 * 1000;

/** Made-up past runs for a sample task: two that finished and one that failed. */
export function mockRunHistory(projectId: string): RunHistory {
  const dataset = mockProjects.find((p) => p.id === projectId)?.datasets?.[0];
  if (!dataset) return { runs: [], totalCount: 0, suggested: null };

  const run = (
    id: string,
    hoursAgo: number,
    details: Partial<TrainingRun>
  ): TrainingRun => ({
    jobId: `${projectId}-${id}`,
    status: 'completed',
    createdAt: new Date(Date.now() - hoursAgo * HOUR),
    completedAt: new Date(Date.now() - (hoursAgo - 1) * HOUR),
    error: null,
    bestModel: 'xgboost',
    scores: {},
    trainingVersion: null,
    settings: {
      fileId: dataset.id,
      filename: dataset.filename,
      targetColumn: 'outcome',
      excludeColumns: ['sample_id', 'site'],
      excludeRows: [],
      earlyStop: false,
      enableParsimonious: true,
    },
    ...details,
  });

  const runs = [
    run('run-3', 3, {
      scores: { xgboost: 0.912, catboost: 0.905, random_forest: 0.881 },
      trainingVersion: '0.1.22+5f0c1a7e',
    }),
    run('run-2', 27, {
      status: 'failed',
      completedAt: null,
      bestModel: null,
      error: 'Training failed: the worker stopped responding',
    }),
    run('run-1', 75, {
      scores: { xgboost: 0.934, catboost: 0.902, random_forest: 0.879 },
    }),
  ];
  return { runs, totalCount: runs.length, suggested: null };
}
