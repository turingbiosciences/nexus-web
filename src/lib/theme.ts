/**
 * Light, dark and system themes.
 *
 * The choice is kept in localStorage. The theme it resolves to is a `data-theme`
 * attribute on <html>, which globals.css uses to switch colors.
 */

export const THEMES = ['light', 'system', 'dark'] as const;
export type Theme = (typeof THEMES)[number];
export type ResolvedTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'nexus-theme';
/** Until someone chooses, follow their operating system. */
export const DEFAULT_THEME: Theme = 'system';

const DARK_QUERY = '(prefers-color-scheme: dark)';

/**
 * Inline script for <head>. It repeats what `applyTheme` does because it has to
 * run before the first paint, long before this module loads.
 */
export const THEME_INIT_SCRIPT = `(function () {
  var theme;
  try { theme = localStorage.getItem('${THEME_STORAGE_KEY}'); } catch (e) {}
  if (theme !== 'light' && theme !== 'dark') {
    theme = window.matchMedia('${DARK_QUERY}').matches ? 'dark' : 'light';
  }
  document.documentElement.dataset.theme = theme;
})();`;

// Used when localStorage is blocked, so the switch still works until reload.
let unsavedTheme: Theme | null = null;
const listeners = new Set<() => void>();

function isTheme(value: string | null): value is Theme {
  return (THEMES as readonly (string | null)[]).includes(value);
}

export function getTheme(): Theme {
  if (unsavedTheme) return unsavedTheme;
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(stored) ? stored : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export function getResolvedTheme(): ResolvedTheme {
  const theme = getTheme();
  if (theme !== 'system') return theme;
  return window.matchMedia?.(DARK_QUERY).matches ? 'dark' : 'light';
}

function applyTheme() {
  document.documentElement.dataset.theme = getResolvedTheme();
  listeners.forEach((listener) => listener());
}

export function setTheme(theme: Theme) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    unsavedTheme = null;
  } catch {
    unsavedTheme = theme;
  }
  applyTheme();
}

function handleStorage(event: StorageEvent) {
  // The key is null when all of localStorage is cleared.
  if (event.key === THEME_STORAGE_KEY || event.key === null) applyTheme();
}

/** Also follows OS changes and choices made in other tabs. */
export function subscribeToTheme(listener: () => void): () => void {
  if (listeners.size === 0) {
    window.matchMedia?.(DARK_QUERY).addEventListener('change', applyTheme);
    window.addEventListener('storage', handleStorage);
  }
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.matchMedia?.(DARK_QUERY).removeEventListener('change', applyTheme);
      window.removeEventListener('storage', handleStorage);
    }
  };
}
