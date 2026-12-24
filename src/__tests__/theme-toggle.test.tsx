import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { useChartColors } from '@/hooks/use-theme';
import { CHART_COLORS, CHART_COLORS_DARK } from '@/lib/chart-config';

function ChartProbe() {
  const colors = useChartColors();
  if (colors === CHART_COLORS_DARK) return <p>dark charts</p>;
  return <p>{colors === CHART_COLORS ? 'light charts' : 'unknown'}</p>;
}

describe('ThemeToggle', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('starts on the system theme', () => {
    render(<ThemeToggle />);
    expect(
      screen.getByRole('radio', { name: 'Match system theme' })
    ).toBeChecked();
  });

  it('switches the page and the charts, and remembers the choice', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <>
        <ThemeToggle />
        <ChartProbe />
      </>
    );
    expect(screen.getByText('light charts')).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Dark theme' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(screen.getByText('dark charts')).toBeInTheDocument();

    unmount();
    render(<ThemeToggle />);
    expect(screen.getByRole('radio', { name: 'Dark theme' })).toBeChecked();
  });
});
