'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Folder,
  Pencil,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import { Project } from '@/types/project';
import { useProjects } from '@/components/providers/projects-provider';
import { useToast } from '@/components/ui/toast-provider';
import { Button } from '@/components/ui/button';
import {
  ProjectNode,
  buildProjectTree,
  getLastActiveAt,
  suggestProjects,
} from '@/lib/project-tree';
import { getRelativeTime } from '@/lib/utils/date-utils';
import { NewProjectDialog } from './new-project-dialog';
import { ProjectNameDialog } from './project-name-dialog';
import { SuggestedProjectsDialog } from './suggested-projects-dialog';

const PAGE_SIZE = 25;

type SortBy = 'recent' | 'name' | 'tasks';

const SORTS: Record<SortBy, (a: ProjectNode, b: ProjectNode) => number> = {
  recent: (a, b) => b.lastActiveAt.getTime() - a.lastActiveAt.getTime(),
  name: (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }),
  tasks: (a, b) => b.tasks.length - a.tasks.length,
};

function count(n: number, noun: string): string {
  return `${n} ${noun}${n === 1 ? '' : 's'}`;
}

/** Keeps the projects that match, and within them only the tasks that match. */
function filterTree(tree: ProjectNode[], query: string): ProjectNode[] {
  const text = query.trim().toLowerCase();
  if (!text) return tree;
  return tree.flatMap((node) => {
    if (node.name.toLowerCase().includes(text)) return [node];
    const tasks = node.tasks.filter((t) => t.name.toLowerCase().includes(text));
    return tasks.length > 0 ? [{ ...node, tasks }] : [];
  });
}

interface TaskCheckboxProps {
  label: string;
  tasks: Project[];
  selected: Set<string>;
  onChange: (tasks: Project[], checked: boolean) => void;
}

/** One checkbox for a task, or for several tasks at once. */
function TaskCheckbox({ label, tasks, selected, onChange }: TaskCheckboxProps) {
  const chosen = tasks.filter((t) => selected.has(t.id)).length;
  const all = tasks.length > 0 && chosen === tasks.length;
  return (
    <input
      type="checkbox"
      aria-label={label}
      className="h-4 w-4 shrink-0 accent-brand-600"
      checked={all}
      ref={(el) => {
        if (el) el.indeterminate = chosen > 0 && !all;
      }}
      onChange={() => onChange(tasks, !all)}
    />
  );
}

