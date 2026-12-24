/**
 * Turing Biosciences brand tokens.
 *
 * Extracted from the marketing site (turingbio-astro, src/styles/global.css) so
 * the app and the public site agree on one palette. When the site's palette
 * changes, change it here -- these are the source of truth for globals.css, the
 * logo assets in public/, and the chart palettes in chart-config.ts.
 */

/** The marketing site's named colours, verbatim. */
export const BRAND = {
  /** Darkest text and dark section backgrounds. */
  ink: '#13303D',
  ink2: '#1C4A5A',
  slate: '#41525C',
  mute: '#6E7E88',
  mist: '#B9CBD2',
  /** Warm off-white page background. */
  paper: '#FDFBF6',
  /** Slightly deeper panel background. */
  panel: '#F6F3EC',
  line: '#DDD6C8',
  /** Primary accent. Interactive elements, links, primary buttons. */
  teal: '#1C7C8A',
  /** Secondary accent. Highlights and the logo's centre node. */
  amber: '#E0A458',
  umber: '#9A5F1C',
} as const;

/**
 * Tiered scale built around `BRAND.teal` as the 600 step, so it drops into the
 * same slots Tailwind's `blue-*` occupied. 900 is `BRAND.ink`, which is what
 * ties the scale back to the marketing site rather than being a tint of teal.
 *
 * Contrast against white, checked for every pair the app actually uses:
 * 600 4.88:1, 700 6.7:1, 800 9.26:1 -- all AA for normal text. 500 is 3.7:1,
 * used only for non-text UI (progress fills, status dots, focus rings).
 */
export const BRAND_SCALE = {
  50: '#EFF8FA',
  100: '#DAF0F3',
  200: '#B6E1E8',
  300: '#86CBD6',
  400: '#4FAEBE',
  500: '#2A91A2',
  600: '#1C7C8A',
  700: '#176571',
  800: '#174E58',
  900: '#13303D',
  950: '#0C2029',
} as const;

/**
 * The same scale for the dark theme. It runs the other way: low steps are dark
 * tints for backgrounds and high steps are light, for text. That lets
 * `bg-brand-50 text-brand-800` stay readable in both themes with no `dark:`
 * variants. 500 is unchanged because it is only used for non-text UI.
 *
 * Because 600 is light here, never put white text on `bg-brand-600`. Use
 * `bg-primary`, which stays teal in both themes.
 */
export const BRAND_SCALE_DARK = {
  50: '#122C35',
  100: '#163A45',
  200: '#1F4F5C',
  300: '#2C6B7A',
  400: '#3B8796',
  500: '#2A91A2',
  600: '#5BBCCB',
  700: '#7FCDD9',
  800: '#A6DEE6',
  900: '#D3EFF3',
  950: '#EFF8FA',
} as const;

/** Product name, as it appears in the title bar and the footer. */
export const BRAND_NAME = 'Turing Biosciences';

/** What this app is, for <meta name="description">. */
export const BRAND_DESCRIPTION =
  'Nexus maps the mechanisms of disease. Secure data management and machine learning for the Turing Biosciences platform.';
