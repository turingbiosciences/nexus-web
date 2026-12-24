'use client';

import { useState } from 'react';
import { Project } from '@/types/project';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';

interface SuggestedProjectsDialogProps {
  suggestions: { name: string; tasks: Project[] }[];
  onClose: () => void;
  /** Resolves to false when some of the tasks could not be moved. */
  onMove: (ids: string[], parent: string) => Promise<boolean>;
}

/** Lets the user check, rename and trim suggested projects before saving. */
export function SuggestedProjectsDialog({
  suggestions,
  onClose,
  onMove,
}: SuggestedProjectsDialogProps) {
  // Copied once: saving a project shortens the live list under the dialog.
  const [drafts, setDrafts] = useState(() =>
    suggestions.map(({ name, tasks }) => ({
      name,
      tasks,
      picked: new Set(tasks.map((t) => t.id)),
    }))
  );
  const [saving, setSaving] = useState(false);
  const ready = drafts.filter((d) => d.picked.size > 0 && d.name.trim());

  const change = (index: number, patch: Partial<(typeof drafts)[number]>) =>
    setDrafts((prev) =>
      prev.map((d, i) => (i === index ? { ...d, ...patch } : d))
    );

  const save = async () => {
    setSaving(true);
    for (const draft of ready) await onMove([...draft.picked], draft.name);
    onClose();
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Suggested projects"
      className="max-w-2xl"
    >
      <p className="text-sm text-gray-600">
        These tasks have names that start the same way. Nothing changes until
        you save, and tasks can be moved again later.
      </p>
      <ul className="mt-4 space-y-3">
        {drafts.map((draft, index) => (
          <li
            key={draft.tasks[0].id}
            className="rounded-lg border border-gray-200 p-3"
          >
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                aria-label={`Include ${draft.name}`}
                className="h-4 w-4 shrink-0 accent-brand-600"
                checked={draft.picked.size > 0}
                onChange={(e) =>
                  change(index, {
                    picked: new Set(
                      e.target.checked ? draft.tasks.map((t) => t.id) : []
                    ),
                  })
                }
              />
              <input
                type="text"
                aria-label="Project name"
                value={draft.name}
                maxLength={255}
                onChange={(e) => change(index, { name: e.target.value })}
                className="h-9 min-w-0 flex-1 rounded-lg border border-gray-300 bg-surface px-3 text-sm font-medium text-gray-900 focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <details className="mt-2 pl-7 text-sm text-gray-700">
              <summary className="cursor-pointer text-gray-600">
                {draft.picked.size} of {draft.tasks.length} tasks
              </summary>
              <ul className="mt-2 space-y-1.5">
                {draft.tasks.map((task) => (
                  <li key={task.id}>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        className="h-4 w-4 shrink-0 accent-brand-600"
                        checked={draft.picked.has(task.id)}
                        onChange={() => {
                          const picked = new Set(draft.picked);
                          if (!picked.delete(task.id)) picked.add(task.id);
                          change(index, { picked });
                        }}
                      />
                      {task.name}
                    </label>
                  </li>
                ))}
              </ul>
            </details>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="outline" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button onClick={save} disabled={saving || ready.length === 0}>
          {saving
            ? 'Saving...'
            : `Create ${ready.length} project${ready.length === 1 ? '' : 's'}`}
        </Button>
      </div>
    </Modal>
  );
}
