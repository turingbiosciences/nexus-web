import { createProject, setTaskParent } from '@/lib/api/projects';
import { createMockProject } from '@/lib/mock-factories';

describe('filing tasks under a project', () => {
  const originalMode = process.env.NEXT_PUBLIC_DATA_MODE;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_DATA_MODE = 'live';
    global.fetch = jest.fn();
  });
  afterEach(() => {
    process.env.NEXT_PUBLIC_DATA_MODE = originalMode;
  });

  const sentBody = () =>
    JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body);

  it('sends only the metadata, with the other keys kept', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({ ok: true, status: 200 });
    const task = createMockProject({ metadata: { color: 'teal' } });

    await setTaskParent(task, 'Reef');

    expect(sentBody()).toEqual({
      project_metadata: { color: 'teal', parent_project: 'Reef' },
    });
  });

  it('throws when the API refuses', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({ ok: false, status: 403 });
    await expect(setTaskParent(createMockProject(), 'Reef')).rejects.toThrow(
      '403'
    );
  });

  it('creates a task inside a project', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ id: '1', name: 'A' }),
    });
    await createProject({ name: 'A', description: '', parent: 'Reef' });
    expect(sentBody()).toEqual({
      name: 'A',
      description: '',
      project_metadata: { parent_project: 'Reef' },
    });
  });
});
