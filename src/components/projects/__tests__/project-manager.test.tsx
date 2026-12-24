import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProjectManager } from '../project-manager';
import { ToastProvider } from '@/components/ui/toast-provider';
import { createMockProject } from '@/lib/mock-factories';

const moveTasks = jest.fn();
let projects = [createMockProject()];

jest.mock('@/components/providers/projects-provider', () => ({
  useProjects: () => ({ projects, moveTasks, createProject: jest.fn() }),
}));

const task = (id: string, name: string, parent?: string) =>
  createMockProject({
    id,
    name,
    metadata: parent ? { parent_project: parent } : {},
  });

const renderManager = (openName?: string) =>
  render(
    <ToastProvider>
      <ProjectManager openName={openName} />
    </ToastProvider>
  );

describe('ProjectManager', () => {
  beforeEach(() => {
    moveTasks.mockReset();
    moveTasks.mockImplementation(async (ids: string[]) => ({
      moved: ids.length,
      failed: 0,
    }));
    projects = [
      task('1', 'Reef Panel RF', 'Reef'),
      task('2', 'Reef Panel XGB', 'Reef'),
      task('3', 'Kelp Study RF'),
      task('4', 'Kelp Study XGB'),
      task('5', 'Pelicans'),
    ];
  });

  it('opens a project to show its tasks', async () => {
    renderManager();
    expect(
      screen.getByText('1 project and 3 unfiled tasks, 5 tasks in total')
    ).toBeInTheDocument();
    expect(screen.queryByText('Reef Panel RF')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^Reef/ }));
    expect(screen.getByText('Reef Panel RF')).toHaveAttribute(
      'href',
      '/projects/1'
    );
  });

  it('opens the project named in the link', () => {
    renderManager('Reef');
    expect(screen.getByText('Reef Panel XGB')).toBeInTheDocument();
  });

  it('moves every task a search finds', async () => {
    renderManager();
    await userEvent.type(screen.getByRole('searchbox'), 'kelp');
    await userEvent.click(screen.getByLabelText('Select all tasks shown'));
    await userEvent.click(
      screen.getByRole('button', { name: 'Move to project' })
    );
    await userEvent.type(screen.getByLabelText('Project'), 'Kelp');
    await userEvent.click(screen.getByRole('button', { name: 'Move' }));
    await waitFor(() =>
      expect(moveTasks).toHaveBeenCalledWith(['3', '4'], 'Kelp')
    );
    expect(await screen.findByText('2 tasks moved to Kelp')).toBeVisible();
  });

  it('keeps the selection when some tasks fail to move', async () => {
    moveTasks.mockResolvedValue({ moved: 0, failed: 1 });
    renderManager();
    await userEvent.click(screen.getByLabelText('Select Pelicans'));
    await userEvent.click(
      screen.getByRole('button', { name: 'Remove from project' })
    );
    expect(await screen.findByText('1 task could not be moved')).toBeVisible();
    expect(screen.getByText('1 task selected')).toBeInTheDocument();
  });

  it('renames all of a project even when a search hides some tasks', async () => {
    renderManager();
    await userEvent.type(screen.getByRole('searchbox'), 'panel xgb');
    await userEvent.click(screen.getByLabelText('Rename Reef'));
    const input = screen.getByLabelText('Project');
    await userEvent.clear(input);
    await userEvent.type(input, 'Coral');
    await userEvent.click(screen.getByRole('button', { name: 'Rename' }));
    await waitFor(() =>
      expect(moveTasks).toHaveBeenCalledWith(['1', '2'], 'Coral')
    );
  });

  it('saves a suggestion only after review, without unticked tasks', async () => {
    renderManager();
    await userEvent.click(
      screen.getByRole('button', { name: 'Review 1 suggested project' })
    );
    expect(moveTasks).not.toHaveBeenCalled();
    const dialog = screen
      .getByText('Suggested projects')
      .closest('div')!.parentElement!;
    await userEvent.click(within(dialog).getByLabelText('Kelp Study XGB'));
    await userEvent.click(
      screen.getByRole('button', { name: 'Create 1 project' })
    );
    await waitFor(() =>
      expect(moveTasks).toHaveBeenCalledWith(['3'], 'Kelp Study')
    );
  });
});
