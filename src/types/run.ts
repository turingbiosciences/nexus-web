/** What a training run was started with. */
export interface RunSettings {
  fileId: string;
  /** Null when the dataset has since been deleted. */
  filename: string | null;
  targetColumn: string;
  excludeColumns: string[];
  excludeRows: number[];
  /** Null for runs from before this was recorded. */
  earlyStop: boolean | null;
  /** Null for runs from before this was recorded. */
  enableParsimonious: boolean | null;
}

/** One past training run, without its full results. */
export interface TrainingRun {
  jobId: string;
  status: string;
  createdAt: Date | null;
  completedAt: Date | null;
  error: string | null;
  bestModel: string | null;
  /** ROC AUC on the test samples, by model. */
  scores: Record<string, number>;
  /** Which training code ran. Null for runs from before it was recorded. */
  trainingVersion: string | null;
  settings: RunSettings;
}

export interface RunHistory {
  /** Newest first. */
  runs: TrainingRun[];
  totalCount: number;
  /**
   * Settings last used by another task in the same project. Only present when
   * this task has no runs of its own.
   */
  suggested: { taskName: string; settings: RunSettings } | null;
}

/** Settings to open the run dialog with. */
export interface RunPrefill {
  settings: RunSettings;
  /** Repeating one run, so its dataset is chosen as well. */
  isRerun: boolean;
  /** Tells the user where the settings came from. */
  source: string;
}
