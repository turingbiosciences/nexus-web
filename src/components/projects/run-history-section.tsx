'use client';

import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { RunComparison } from '@/components/projects/run-comparison';
import { algorithmLabel } from '@/lib/job-activity';
import { bestScore, formatRunDate } from '@/lib/run-history';
import { cn } from '@/lib/utils';
import { RunHistory, TrainingRun } from '@/types/run';

/** Runs shown before "Show all" is clicked. */
const COLLAPSED_COUNT = 5;
/** More columns than this do not fit beside each other. */
const MAX_COMPARED = 4;

const STATUS_STYLES: Record<string, string> = {
  completed: 'bg-green-100 text-green-800',
  failed: 'bg-red-100 text-red-800',
  cancelled: 'bg-gray-100 text-gray-800',
};

interface RunHistorySectionProps {
  history: RunHistory | undefined;
  isError: boolean;
  /** A run is in progress, so another cannot be started. */
  isRunning: boolean;
  onRerun: (run: TrainingRun) => void;
}

/** Past runs of a task, failed ones included, to repeat or compare. */
export function RunHistorySection({
  history,
  isError,
  isRunning,
  onRerun,
}: RunHistorySectionProps) {
  const [showAll, setShowAll] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const runs = useMemo(() => history?.runs ?? [], [history]);
  // Oldest first, so the comparison reads left to right in time.
  const compared = useMemo(
    () => runs.filter((run) => selectedIds.includes(run.jobId)).reverse(),
    [runs, selectedIds]
  );

  if (isError && !history) {
    return (
      <div className="card">
        <h3 className="card-title">Run History</h3>
        <p className="text-sm text-gray-600">
          Past runs couldn&apos;t be loaded. Refresh the page to try again.
        </p>
      </div>
    );
  }
  if (!history || runs.length === 0) return null;

  const visible = showAll ? runs : runs.slice(0, COLLAPSED_COUNT);
  const notLoaded = history.totalCount - runs.length;
  const canCompare = runs.filter(bestScore).length > 1;

  const toggle = (jobId: string) =>
    setSelectedIds((ids) =>
      ids.includes(jobId) ? ids.filter((id) => id !== jobId) : [...ids, jobId]
    );

  return (
    <div className="card">
      <h3 className="card-title">Run History</h3>
      {canCompare && (
        <p className="text-sm text-gray-600 mb-3">
          Select two to four runs to compare their scores.
        </p>
      )}
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-left text-gray-600">
              {canCompare && (
                <th className="py-2 pr-3 font-medium">
                  <span className="sr-only">Compare</span>
                </th>
              )}
              <th className="py-2 pr-4 font-medium">Started</th>
              <th className="py-2 pr-4 font-medium">Status</th>
              <th className="py-2 pr-4 font-medium">Dataset</th>
              <th className="py-2 pr-4 font-medium">Target</th>
              <th className="py-2 pr-4 font-medium">Best AUROC</th>
              <th className="py-2 font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {visible.map((run) => {
              const best = bestScore(run);
              const date = formatRunDate(run);
              const isSelected = selectedIds.includes(run.jobId);
              return (
                <tr key={run.jobId} className="align-top text-gray-900">
                  {canCompare && (
                    <td className="py-3 pr-3">
                      <input
                        type="checkbox"
                        aria-label={`Compare the run from ${date}`}
                        checked={isSelected}
                        disabled={
                          !best ||
                          (!isSelected && compared.length >= MAX_COMPARED)
                        }
                        onChange={() => toggle(run.jobId)}
                        className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500 disabled:opacity-40"
                      />
                    </td>
                  )}
                  <td className="py-3 pr-4 whitespace-nowrap">{date}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={cn(
                        'rounded px-2 py-0.5 text-xs font-medium capitalize',
                        STATUS_STYLES[run.status] ??
                          'bg-brand-100 text-brand-800'
                      )}
                    >
                      {run.status}
                    </span>
                    {run.error && (
                      <p className="mt-1 max-w-52 break-words text-xs text-red-700">
                        {run.error}
                      </p>
                    )}
                  </td>
                  <td className="py-3 pr-4">
                    {run.settings.filename ?? (
                      <span className="text-gray-500">Deleted dataset</span>
                    )}
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs leading-5">
                    {run.settings.targetColumn}
                  </td>
                  <td className="py-3 pr-4 whitespace-nowrap">
                    {best
                      ? `${best[1].toFixed(4)} (${algorithmLabel(best[0])})`
                      : '–'}
                  </td>
                  <td className="py-2 text-right">
                    <Button
                      variant="outline"
                      size="xs"
                      disabled={isRunning}
                      onClick={() => onRerun(run)}
                      aria-label={`Re-run the run from ${date}`}
                    >
                      <RotateCcw className="h-3 w-3 mr-1" />
                      Re-run
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {runs.length > COLLAPSED_COUNT && (
        <Button
          variant="link"
          size="sm"
          className="px-0"
          onClick={() => setShowAll(!showAll)}
        >
          {showAll ? 'Show fewer' : `Show all ${runs.length} runs`}
        </Button>
      )}
      {showAll && notLoaded > 0 && (
        <p className="text-xs text-gray-500">
          {notLoaded} older {notLoaded === 1 ? 'run is' : 'runs are'} not
          listed.
        </p>
      )}

      {compared.length > 1 && <RunComparison runs={compared} />}
    </div>
  );
}
