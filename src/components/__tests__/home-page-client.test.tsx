import React from 'react';
import { render, screen } from '@testing-library/react';
import { HomePageClient } from '@/components/home-page-client';

// Mock Next.js hooks
const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  useSearchParams: jest.fn(() => ({
    get: jest.fn(() => null),
  })),
  useRouter: jest.fn(() => ({
    push: mockPush,
    replace: jest.fn(),
    prefetch: jest.fn(),
    back: jest.fn(),
  })),
}));

// Mock the components and providers
jest.mock('@/components/auth/auth-button', () => ({
  AuthButton: () => <button>Auth Button</button>,
}));

jest.mock('@/components/file-upload/file-uploader', () => ({
  FileUploader: () => <div>File Uploader</div>,
}));

jest.mock('@/components/projects/new-project-dialog', () => ({
  NewProjectDialog: () => <div>New Project Dialog</div>,
}));

jest.mock('@/components/upload/upload-statistics', () => ({
  UploadStatistics: () => <div>Upload Statistics</div>,
}));

jest.mock('@/components/debug/debug-panel', () => ({
  DebugPanel: () => <div>Debug Panel</div>,
}));

jest.mock('@/components/providers/auth-state-provider', () => ({
  useAuthState: jest.fn(),
}));

jest.mock('@/components/providers/projects-provider', () => ({
  useProjects: jest.fn(),
}));

jest.mock('@/lib/queries/dashboard-stats', () => ({
  useDashboardStats: jest.fn(),
}));

import { useAuthState } from '@/components/providers/auth-state-provider';
import { useProjects } from '@/components/providers/projects-provider';
import { useDashboardStats } from '@/lib/queries/dashboard-stats';

const mockedUseAuthState = useAuthState as jest.Mock;
const mockedUseProjects = useProjects as jest.Mock;
const mockedUseDashboardStats = useDashboardStats as jest.Mock;

