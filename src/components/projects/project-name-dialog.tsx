'use client';

import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';

interface ProjectNameDialogProps {
  title: string;
  hint: string;
  action: string;
  initialName?: string;
  /** Existing project names to offer. */
  options?: string[];
  onClose: () => void;
  onSubmit: (name: string) => Promise<void>;
}

/** Asks for a project name, for moving tasks or renaming a project. */
export function ProjectNameDialog({
  title,
  hint,
  action,
  initialName = '',
  options = [],
  onClose,
  onSubmit,
}: ProjectNameDialogProps) {
  const id = useId();
  const [name, setName] = useState(initialName);
  const [saving, setSaving] = useState(false);
  const trimmed = name.trim();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await onSubmit(trimmed);
    onClose();
  };

  return (
    <Modal isOpen onClose={onClose} title={title}>
      <form onSubmit={handleSubmit}>
        <label
          htmlFor={id}
          className="block text-sm font-medium text-gray-700 mb-2"
        >
          Project
        </label>
        <input
          id={id}
          type="text"
          list={`${id}-options`}
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={255}
          autoFocus
          className="w-full rounded-lg border border-gray-300 bg-surface px-3 py-2 text-gray-900 focus:ring-2 focus:ring-brand-500"
        />
        <datalist id={`${id}-options`}>
          {options.map((option) => (
            <option key={option} value={option} />
          ))}
        </datalist>
        <p className="mt-2 text-sm text-gray-600">{hint}</p>
        <div className="mt-6 flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={saving || !trimmed || trimmed === initialName}
          >
            {saving ? 'Saving...' : action}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
