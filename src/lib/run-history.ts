/** Reusing the settings of past training runs, and comparing their scores. */
import { RunHistory, RunPrefill, TrainingRun } from '@/types/run';

export function formatRunDate(run: TrainingRun): string {
  return run.createdAt
    ? run.createdAt.toLocaleString([], {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : 'Unknown date';
}

/** Settings to repeat one run. */
export function rerunPrefill(run: TrainingRun): RunPrefill {
  return {
    settings: run.settings,
    isRerun: true,
    source: `Same settings as the run from ${formatRunDate(run)}. This starts a new training machine, and the earlier run is kept.`,
  };
}

/**
 * Settings to start a new run from: this task's last run that finished, then
 * its last run of any kind, then another task in the same project.
 */
export function newRunPrefill(
  history: RunHistory | undefined
): RunPrefill | null {
  const run =
    history?.runs.find((r) => r.status === 'completed') ?? history?.runs[0];
  if (run) {
    return {
      settings: run.settings,
      isRerun: false,
      source: `Filled in from this task's run on ${formatRunDate(run)}.`,
    };
  }
  if (history?.suggested) {
    return {
      settings: history.suggested.settings,
      isRerun: false,
      source: `Filled in from "${history.suggested.taskName}", another task in this project.`,
    };
  }
  return null;
}

/** The highest score of a run, or null if it has none. */
export function bestScore(run: TrainingRun): [string, number] | null {
  return Object.entries(run.scores).reduce<[string, number] | null>(
    (best, entry) => (best === null || entry[1] > best[1] ? entry : best),
    null
  );
}

/**
 * Why the scores of these runs may differ for reasons other than their data and
 * settings, or null when the same training code produced all of them.
 */
export function versionWarning(runs: TrainingRun[]): string | null {
  const versions = new Set(runs.map((run) => run.trainingVersion));
  if (versions.has(null)) {
    return 'At least one of these runs is from before Nexus recorded its training code version. Scores may differ because the code changed, not the data.';
  }
  return versions.size > 1
    ? 'These runs used different versions of the training code. Scores may differ because the code changed, not the data.'
    : null;
}
