import React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useRuns } from '../runs';

jest.mock('@/config/flags', () => ({ IS_MOCK: false }));
jest.mock('@/components/providers/auth-state-provider', () => ({
  useAuthState: () => ({ isAuthenticated: true }),
}));
jest.mock('@/lib/auth-fetch');

const mockedAuthFetch = jest.requireMock('@/lib/auth-fetch').authFetch;

const settings = {
  file_id: 'f1',
  filename: 'reef.csv',
  target_column: 'outcome',
  exclude_columns: ['id'],
  exclude_rows: [],
  early_stop_on_perfect_auc: null,
  enable_parsimonious: true,
};

function render() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return renderHook(() => useRuns('p1'), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
}

it('maps runs and suggested settings from the API', async () => {
  mockedAuthFetch.mockResolvedValue({
    ok: true,
    json: async () => ({
      total_count: 1,
      runs: [
        {
          job_id: 'j1',
          status: 'completed',
          created_at: '2026-01-01T00:00:00Z',
          completed_at: null,
          error: null,
          best_model: 'xgboost',
          scores: { xgboost: 0.9 },
          training_version: null,
          settings,
        },
      ],
      suggested: { project_id: 'p2', project_name: 'Reef North', settings },
    }),
  });

  const { result } = render();
  await waitFor(() => expect(result.current.isSuccess).toBe(true));

  expect(mockedAuthFetch.mock.calls[0][0]).toMatch(
    /\/projects\/p1\/training\/runs\?limit=50$/
  );
  const mapped = {
    fileId: 'f1',
    filename: 'reef.csv',
    targetColumn: 'outcome',
    excludeColumns: ['id'],
    excludeRows: [],
    earlyStop: null,
    enableParsimonious: true,
  };
  expect(result.current.data).toEqual({
    totalCount: 1,
    runs: [
      {
        jobId: 'j1',
        status: 'completed',
        createdAt: new Date('2026-01-01T00:00:00Z'),
        completedAt: null,
        error: null,
        bestModel: 'xgboost',
        scores: { xgboost: 0.9 },
        trainingVersion: null,
        settings: mapped,
      },
    ],
    suggested: { taskName: 'Reef North', settings: mapped },
  });
});
