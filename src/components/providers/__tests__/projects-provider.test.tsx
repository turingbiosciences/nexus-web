import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import {
  ProjectsProvider,
  useProjects,
} from '@/components/providers/projects-provider';

// Mock the auth-state provider. It carries no token: the provider now gates on
// isAuthenticated alone, because the client holds no API credential.
const mockUseAuthState = jest.fn(() => ({
  isAuthenticated: true,
  authLoading: false,
}));

jest.mock('../auth-state-provider', () => ({
  useAuthState: () => mockUseAuthState(),
}));

// Mock API
jest.mock('@/lib/api/projects', () => ({
  setTaskParent: jest.fn(),
  fetchProjects: jest.fn().mockResolvedValue([
    {
      id: 'p1',
      name: 'Project 1',
      description: 'Desc',
      datasets: [],
      datasetCount: 0,
      lastActivity: 'just now',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ]),
  createProject: jest.fn().mockResolvedValue({
    id: 'new',
    name: 'New',
    description: 'New Desc',
    datasets: [],
    datasetCount: 0,
    lastActivity: 'just now',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }),
}));

function Consumer() {
  const { projects, createProject, addDataset, updateProject } = useProjects();
  return (
    <div>
      <ul data-testid="project-list">
        {projects.map((p) => (
          <li key={p.id} data-testid={`project-${p.id}`}>
            {p.name}:{p.datasetCount}
          </li>
        ))}
      </ul>
      <button
        onClick={async () => {
          await createProject({ name: 'Created', description: 'C' });
        }}
      >
        create
      </button>
      <button
        onClick={() => {
          if (projects[0]) {
            addDataset(projects[0].id);
          }
        }}
      >
        add-dataset
      </button>
      <button
        onClick={() => {
          if (projects[0]) {
            updateProject(projects[0].id, { name: 'Updated Name' });
          }
        }}
      >
        update-name
      </button>
      <div data-testid="first-project-name">{projects[0]?.name ?? 'none'}</div>
    </div>
  );
}

describe('ProjectsProvider', () => {
  it('loads initial projects', async () => {
    render(
      <ProjectsProvider>
        <Consumer />
      </ProjectsProvider>
    );
    expect(await screen.findByTestId('project-p1')).toBeInTheDocument();
  });

  it('creates a project and appears in list', async () => {
    render(
      <ProjectsProvider>
        <Consumer />
      </ProjectsProvider>
    );
    await screen.findByTestId('project-p1');
    screen.getByText(/create/i).click();
    await waitFor(() => {
      // New project should be added (id 'new')
      expect(screen.getByTestId('project-new')).toBeInTheDocument();
    });
  });

  it('adds dataset and increments datasetCount', async () => {
    render(
      <ProjectsProvider>
        <Consumer />
      </ProjectsProvider>
    );
    const item = await screen.findByTestId('project-p1');
    const before = item.textContent;
    screen.getByText(/add-dataset/i).click();
    await waitFor(() => {
      const after = screen.getByTestId('project-p1').textContent;
      expect(after).not.toEqual(before);
      expect(after).toMatch(/:1$/); // datasetCount 1
    });
  });

  it('updates name and reflects change', async () => {
    render(
      <ProjectsProvider>
        <Consumer />
      </ProjectsProvider>
    );
    await screen.findByTestId('project-p1');
    expect(screen.getByTestId('first-project-name')).toHaveTextContent(
      /Project 1/
    );
    screen.getByText(/update-name/i).click();
    await waitFor(() => {
      expect(screen.getByTestId('first-project-name')).toHaveTextContent(
        /Updated Name/
      );
    });
  });

  it('refetches projects when the signed-in user changes', async () => {
    const { fetchProjects } = await import('@/lib/api/projects');
    const mockFetchProjects = fetchProjects as jest.Mock;

    // User A signs in
    mockUseAuthState.mockReturnValue({
      isAuthenticated: true,
      authLoading: false,
    });
    mockFetchProjects.mockResolvedValue([
      {
        id: 'user-a-project',
        name: 'User A Project',
        description: "A's project",
        datasets: [],
        datasetCount: 0,
        lastActivity: 'just now',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ]);

    const { rerender } = render(
      <ProjectsProvider>
        <Consumer />
      </ProjectsProvider>
    );

    // User A's project should appear
    await waitFor(() => {
      expect(screen.getByTestId('project-user-a-project')).toBeInTheDocument();
    });

    // User A signs out
    mockUseAuthState.mockReturnValue({
      isAuthenticated: false,
      authLoading: false,
    });

    // Force re-render to trigger sign-out
    rerender(
      <ProjectsProvider>
        <Consumer />
      </ProjectsProvider>
    );

    // Wait for projects to clear after sign-out
    await waitFor(() => {
      expect(
        screen.queryByTestId('project-user-a-project')
      ).not.toBeInTheDocument();
    });

    // User B signs in
    mockUseAuthState.mockReturnValue({
      isAuthenticated: true,
      authLoading: false,
    });
    mockFetchProjects.mockResolvedValue([
      {
        id: 'user-b-project',
        name: 'User B Project',
        description: "B's project",
        datasets: [],
        datasetCount: 0,
        lastActivity: 'just now',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ]);

    // Force re-render to trigger the auth-state change effect
    rerender(
      <ProjectsProvider>
        <Consumer />
      </ProjectsProvider>
    );

    // User B's project should appear, User A's should be gone
    await waitFor(() => {
      expect(screen.getByTestId('project-user-b-project')).toBeInTheDocument();
      expect(
        screen.queryByTestId('project-user-a-project')
      ).not.toBeInTheDocument();
    });
  });
});

describe('moveTasks', () => {
  it('files tasks without touching their updated time, and counts failures', async () => {
    const api = jest.requireMock('@/lib/api/projects');
    const updatedAt = new Date('2024-01-02');
    const task = (id: string, metadata = {}) => ({
      id,
      name: id,
      updatedAt,
      metadata,
    });
    api.fetchProjects.mockResolvedValue([
      task('a'),
      task('b'),
      task('c', { parent_project: 'Reef' }),
    ]);
    api.setTaskParent.mockImplementation(
      async (t: { id: string }, parent: string) => {
        if (t.id === 'b') throw new Error('refused');
        return { parent_project: parent };
      }
    );
    mockUseAuthState.mockReturnValue({
      isAuthenticated: true,
      authLoading: false,
    });
    let context!: ReturnType<typeof useProjects>;
    const Capture = () => {
      context = useProjects();
      return <span>{context.projects.length} loaded</span>;
    };
    render(
      <ProjectsProvider>
        <Capture />
      </ProjectsProvider>
    );
    await screen.findByText('3 loaded');

    let result;
    await act(async () => {
      result = await context.moveTasks(['a', 'b'], 'reef');
    });

    expect(result).toEqual({ moved: 1, failed: 1 });
    // Uses the existing project's spelling.
    expect(context.projects[0]).toMatchObject({
      updatedAt,
      metadata: { parent_project: 'Reef' },
    });
    expect(context.projects[1].metadata).toEqual({});
  });
});
