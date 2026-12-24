'use client';

import { useId, useMemo, useState } from 'react';
import { useProjects } from '@/components/providers/projects-provider';
import { getParentName } from '@/lib/project-tree';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';

interface NewProjectDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (id: string) => void;
}

export function NewProjectDialog({
  open,
  onClose,
  onCreated,
}: NewProjectDialogProps) {
  const { createProject, projects } = useProjects();
  const ids = useId();
  const [parent, setParent] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const parentNames = useMemo(
    () => [...new Set(projects.map(getParentName))].filter((n) => n !== null),
    [projects]
  );

  if (!open) return null;

  const reset = () => {
    setParent('');
    setName('');
    setDescription('');
    setError(null);
    setSubmitting(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Task name is required');
      return;
    }
    setSubmitting(true);
    try {
      const project = await createProject({
        name,
        description,
        parent: parent.trim() || undefined,
      });
      onCreated?.(project.id);
      reset();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create task');
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={() => {
          reset();
          onClose();
        }}
      />
      <div className="relative w-full max-w-lg card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="card-title">New Task</h2>
          <Button
            variant="ghost"
            size="sm"
            aria-label="Close dialog"
            onClick={() => {
              reset();
              onClose();
            }}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label
              htmlFor={`${ids}-parent`}
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Project (optional)
            </label>
            <input
              id={`${ids}-parent`}
              type="text"
              list={`${ids}-parents`}
              value={parent}
              onChange={(e) => setParent(e.target.value)}
              maxLength={255}
              className="w-full px-3 py-2 border border-gray-300 bg-surface text-gray-900 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-transparent"
              placeholder="Choose a project or type a new name"
            />
            <datalist id={`${ids}-parents`}>
              {parentNames.map((parentName) => (
                <option key={parentName} value={parentName} />
              ))}
            </datalist>
          </div>
          <div>
            <label
              htmlFor={`${ids}-name`}
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Task name
            </label>
            <input
              id={`${ids}-name`}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-transparent"
              placeholder="e.g. Filtered dataset, XGBoost"
              autoFocus
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description (optional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-transparent"
              placeholder="What this task is testing"
            />
          </div>
          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}
          <div className="flex items-center justify-end gap-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                reset();
                onClose();
              }}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Task'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
