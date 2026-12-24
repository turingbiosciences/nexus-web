import { fireEvent, render, screen, within } from '@testing-library/react';
import { RunHistorySection } from '../run-history-section';
import { mockRunHistory } from '@/lib/mock-runs';
import { formatRunDate } from '@/lib/run-history';
import { RunHistory } from '@/types/run';

const history = mockRunHistory('1');
const [latest, failed, oldest] = history.runs;

function renderSection(
  data: RunHistory | undefined = history,
  props: { isError?: boolean; isRunning?: boolean } = {}
) {
  const onRerun = jest.fn();
  const view = render(
    <RunHistorySection
      history={data}
      isError={false}
      isRunning={false}
      onRerun={onRerun}
      {...props}
    />
  );
  return { onRerun, ...view };
}

const checkbox = (run = latest) =>
  screen.getByRole('checkbox', {
    name: `Compare the run from ${formatRunDate(run)}`,
  });

describe('RunHistorySection', () => {
  it('lists failed runs with their reason, and re-runs the one clicked', () => {
    const { onRerun } = renderSection();

    expect(screen.getByText(/worker stopped responding/)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', {
        name: `Re-run the run from ${formatRunDate(failed)}`,
      })
    );
    expect(onRerun).toHaveBeenCalledWith(failed);
  });

  it('blocks a re-run while one is in progress', () => {
    renderSection(history, { isRunning: true });
    screen
      .getAllByRole('button', { name: /^Re-run/ })
      .forEach((button) => expect(button).toBeDisabled());
  });

  it('stays out of the way when there are no runs', () => {
    const { container } = renderSection(mockRunHistory('missing'));
    expect(container).toBeEmptyDOMElement();
  });

  it('says so when runs cannot be loaded', () => {
    render(
      <RunHistorySection
        history={undefined}
        isError
        isRunning={false}
        onRerun={jest.fn()}
      />
    );
    expect(screen.getByText(/couldn't be loaded/)).toBeInTheDocument();
  });

  it('compares runs from the oldest, and warns about changed code', () => {
    renderSection();
    expect(checkbox(failed)).toBeDisabled();

    fireEvent.click(checkbox(latest));
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    fireEvent.click(checkbox(oldest));

    const comparison = within(
      screen.getByRole('region', { name: 'Run comparison' })
    );
    expect(comparison.getByText(/code changed, not the data/)).toBeVisible();
    const cells = within(
      comparison.getByRole('row', { name: /XGBoost AUROC/ })
    ).getAllByRole('cell');
    expect(cells[0]).toHaveTextContent('0.9340');
    expect(cells[1]).toHaveTextContent('0.9120−0.0220');

    fireEvent.click(checkbox(oldest));
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('shows equal, missing and unrecorded values plainly', () => {
    const settings = { ...oldest.settings, filename: null, earlyStop: null };
    renderSection({
      ...history,
      runs: [
        { ...latest, scores: { xgboost: 0.93400001, lightgbm: 0.5 } },
        { ...oldest, settings },
      ],
    });
    fireEvent.click(checkbox(latest));
    fireEvent.click(checkbox(oldest));

    const row = (name: RegExp) => screen.getByRole('row', { name });
    expect(row(/XGBoost AUROC/)).toHaveTextContent('no change');
    expect(row(/LightGBM AUROC/)).toHaveTextContent('–0.5000');
    expect(row(/^Quick Test/)).toHaveTextContent('Not recorded');
    expect(row(/^Dataset Deleted/)).toBeInTheDocument();
  });

  it('allows four runs at most, and lists the rest on request', () => {
    const runs = Array.from({ length: 7 }, (_, i) => ({
      ...latest,
      jobId: `j${i}`,
      createdAt: new Date(2026, 0, 20 - i),
    }));
    renderSection({ runs, totalCount: 9, suggested: null });

    expect(screen.getAllByRole('checkbox')).toHaveLength(5);
    runs.slice(0, 4).forEach((run) => fireEvent.click(checkbox(run)));
    expect(checkbox(runs[4])).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Show all 7 runs' }));
    expect(screen.getAllByRole('checkbox')).toHaveLength(7);
    expect(screen.getByText(/2 older runs are not listed/)).toBeVisible();
  });
});
