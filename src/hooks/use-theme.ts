'use client';

import { useSyncExternalStore } from 'react';
import { CHART_COLORS, CHART_COLORS_DARK } from '@/lib/chart-config';
import {
  DEFAULT_THEME,
  getResolvedTheme,
  getTheme,
  setTheme,
  subscribeToTheme,
  type ResolvedTheme,
  type Theme,
} from '@/lib/theme';

export function useTheme() {
  const theme = useSyncExternalStore<Theme>(
    subscribeToTheme,
    getTheme,
    () => DEFAULT_THEME
  );
  const resolvedTheme = useSyncExternalStore<ResolvedTheme>(
    subscribeToTheme,
    getResolvedTheme,
    () => 'light'
  );

  return { theme, resolvedTheme, setTheme };
}

/** Chart palettes that stay visible on the current theme's cards. */
export function useChartColors() {
  const { resolvedTheme } = useTheme();
  return resolvedTheme === 'dark' ? CHART_COLORS_DARK : CHART_COLORS;
}
