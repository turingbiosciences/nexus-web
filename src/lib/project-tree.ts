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

/** Splits tasks by the word at `depth`. Names that end before it are left out. */
function groupByWord(entries: Entry[], depth: number): Map<string, Entry[]> {
  const byWord = new Map<string, Entry[]>();
  for (const entry of entries) {
    const word = entry.words[depth];
    if (word === undefined) continue;
    const list = byWord.get(word);
    if (list) list.push(entry);
    else byWord.set(word, [entry]);
  }
  return byWord;
}

/** Whether a name goes on at `depth` with more than a model or a repeat. */
function hasSubjectWord({ words }: Entry, depth: number): boolean {
  return depth < words.length && !isVariant(words[depth]);
}

/**
 * The sets of tasks that each look like a separate project, or none when the
 * words read so far already name the project.
 */
function splitBySubject(
  byWord: Map<string, Entry[]>,
  depth: number
): Entry[][] {
  const repeated = [...byWord.values()].filter((list) => list.length > 1);
  if (depth === 0) return repeated;

  const named = repeated.filter(([entry]) => hasSubjectWord(entry, depth));
  if (depth === 1) return named;

  // "Survey 2024" means "Survey" is already the subject, whatever follows it.
  if (depth >= STRONG_PREFIX || [...byWord.keys()].some(isVariant)) return [];

  // In "Survey North raw RF", "raw" is a dataset and not a subject: only a
  // model follows it.
  return named.filter((list) =>
    list.some((entry) => hasSubjectWord(entry, depth + 1))
  );
}

/** Finds sets of tasks that share a name, given that `depth` words match. */
function findSharedNames(entries: Entry[], depth: number): Entry[][] {
  if (entries.length < 2) return [];

  // One task is named exactly what the others start with, so that is the project.
  if (depth >= 2 && entries.some(({ words }) => words.length === depth)) {
    return [entries];
  }

  // Everything still agrees: keep reading, so the name is as long as it can be.
  // "Survey v2" and "Survey v2 rerun" belong to "Survey", not "Survey v2".
  const byWord = groupByWord(entries, depth);
  const [[word, agreeing] = []] = byWord;
  if (
    word !== undefined &&
    agreeing?.length === entries.length &&
    (depth === 0 || !isVariant(word))
  ) {
    return findSharedNames(entries, depth + 1);
  }

  const subjects = splitBySubject(byWord, depth);
  if (subjects.length > 0) {
    return subjects.flatMap((list) => findSharedNames(list, depth + 1));
  }

  // One shared word is weak evidence unless the rest only names variants.
  const onlyVariants = [...byWord.keys()].every(isVariant);
  return depth >= 2 || (depth === 1 && onlyVariants) ? [entries] : [];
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

  return findSharedNames(entries, 0)
    .map((list) => ({
      name: sharedName(list),
      tasks: list.map((entry) => entry.task).sort(byRecent),
    }))
    .sort((a, b) => b.tasks.length - a.tasks.length);
}
