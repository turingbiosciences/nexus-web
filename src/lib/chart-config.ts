/**
 * Centralized chart configuration for consistent styling across all chart components.
 * This eliminates repeated color palette and style definitions.
 *
 * Colours come from the brand scale in brand.ts rather than Tailwind's blue, so
 * charts match the rest of the app and the marketing site.
 */

import { BRAND, BRAND_SCALE } from '@/lib/brand';

/**
 * Color palettes for various chart types
 */
export const CHART_COLORS = {
  /**
   * Brand gradient for single-model feature importance (dark to light)
   */
  brandGradient: [
    BRAND_SCALE[900],
    BRAND_SCALE[800],
    BRAND_SCALE[700],
    BRAND_SCALE[600],
    BRAND_SCALE[500],
    BRAND_SCALE[400],
    BRAND_SCALE[300],
    BRAND_SCALE[200],
    BRAND_SCALE[100],
    BRAND_SCALE[50],
  ],

  /**
   * Reverse brand gradient (light to dark for normalized charts)
   */
  brandGradientReverse: [
    BRAND_SCALE[50],
    BRAND_SCALE[100],
    BRAND_SCALE[200],
    BRAND_SCALE[300],
    BRAND_SCALE[400],
    BRAND_SCALE[500],
    BRAND_SCALE[600],
    BRAND_SCALE[700],
    BRAND_SCALE[800],
    BRAND_SCALE[900],
  ],

  /**
   * Multi-color palette for comparing multiple models
   */
  multiModel: [
    BRAND.ink,
    BRAND.teal,
    BRAND.amber,
    BRAND_SCALE[400],
    BRAND.umber,
    BRAND.slate,
    BRAND_SCALE[700],
    BRAND.mist,
  ],
} as const;

/**
 * Get a color from a palette by index (cycles through colors if index exceeds palette length)
 */
export function getChartColor(
  palette: readonly string[],
  index: number
): string {
  return palette[index % palette.length];
}

/**
 * Standard tooltip styling for Recharts
 */
export const TOOLTIP_STYLE = {
  backgroundColor: '#fff',
  border: '1px solid #e5e7eb',
  borderRadius: '0.375rem',
} as const;

/**
 * Standard tooltip label styling (for dark text)
 */
export const TOOLTIP_LABEL_STYLE = {
  color: '#374151',
} as const;

/**
 * Format a numeric value for tooltip display.
 *
 * Recharts types a tooltip value as `ValueType | undefined` -- a number, a
 * string, an array of either, or nothing -- so a formatter cannot promise it a
 * number. Calling `.toFixed()` on whatever arrives is a runtime TypeError, so
 * coerce and fall back instead of trusting the type.
 */
export function formatTooltipValue(
  value: number | string | readonly (number | string)[] | null | undefined,
  decimals: number = 4
): string {
  const numeric = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(numeric) ? numeric.toFixed(decimals) : '—';
}
