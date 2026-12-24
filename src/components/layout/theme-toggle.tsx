'use client';

import { useId } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '@/hooks/use-theme';
import { THEMES, type Theme } from '@/lib/theme';

const OPTIONS: Record<Theme, { label: string; Icon: typeof Sun }> = {
  light: { label: 'Light theme', Icon: Sun },
  system: { label: 'Match system theme', Icon: Monitor },
  dark: { label: 'Dark theme', Icon: Moon },
};

/** Radio inputs, so arrow keys and screen readers work without extra code. */
export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const name = useId();

  return (
    <fieldset className="inline-flex h-7 items-center rounded-md border border-gray-300 bg-surface">
      <legend className="sr-only">Theme</legend>
      {THEMES.map((option) => {
        const { label, Icon } = OPTIONS[option];
        return (
          <label
            key={option}
            title={label}
            className="relative flex h-full w-7 cursor-pointer items-center justify-center rounded text-gray-500 transition-colors hover:text-gray-900 has-checked:bg-brand-100 has-checked:text-brand-800 has-focus-visible:ring-2 has-focus-visible:ring-ring"
          >
            <input
              type="radio"
              name={name}
              value={option}
              checked={theme === option}
              onChange={() => setTheme(option)}
              aria-label={label}
              className="sr-only"
            />
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </label>
        );
      })}
    </fieldset>
  );
}