describe('HomePageClient', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Default mocks
    mockedUseAuthState.mockReturnValue({
      isAuthenticated: false,
      authLoading: false,
      accessToken: null,
      refreshToken: jest.fn(),
    });

    mockedUseProjects.mockReturnValue({
      projects: [],
      loading: false,
      error: null,
      getProjectById: jest.fn(),
      addDataset: jest.fn(),
    });

    mockedUseDashboardStats.mockReturnValue({
      data: {
        total_projects: 3,
        total_ml_runs: 10,
        algorithm_wins: {
          random_forest: 4,
          xgboost: 3,
          catboost: 2,
          lightgbm: 1,
        },
        total_runtime_seconds: 7200,
      },
      isLoading: false,
      error: null,
    });
  });

  it('renders the main page structure', () => {
    render(<HomePageClient />);

    expect(screen.getByAltText('Turing Biosciences')).toBeInTheDocument();
    expect(screen.getByText('Auth Button')).toBeInTheDocument();
  });

  it('shows sign-in prompt when not authenticated', () => {
    mockedUseAuthState.mockReturnValue({
      isAuthenticated: false,
      authLoading: false,
      accessToken: null,
      refreshToken: jest.fn(),
    });

    render(<HomePageClient />);

    expect(screen.getByText('Sign in Required')).toBeInTheDocument();
  });

  it('shows projects dashboard when authenticated', () => {
    mockedUseAuthState.mockReturnValue({
      isAuthenticated: true,
      authLoading: false,
      accessToken: 'mock-token',
      refreshToken: jest.fn(),
    });

    render(<HomePageClient />);

    // New layout has "Projects" heading with project count
    expect(screen.getByText('Projects')).toBeInTheDocument();
    // Check for the stat blocks
    expect(screen.getByText('Total Projects')).toBeInTheDocument();
    expect(screen.getByText('Completed ML Runs')).toBeInTheDocument();
  });

  it('renders project list section when authenticated', () => {
    mockedUseAuthState.mockReturnValue({
      isAuthenticated: true,
      authLoading: false,
      accessToken: 'mock-token',
      refreshToken: jest.fn(),
    });

    render(<HomePageClient />);

    // Check for inline project section - shows empty state when no projects
    expect(screen.getByText('No projects yet')).toBeInTheDocument();
  });

  it('renders stat blocks when authenticated', () => {
    mockedUseAuthState.mockReturnValue({
      isAuthenticated: true,
      authLoading: false,
      accessToken: 'mock-token',
      refreshToken: jest.fn(),
    });

    render(<HomePageClient />);

    expect(screen.getByText('Total Projects')).toBeInTheDocument();
    expect(screen.getByText('Completed ML Runs')).toBeInTheDocument();
    expect(screen.getByText('Algorithm Wins')).toBeInTheDocument();
    expect(screen.getByText('Total Runtime')).toBeInTheDocument();
  });

  it('renders recent ML runs section when authenticated', () => {
    mockedUseAuthState.mockReturnValue({
      isAuthenticated: true,
      authLoading: false,
      accessToken: 'mock-token',
      refreshToken: jest.fn(),
    });

    render(<HomePageClient />);

    expect(screen.getByText('Recent ML Runs')).toBeInTheDocument();
  });

  it('renders new project dialog when authenticated', () => {
    mockedUseAuthState.mockReturnValue({
      isAuthenticated: true,
      authLoading: false,
      accessToken: 'mock-token',
      refreshToken: jest.fn(),
    });

    render(<HomePageClient />);

    expect(screen.getByText('New Project Dialog')).toBeInTheDocument();
  });

  it('renders debug panel', () => {
    render(<HomePageClient />);

    expect(screen.getByText('Debug Panel')).toBeInTheDocument();
  });

  it('handles loading state', () => {
    mockedUseAuthState.mockReturnValue({
      isAuthenticated: false,
      authLoading: true,
      accessToken: null,
      refreshToken: jest.fn(),
    });

    render(<HomePageClient />);

    // Should show loading card
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('shows projects error when projects fail to load', () => {
    mockedUseAuthState.mockReturnValue({
      isAuthenticated: true,
      authLoading: false,
      accessToken: 'mock-token',
      refreshToken: jest.fn(),
    });

    mockedUseProjects.mockReturnValue({
      projects: [],
      loading: false,
      error: new Error('Failed to load projects'),
      createProject: jest.fn(),
      updateProject: jest.fn(),
      getProjectById: jest.fn(),
      addDataset: jest.fn(),
    });

    render(<HomePageClient />);

    expect(screen.getByText('Failed to Load Data')).toBeInTheDocument();
    expect(
      screen.getByText(/Projects: Failed to load projects/)
    ).toBeInTheDocument();
  });

  it('sorts projects by updated date (descending)', () => {
    mockedUseAuthState.mockReturnValue({
      isAuthenticated: true,
      authLoading: false,
      accessToken: 'mock-token',
      refreshToken: jest.fn(),
    });

    const mockProjectsList = [
      {
        id: '1',
        name: 'Old Project',
        updatedAt: new Date('2025-01-01'),
        datasetCount: 0,
      },
      {
        id: '2',
        name: 'New Project',
        updatedAt: new Date('2025-12-31'),
        datasetCount: 0,
      },
      {
        id: '3',
        name: 'Mid Project',
        updatedAt: new Date('2025-06-15'),
        datasetCount: 0,
      },
    ];

    mockedUseProjects.mockReturnValue({
      projects: mockProjectsList,
      loading: false,
      error: null,
      getProjectById: jest.fn(),
      addDataset: jest.fn(),
    });

    render(<HomePageClient />);

    const projectElements = screen.getAllByRole('link');
    /* 
      We assume the project list items are links.
      The mock projects have names "Old Project", "New Project", "Mid Project".
      Expected order: New (Dec), Mid (Jun), Old (Jan).
    */

    // We need to look for the project names within the rendered links
    // The screen.getAllByRole('link') might grab other links, so let's check specifically for project items.
    // The component renders project names in a div with font-medium.

    const projectNames = screen
      .getAllByText(/Project/i)
      .map((el) => el.textContent);

    // Filter to just our project names (filtering out titles like 'Total Projects')
    const relevantNames = projectNames.filter((name) =>
      ['Old Project', 'New Project', 'Mid Project'].includes(name || '')
    );

    expect(relevantNames).toEqual([
      'New Project',
      'Mid Project',
      'Old Project',
    ]);
  });

  it('lists only the 10 most recent projects and links to the rest', () => {
    mockedUseAuthState.mockReturnValue({
      isAuthenticated: true,
      authLoading: false,
    });
    const filed = [1, 2].map((n) => ({
      id: `filed-${n}`,
      name: `Reef run ${n}`,
      updatedAt: new Date('2025-12-31'),
      metadata: { parent_project: 'Reef' },
    }));
    const lone = Array.from({ length: 12 }, (_, i) => ({
      id: `lone-${i}`,
      name: `Lone ${i}`,
      updatedAt: new Date(2025, 0, i + 1),
    }));
    mockedUseProjects.mockReturnValue({
      projects: [...lone, ...filed],
      loading: false,
      error: null,
    });

    render(<HomePageClient />);

    expect(screen.getByText('10 most recent')).toBeInTheDocument();
    expect(screen.getByText('Reef').closest('a')).toHaveAttribute(
      'href',
      '/projects?project=Reef'
    );
    expect(screen.getAllByText(/^Lone/)).toHaveLength(9);
    expect(
      screen.getByText('View and manage all projects').closest('a')
    ).toHaveAttribute('href', '/projects');
  });
});