export function ProjectManager({ openName }: { openName?: string }) {
  const { projects: tasks, moveTasks } = useProjects();
  const { push: pushToast } = useToast();
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortBy>('recent');
  const [unfiledOnly, setUnfiledOnly] = useState(false);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [toggled, setToggled] = useState<Set<string>>(
    () => new Set(openName ? [`project:${openName.toLowerCase()}`] : [])
  );
  const [creating, setCreating] = useState(false);
  const [moving, setMoving] = useState(false);
  const [renaming, setRenaming] = useState<ProjectNode | null>(null);
  const [reviewing, setReviewing] = useState(false);

  const tree = useMemo(() => buildProjectTree(tasks), [tasks]);
  const suggestions = useMemo(() => suggestProjects(tasks), [tasks]);
  const parentNames = useMemo(
    () =>
      tree
        .filter((n) => n.isParent)
        .map((n) => n.name)
        .sort(),
    [tree]
  );
  const shown = useMemo(() => {
    // A linked project goes first, so it is on screen however old it is.
    const linked = openName ? `project:${openName.toLowerCase()}` : null;
    return filterTree(tree, query)
      .filter((node) => !unfiledOnly || !node.isParent)
      .sort(
        (a, b) =>
          Number(b.key === linked) - Number(a.key === linked) ||
          SORTS[sortBy](a, b)
      );
  }, [tree, query, unfiledOnly, sortBy, openName]);
  const shownTasks = useMemo(() => shown.flatMap((n) => n.tasks), [shown]);

  const select = (changed: Project[], checked: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      for (const { id } of changed) {
        if (checked) next.add(id);
        else next.delete(id);
      }
      return next;
    });

  const move = async (ids: string[], parent: string | null) => {
    const { moved, failed } = await moveTasks(ids, parent);
    pushToast({
      title: failed
        ? `${count(failed, 'task')} could not be moved`
        : parent
          ? `${count(moved, 'task')} moved to ${parent}`
          : `${count(moved, 'task')} removed from projects`,
      description: failed
        ? `${count(moved, 'task')} moved. Try the rest again.`
        : undefined,
      variant: failed ? 'destructive' : 'default',
    });
    return failed === 0;
  };

  const moveSelected = async (parent: string | null) => {
    if (await move([...selected], parent)) setSelected(new Set());
  };

  const toggle = (key: string) =>
    setToggled((prev) => {
      const next = new Set(prev);
      if (!next.delete(key)) next.add(key);
      return next;
    });

  // A search opens the projects it finds, so the matching tasks can be seen.
  const isOpen = (node: ProjectNode) =>
    query.trim() ? !toggled.has(node.key) : toggled.has(node.key);

  return (
    <>
      <div className="mt-3 mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Projects</h1>
          <p className="mt-1 text-sm text-gray-600">
            {count(parentNames.length, 'project')} and{' '}
            {count(tree.length - parentNames.length, 'unfiled task')},{' '}
            {count(tasks.length, 'task')} in total
          </p>
        </div>
        <div className="flex gap-2">
          {suggestions.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setReviewing(true)}
            >
              <Sparkles className="h-4 w-4 mr-1.5" />
              Review {count(suggestions.length, 'suggested project')}
            </Button>
          )}
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4 mr-1" />
            New task
          </Button>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3 text-sm text-gray-700">
        <div className="relative min-w-60 flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            type="search"
            aria-label="Search projects and tasks"
            placeholder="Search projects and tasks"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setToggled(new Set());
              setVisible(PAGE_SIZE);
            }}
            className="h-9 w-full rounded-lg border border-gray-300 bg-surface pl-9 pr-3 text-gray-900 focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            className="h-4 w-4 accent-brand-600"
            checked={unfiledOnly}
            onChange={(e) => {
              setUnfiledOnly(e.target.checked);
              setVisible(PAGE_SIZE);
            }}
          />
          Unfiled tasks only
        </label>
        <label className="flex items-center gap-2">
          Sort by
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortBy)}
            className="h-9 rounded-lg border border-gray-300 bg-surface px-2 text-gray-900"
          >
            <option value="recent">Last active</option>
            <option value="name">Name</option>
            <option value="tasks">Most tasks</option>
          </select>
        </label>
      </div>

      <div className="rounded-lg border border-gray-200 bg-surface text-gray-900 shadow-sm">
        <div className="sticky top-0 z-10 flex min-h-13 flex-wrap items-center gap-3 rounded-t-lg border-b border-gray-200 bg-gray-50 px-4 py-2 text-sm text-gray-600">
          <TaskCheckbox
            label="Select all tasks shown"
            tasks={shownTasks}
            selected={selected}
            onChange={select}
          />
          {selected.size === 0 ? (
            <span>Select tasks to move them into a project</span>
          ) : (
            <>
              <span className="font-medium text-gray-900">
                {count(selected.size, 'task')} selected
              </span>
              <Button size="xs" onClick={() => setMoving(true)}>
                Move to project
              </Button>
              <Button
                size="xs"
                variant="outline"
                onClick={() => moveSelected(null)}
              >
                Remove from project
              </Button>
              <Button
                size="xs"
                variant="ghost"
                onClick={() => setSelected(new Set())}
              >
                Clear
              </Button>
            </>
          )}
        </div>

        {shown.length === 0 ? (
          <p className="px-4 py-12 text-center text-sm text-gray-500">
            {tasks.length === 0
              ? 'No projects yet. Create a task to get started.'
              : 'Nothing matches your search.'}
          </p>
        ) : (
          <ul className="divide-y divide-gray-200">
            {shown.slice(0, visible).map((node) =>
              node.isParent ? (
                <li key={node.key}>
                  <div className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50">
                    <TaskCheckbox
                      label={`Select all tasks in ${node.name}`}
                      tasks={node.tasks}
                      selected={selected}
                      onChange={select}
                    />
                    <button
                      type="button"
                      aria-expanded={isOpen(node)}
                      onClick={() => toggle(node.key)}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      {isOpen(node) ? (
                        <ChevronDown className="h-4 w-4 shrink-0 text-gray-500" />
                      ) : (
                        <ChevronRight className="h-4 w-4 shrink-0 text-gray-500" />
                      )}
                      <Folder className="h-4 w-4 shrink-0 text-brand-600" />
                      <span className="truncate font-medium">{node.name}</span>
                      <span className="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-xs text-brand-700">
                        {count(node.tasks.length, 'task')}
                      </span>
                    </button>
                    <Button
                      variant="ghost"
                      size="xs"
                      aria-label={`Rename ${node.name}`}
                      onClick={() => setRenaming(node)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <span className="hidden w-28 shrink-0 text-right text-sm text-gray-500 sm:block">
                      {getRelativeTime(node.lastActiveAt)}
                    </span>
                  </div>
                  {isOpen(node) && (
                    <ul className="border-t border-gray-100 bg-gray-50 pl-10">
                      {node.tasks.map((task) => (
                        <TaskRow
                          key={task.id}
                          task={task}
                          selected={selected}
                          onSelect={select}
                        />
                      ))}
                    </ul>
                  )}
                </li>
              ) : (
                <TaskRow
                  key={node.key}
                  task={node.tasks[0]}
                  selected={selected}
                  onSelect={select}
                />
              )
            )}
          </ul>
        )}

        {shown.length > visible && (
          <div className="border-t border-gray-200 p-3 text-center">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setVisible((n) => n + PAGE_SIZE)}
            >
              Show more ({shown.length - visible} left)
            </Button>
          </div>
        )}
      </div>

      <NewProjectDialog open={creating} onClose={() => setCreating(false)} />
      {moving && (
        <ProjectNameDialog
          title={`Move ${count(selected.size, 'task')}`}
          hint="Choose a project, or type a new name to create one."
          action="Move"
          options={parentNames}
          onClose={() => setMoving(false)}
          onSubmit={moveSelected}
        />
      )}
      {renaming && (
        <ProjectNameDialog
          title="Rename project"
          hint={`This updates ${count(renaming.tasks.length, 'task')}. Using another project's name merges the two.`}
          action="Rename"
          initialName={renaming.name}
          onClose={() => setRenaming(null)}
          onSubmit={async (name) => {
            // From the full tree: a search may be hiding some of the tasks.
            const all = tree.find((n) => n.key === renaming.key);
            await move(all?.tasks.map((t) => t.id) ?? [], name);
          }}
        />
      )}
      {reviewing && (
        <SuggestedProjectsDialog
          suggestions={suggestions}
          onClose={() => setReviewing(false)}
          onMove={move}
        />
      )}
    </>
  );
}

interface TaskRowProps {
  task: Project;
  selected: Set<string>;
  onSelect: (tasks: Project[], checked: boolean) => void;
}

function TaskRow({ task, selected, onSelect }: TaskRowProps) {
  return (
    <li className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-100">
      <TaskCheckbox
        label={`Select ${task.name}`}
        tasks={[task]}
        selected={selected}
        onChange={onSelect}
      />
      <Link
        href={`/projects/${task.id}`}
        className="min-w-0 flex-1 truncate text-sm text-brand-700 hover:underline"
      >
        {task.name}
      </Link>
      <span className="hidden shrink-0 text-xs text-gray-500 sm:block">
        {count(task.datasetCount ?? 0, 'dataset')}
      </span>
      <span className="hidden w-28 shrink-0 text-right text-sm text-gray-500 sm:block">
        {getRelativeTime(getLastActiveAt(task))}
      </span>
    </li>
  );
}
