import { createMockProject } from '@/lib/mock-factories';
import {
  buildProjectTree,
  matchParentName,
  suggestProjects,
  withParent,
} from '@/lib/project-tree';

const task = (name: string, parent?: string, day = 1) =>
  createMockProject({
    id: name,
    name,
    updatedAt: new Date(2024, 0, day),
    metadata: parent ? { parent_project: parent } : {},
  });

const suggest = (...names: string[]) =>
  suggestProjects(names.map((n) => task(n))).map((s) => [
    s.name,
    s.tasks.length,
  ]);

describe('buildProjectTree', () => {
  it('files tasks under parents and orders by latest activity', () => {
    const tree = buildProjectTree([
      task('a', 'Reef', 1),
      task('lone', undefined, 2),
      task('b', 'reef', 3),
    ]);
    expect(tree.map((n) => [n.name, n.tasks.map((t) => t.id)])).toEqual([
      ['Reef', ['b', 'a']],
      ['lone', ['lone']],
    ]);
    expect(tree[0].datasetCount).toBe(6);
  });

  it('counts activity such as training as recent use', () => {
    const trained = {
      ...task('old', undefined, 1),
      lastActivityAt: new Date(2024, 0, 9),
    };
    const tree = buildProjectTree([task('newer', undefined, 5), trained]);
    expect(tree[0].name).toBe('old');
  });
});

describe('withParent', () => {
  it('keeps the other metadata', () => {
    const filed = createMockProject({
      metadata: { color: 'teal', parent_project: 'Reef' },
    });
    expect(withParent(filed, 'Bay')).toEqual({
      color: 'teal',
      parent_project: 'Bay',
    });
    expect(withParent(filed, null)).toEqual({ color: 'teal' });
  });
});

describe('matchParentName', () => {
  it('reuses the spelling of an existing project', () => {
    const tasks = [task('a', 'North Reef')];
    expect(matchParentName(tasks, ' north reef ')).toBe('North Reef');
    expect(matchParentName(tasks, 'South Reef')).toBe('South Reef');
  });
});

describe('suggestProjects', () => {
  it('groups one dataset run with different models', () => {
    expect(
      suggest(
        'Harbor Nets All Species - raw RF',
        'Harbor Nets All Species - raw XGBoost',
        'Harbor Nets All Species - filtered RF',
        'Harbor Nets One Species - raw RF',
        'Harbor Nets One Species - deep RF',
        'Pelican Sightings'
      )
    ).toEqual([
      ['Harbor Nets All Species', 3],
      ['Harbor Nets One Species', 2],
    ]);
  });

  it('leaves models, versions and repeats out of the name', () => {
    expect(suggest('Reef Panel v2 RF', 'Reef Panel v2 XGB')).toEqual([
      ['Reef Panel', 2],
    ]);
    expect(suggest('kelp_rf', 'kelp_xgb')).toEqual([['kelp', 2]]);
  });

  it('keeps the datasets of one subject together', () => {
    expect(
      suggest(
        'Turtle Nest Temps hourly RF',
        'Turtle Nest Temps hourly XGBoost',
        'Turtle Nest Temps daily RF',
        'Turtle Nest Temps daily XGBoost'
      )
    ).toEqual([['Turtle Nest Temps', 4]]);
    expect(
      suggest(
        'Seagrass Panel 2023 plots RF',
        'Seagrass Panel combined plots RF',
        'Seagrass Panel combined plots XGBoost'
      )
    ).toEqual([['Seagrass Panel', 3]]);
  });

  it('includes a task named exactly what the others start with', () => {
    expect(
      suggest('Reef Panel', 'Reef Panel deep A', 'Reef Panel deep B')
    ).toEqual([['Reef Panel', 3]]);
  });

  it('does not group on a single shared word', () => {
    expect(suggest('Nexus Coral', 'Nexus Kelp')).toEqual([]);
  });

  it('ignores tasks already in a project', () => {
    expect(
      suggestProjects([task('Reef Panel RF', 'Reef'), task('Reef Panel XGB')])
    ).toEqual([]);
  });
});
