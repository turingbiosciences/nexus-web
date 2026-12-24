'use client';

import { useMemo } from 'react';
import { algorithmLabel } from '@/lib/job-activity';
import { formatRunDate, versionWarning } from '@/lib/run-history';
import { cn } from '@/lib/utils';
import { TrainingRun } from '@/types/run';

function onOff(value: boolean | null): string {
  if (value === null) return 'Not recorded';
  return value ? 'On' : 'Off';
}

const SETTING_ROWS: { label: string; value: (run: TrainingRun) => string }[] = [
  {
    label: 'Dataset',
    value: ({ settings }) => settings.filename ?? 'Deleted dataset',
  },
  { label: 'Target column', value: ({ settings }) => settings.targetColumn },
  {
    label: 'Excluded columns',
    value: ({ settings }) => settings.excludeColumns.join(', ') || 'None',
  },
  { label: 'Quick Test', value: ({ settings }) => onOff(settings.earlyStop) },
  {
    label: 'Parsimonious Re-run',
    value: ({ settings }) => onOff(settings.enableParsimonious),
  },
  {
    label: 'Training code',
    value: ({ trainingVersion }) => trainingVersion ?? 'Not recorded',
  },
];

/** A score, and how far it moved from the oldest run's. */
function Score({ score, base }: { score?: number; base?: number }) {
  if (score === undefined) return <>–</>;
  // Rounded first, so that a change too small to see reads as no change.
  const change = base === undefined ? null : Number((score - base).toFixed(4));
  return (
    <>
      {score.toFixed(4)}
      {change !== null && (
        <span
          className={cn(
            'ml-2 text-xs',
            change > 0 && 'text-green-700',
            change < 0 && 'text-red-700',
            change === 0 && 'text-gray-500'
          )}
        >
          {change === 0
            ? 'no change'
            : `${change > 0 ? '+' : '−'}${Math.abs(change).toFixed(4)}`}
        </span>
      )}
    </>
  );
}

interface RunComparisonProps {
  /** Two or more runs, oldest first. */
  runs: TrainingRun[];
}

/** Runs side by side. Changes are measured from the oldest one. */
export function RunComparison({ runs }: RunComparisonProps) {
  const [oldest] = runs;
  const warning = versionWarning(runs);
  const models = useMemo(
    () =>
      [...new Set(runs.flatMap((run) => Object.keys(run.scores)))].sort(
        (a, b) => a.localeCompare(b)
      ),
    [runs]
  );

  return (
    <section
      aria-label="Run comparison"
      className="mt-4 border-t border-gray-200 pt-4"
    >
      <h4 className="font-semibold text-gray-900 mb-2">Comparison</h4>
      {warning && (
        <p className="mb-3 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {warning}
        </p>
      )}
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm text-gray-900">
          <thead>
            <tr className="border-b border-gray-200 text-left">
              <th className="py-2 pr-4 font-medium text-gray-600">Run</th>
              {runs.map((run) => (
                <th
                  key={run.jobId}
                  className="py-2 pr-4 font-medium whitespace-nowrap"
                >
                  {formatRunDate(run)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {SETTING_ROWS.map(({ label, value }) => (
              <tr key={label} className="align-top">
                <th className="py-2 pr-4 text-left font-normal text-gray-600">
                  {label}
                </th>
                {runs.map((run) => (
                  <td
                    key={run.jobId}
                    className={cn(
                      'py-2 pr-4 break-words',
                      value(run) !== value(oldest) && 'font-semibold'
                    )}
                  >
                    {value(run)}
                  </td>
                ))}
              </tr>
            ))}
            {models.map((model) => (
              <tr key={model}>
                <th className="py-2 pr-4 text-left font-normal text-gray-600">
                  {algorithmLabel(model)} AUROC
                </th>
                {runs.map((run) => (
                  <td
                    key={run.jobId}
                    className="py-2 pr-4 whitespace-nowrap tabular-nums"
                  >
                    <Score
                      score={run.scores[model]}
                      base={run === oldest ? undefined : oldest.scores[model]}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
