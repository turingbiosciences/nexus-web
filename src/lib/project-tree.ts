/**
 * Projects and the tasks inside them.
 *
 * The API stores one flat list, and calls each entry a project. The app shows
 * those entries as tasks, filed under a parent project. The parent is only a
 * name kept in each task's `project_metadata`, so it has no access rules of its
 * own: a user sees a parent only through tasks the API already lets them see.
 */
import { Project } from '@/types/project';

/** Key in `project_metadata` that holds the parent project's name. */
export const PARENT_KEY = 'parent_project';

export interface ProjectNode {
  /** Unique and stable for React keys and selection. */
  key: string;
  name: string;
  /** False for a task that has not been filed under a project. */
  isParent: boolean;
  /** Most recently active first. Never empty. */
  tasks: Project[];
  lastActiveAt: Date;
  datasetCount: number;
}

export function getParentName(task: Project): string | null {
  const value = task.metadata?.[PARENT_KEY];
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

/** The task's metadata with its parent set, or removed when `parent` is null. */
export function withParent(
  task: Project,
  parent: string | null
): Record<string, unknown> {
  const metadata = { ...task.metadata };
  delete metadata[PARENT_KEY];
  if (parent) metadata[PARENT_KEY] = parent;
  return metadata;
}

export function getLastActiveAt(task: Project): Date {
  return task.lastActivityAt && task.lastActivityAt > task.updatedAt
    ? task.lastActivityAt
    : task.updatedAt;
}

function byRecent(a: Project, b: Project): number {
  return getLastActiveAt(b).getTime() - getLastActiveAt(a).getTime();
}

function toNode(key: string, name: string, tasks: Project[], isParent = true) {
  const sorted = [...tasks].sort(byRecent);
  return {
    key,
    name,
    isParent,
    tasks: sorted,
    lastActiveAt: getLastActiveAt(sorted[0]),
    datasetCount: sorted.reduce((sum, t) => sum + (t.datasetCount ?? 0), 0),
  };
}

/** Files tasks under their projects, most recently active project first. */
export function buildProjectTree(tasks: Project[]): ProjectNode[] {
  const parents = new Map<string, { name: string; tasks: Project[] }>();
  const nodes: ProjectNode[] = [];

  for (const task of tasks) {
    const name = getParentName(task);
    if (!name) {
      nodes.push(toNode(`task:${task.id}`, task.name, [task], false));
      continue;
    }
    // Names that differ only in case are the same project to a person.
    const id = name.toLowerCase();
    const parent = parents.get(id);
    if (parent) parent.tasks.push(task);
    else parents.set(id, { name, tasks: [task] });
  }

  for (const [id, parent] of parents) {
    nodes.push(toNode(`project:${id}`, parent.name, parent.tasks));
  }

  return nodes.sort(
    (a, b) => b.lastActiveAt.getTime() - a.lastActiveAt.getTime()
  );
}

/** Shared words after which a longer match no longer splits a suggestion. */
const STRONG_PREFIX = 4;

/** Words that name a model or a repeat of a run rather than its subject. */
const VARIANT_WORDS = new Set([
  'rf',
  'random',
  'xgb',
  'xgboost',
  'catboost',
  'lgbm',
  'lightgbm',
  'linearboost',
  'cart',
  'run',
  'rerun',
  'retry',
  'copy',
  'batch',
  'version',
]);

function isVariant(word: string): boolean {
  return VARIANT_WORDS.has(word) || /^v?\d/.test(word);
}

interface Entry {
  task: Project;
  words: string[];
}

function collectSuggestions(entries: Entry[], depth: number, out: Entry[][]) {
  if (entries.length < 2) return;

  // One task is named exactly what the others start with, so that is the project.
  if (depth >= 2 && entries.some((entry) => entry.words.length === depth)) {
    out.push(entries);
    return;
  }

  const byNextWord = new Map<string, Entry[]>();
  for (const entry of entries) {
    const word = entry.words[depth];
    if (word === undefined) continue;
    const list = byNextWord.get(word);
    if (list) list.push(entry);
    else byNextWord.set(word, [entry]);
  }

  // Everything still agrees: keep reading, so the name is as long as it can be.
  const [first] = byNextWord;
  if (byNextWord.size === 1 && first[1].length === entries.length) {
    // "Survey v2" and "Survey v2 rerun" belong to "Survey", not "Survey v2".
    if (depth === 0 || !isVariant(first[0])) {
      collectSuggestions(entries, depth + 1, out);
      return;
    }
  }

  // "Survey 2024" means "Survey" is already the subject, whatever follows it.
  const namesVariants = depth >= 2 && [...byNextWord.keys()].some(isVariant);
  if (depth < STRONG_PREFIX && !namesVariants) {
    const subjects = [...byNextWord].filter(
      ([word, list]) =>
        list.length > 1 &&
        (depth === 0 || !isVariant(word)) &&
        // In "Survey North raw RF", "raw" is a dataset and not a subject: only
        // a model follows it.
        (depth < 2 ||
          list.some(({ words }) => {
            const next = words[depth + 1];
            return next !== undefined && !isVariant(next);
          }))
    );
    if (subjects.length > 0) {
      for (const [, list] of subjects) collectSuggestions(list, depth + 1, out);
      return;
    }
  }

  // One shared word is weak evidence unless the rest only names variants.
  const onlyVariants = [...byNextWord.keys()].every(isVariant);
  if (depth >= 2 || (depth === 1 && onlyVariants)) out.push(entries);
}

/** The existing project's spelling of `name`, or `name` when it is a new one. */
export function matchParentName(tasks: Project[], name: string): string {
  const wanted = name.trim();
  for (const task of tasks) {
    const existing = getParentName(task);
    if (existing?.toLowerCase() === wanted.toLowerCase()) return existing;
  }
  return wanted;
}

/** The words the names share, written as they are in the first name. */
function sharedName(entries: Entry[]): string {
  let shared = 0;
  const [first, ...rest] = entries;
  while (
    shared < first.words.length &&
    rest.every((entry) => entry.words[shared] === first.words[shared]) &&
    (shared === 0 || !isVariant(first.words[shared]))
  ) {
    shared += 1;
  }
  const name = first.task.name.trim();
  const words = [...name.matchAll(/[^\s_\-–—:/|,()]+/g)];
  const last = words[shared - 1];
  return last ? name.slice(words[0].index, last.index + last[0].length) : name;
}

/**
 * Finds unfiled tasks whose names start the same way. These are guesses for a
 * person to accept or change, and are never applied on their own.
 */
export function suggestProjects(
  tasks: Project[]
): { name: string; tasks: Project[] }[] {
  const entries = tasks
    .filter((task) => !getParentName(task))
    .map((task) => ({
      task,
      words: task.name.toLowerCase().match(/[^\s_\-–—:/|,()]+/g) ?? [],
    }))
    .filter((entry) => entry.words.length > 0);

  const found: Entry[][] = [];
  collectSuggestions(entries, 0, found);

  return found
    .map((list) => ({
      name: sharedName(list),
      tasks: list.map((entry) => entry.task).sort(byRecent),
    }))
    .sort((a, b) => b.tasks.length - a.tasks.length);
}
