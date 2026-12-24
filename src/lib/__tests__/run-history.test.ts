import {
  bestScore,
  formatRunDate,
  newRunPrefill,
  rerunPrefill,
  versionWarning,
} from '../run-history';
import { mockRunHistory } from '../mock-runs';

const { runs } = mockRunHistory('1');
const [latest, failed, oldest] = runs;

describe('newRunPrefill', () => {
  it('prefers the last run that finished over a newer failure', () => {
    const history = { runs: [failed, oldest], totalCount: 2, suggested: null };
    expect(newRunPrefill(history)?.settings).toBe(oldest.settings);
  });

  it('uses a failed run when nothing has finished', () => {
    const history = { runs: [failed], totalCount: 1, suggested: null };
    expect(newRunPrefill(history)?.settings).toBe(failed.settings);
  });

  it('borrows from another task when this one has no runs', () => {
    const prefill = newRunPrefill({
      runs: [],
      totalCount: 0,
      suggested: { taskName: 'Reef North', settings: latest.settings },
    });
    expect(prefill?.isRerun).toBe(false);
    expect(prefill?.source).toContain('"Reef North"');
  });

  it('gives nothing when there is nothing to go on', () => {
    expect(newRunPrefill(undefined)).toBeNull();
    expect(newRunPrefill(mockRunHistory('missing'))).toBeNull();
  });
});

it('repeats the exact run asked for', () => {
  const prefill = rerunPrefill(failed);
  expect(prefill.isRerun).toBe(true);
  expect(prefill.settings).toBe(failed.settings);
});

it('finds the best score', () => {
  expect(bestScore(latest)).toEqual(['xgboost', 0.912]);
  expect(bestScore(failed)).toBeNull();
});

it('copes with a run that has no date', () => {
  expect(formatRunDate({ ...latest, createdAt: null })).toBe('Unknown date');
});

describe('versionWarning', () => {
  const version = (trainingVersion: string | null) => ({
    ...latest,
    trainingVersion,
  });

  it('is silent only when every run used the same code', () => {
    expect(versionWarning([version('a'), version('a')])).toBeNull();
    expect(versionWarning([version('a'), version('b')])).toMatch(/different/);
    expect(versionWarning([version('a'), version(null)])).toMatch(/before/);
    expect(versionWarning([version(null), version(null)])).toMatch(/before/);
  });
});
