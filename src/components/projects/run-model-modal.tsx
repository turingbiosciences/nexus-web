'use client';

import { useState, useEffect, useMemo } from 'react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { useDatasets } from '@/lib/queries/datasets';
import { Loader2 } from 'lucide-react';
import { RunPrefill } from '@/types/run';

/** The choices made in the dialog. */
export interface RunRequest {
  datasetId: string;
  targetColumn: string;
  excludeColumns: string[];
  excludeRows: number[];
  earlyStop: boolean;
  enableParsimonious: boolean;
}

interface RunModelModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  onConfirm: (request: RunRequest) => void;
  /** Settings from an earlier run to start from. */
  prefill?: RunPrefill | null;
}

export function RunModelModal({
  isOpen,
  onClose,
  projectId,
  onConfirm,
  prefill = null,
}: RunModelModalProps) {
  const [selectedDatasetId, setSelectedDatasetId] = useState<string>('');
  const [targetColumn, setTargetColumn] = useState<string>('');
  const [excludeColumns, setExcludeColumns] = useState<string>('');
  const [earlyStop, setEarlyStop] = useState<boolean>(false);
  // The parsimonious re-run is the recommended path, so it is opt-out.
  const [enableParsimonious, setEnableParsimonious] = useState<boolean>(true);

  // All of them, because a re-run can use an old dataset.
  const { data: datasetsData, isLoading } = useDatasets(projectId, {
    enabled: isOpen,
  });

  // Memoize sorted datasets to prevent O(N log N) sorting on every render
  const datasets = useMemo(() => {
    return Array.isArray(datasetsData)
      ? [...datasetsData].sort(
          (a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime()
        )
      : [];
  }, [datasetsData]);

  const saved = prefill?.settings;
  const isRerun = prefill?.isRerun ?? false;

  // Start from the saved settings, or empty, each time the dialog opens. Only a
  // re-run chooses the dataset: a new run is usually for a different one.
  useEffect(() => {
    if (isOpen) {
      setSelectedDatasetId(isRerun && saved ? saved.fileId : '');
      setTargetColumn(saved?.targetColumn ?? '');
      setExcludeColumns(saved?.excludeColumns.join(', ') ?? '');
      setEarlyStop(saved?.earlyStop ?? false);
      setEnableParsimonious(saved?.enableParsimonious ?? true);
    }
  }, [isOpen, isRerun, saved]);

  // The saved dataset may have been deleted since.
  const hasSelection = datasets.some((d) => d.id === selectedDatasetId);
  const savedDatasetIsGone =
    isRerun && !isLoading && !datasets.some((d) => d.id === saved?.fileId);
  const hasUnrecordedOptions =
    saved && (saved.earlyStop === null || saved.enableParsimonious === null);

  const canConfirm = hasSelection && targetColumn.trim().length > 0;

  const handleConfirm = () => {
    if (canConfirm) {
      // Parse comma-separated exclude columns into array
      const excludeColumnsArray = excludeColumns
        .split(',')
        .map((col) => col.trim())
        .filter((col) => col.length > 0);

      onConfirm({
        datasetId: selectedDatasetId,
        targetColumn,
        excludeColumns: excludeColumnsArray,
        // Row numbers only mean something in the file they were chosen for.
        excludeRows:
          isRerun && saved?.fileId === selectedDatasetId
            ? saved.excludeRows
            : [],
        earlyStop,
        enableParsimonious,
      });
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isRerun ? 'Re-run Training' : 'Start ML Training'}
    >
      <div className="space-y-6">
        {prefill && (
          <div className="rounded-md border border-brand-200 bg-brand-50 p-3 text-sm text-brand-900 space-y-1">
            <p>{prefill.source}</p>
            {hasUnrecordedOptions && (
              <p>
                That run didn&apos;t save its Quick Test and Parsimonious Re-run
                choices, so check those two below.
              </p>
            )}
          </div>
        )}

        {/* Dataset Selection */}
        <div>
          <label
            htmlFor="dataset-select"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Select Dataset
          </label>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
            </div>
          ) : datasets && datasets.length > 0 ? (
            <select
              id="dataset-select"
              value={selectedDatasetId}
              onChange={(e) => setSelectedDatasetId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500 text-gray-900 text-xs"
            >
              <option value="" className="text-gray-600">
                Choose a dataset...
              </option>
              {datasets.map((dataset) => (
                <option key={dataset.id} value={dataset.id}>
                  {dataset.filename} ({(dataset.size / 1024 / 1024).toFixed(2)}{' '}
                  MB) - {dataset.uploadedAt.toLocaleDateString()}{' '}
                  {dataset.uploadedAt.toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </option>
              ))}
            </select>
          ) : (
            <p className="text-sm text-gray-500 py-4">
              No datasets available. Please upload a dataset first.
            </p>
          )}
          {savedDatasetIsGone && datasets.length > 0 && (
            <p className="mt-1 text-xs text-amber-700">
              The dataset from that run has been deleted. Choose another one.
            </p>
          )}
        </div>

        {/* Target Column Input */}
        <div>
          <label
            htmlFor="target-column"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Target Column
          </label>
          <input
            id="target-column"
            type="text"
            value={targetColumn}
            onChange={(e) => setTargetColumn(e.target.value)}
            placeholder="Enter target column name"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500 text-gray-900 placeholder:text-gray-600"
            disabled={!hasSelection}
          />
          <p className="mt-1 text-xs text-gray-500">
            The column name in your dataset to use as the prediction target
          </p>
        </div>

        {/* Exclude Columns Input */}
        <div>
          <label
            htmlFor="exclude-columns"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Exclude Columns (Optional)
          </label>
          <input
            id="exclude-columns"
            type="text"
            value={excludeColumns}
            onChange={(e) => setExcludeColumns(e.target.value)}
            placeholder="e.g., ID, timestamp, patient_name"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500 text-gray-900 placeholder:text-gray-600"
            disabled={!hasSelection}
          />
          <p className="mt-1 text-xs text-gray-500">
            Comma-separated list of column names to exclude from training
          </p>
        </div>

        {/* Quick Test Toggle */}
        <div className="flex items-start gap-3 pt-2">
          <input
            id="early-stop"
            type="checkbox"
            checked={earlyStop}
            onChange={(e) => setEarlyStop(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
          />
          <label htmlFor="early-stop" className="text-sm cursor-pointer">
            <span className="font-medium text-gray-700">Quick Test</span>
            <p className="text-xs text-gray-500 mt-0.5">
              Stop early when ROC AUC reaches 1.0. Faster but skips full ECE /
              pMad comparison across all configurations.
            </p>
          </label>
        </div>

        {/* Parsimonious Re-run Toggle */}
        <div className="flex items-start gap-3">
          <input
            id="enable-parsimonious"
            type="checkbox"
            checked={enableParsimonious}
            onChange={(e) => setEnableParsimonious(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
          />
          <label
            htmlFor="enable-parsimonious"
            className="text-sm cursor-pointer"
          >
            <span className="font-medium text-gray-700">
              Parsimonious Re-run
            </span>
            <p className="text-xs text-gray-500 mt-0.5">
              After the main run, retrain using only the features that converge
              across all models. Confirms a true signal rather than
              model-specific noise, at the cost of extra training time.
            </p>
          </label>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end gap-3 pt-4">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleConfirm} disabled={!canConfirm}>
            {isRerun ? 'Start re-run' : 'Confirm'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
