import { readFileSync } from 'fs';
import { join } from 'path';
import { BRAND_SCALE, BRAND_SCALE_DARK } from '@/lib/brand';
import {
  THEME_INIT_SCRIPT,
  THEME_STORAGE_KEY,
  getResolvedTheme,
  getTheme,
  setTheme,
  subscribeToTheme,
} from '../theme';

let osDark = false;
let osListeners: Set<() => void>;

function setOsDark(value: boolean) {
  osDark = value;
  osListeners.forEach((listener) => listener());
}

const pageTheme = () => document.documentElement.dataset.theme;

beforeEach(() => {
  osDark = false;
  osListeners = new Set();
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
  window.matchMedia = jest.fn().mockImplementation(() => ({
    get matches() {
      return osDark;
    },
    addEventListener: (_: string, fn: () => void) => osListeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => osListeners.delete(fn),
  }));
});

describe('theme', () => {
  it('follows the operating system until a theme is chosen', () => {
    expect(getTheme()).toBe('system');
    expect(getResolvedTheme()).toBe('light');
    osDark = true;
    expect(getResolvedTheme()).toBe('dark');
  });

  it('saves and applies a choice over the operating system', () => {
    osDark = true;
    setTheme('light');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect(getResolvedTheme()).toBe('light');
    expect(pageTheme()).toBe('light');
  });

  it('ignores an unknown stored value', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'sepia');
    expect(getTheme()).toBe('system');
  });

  it('updates the page when the operating system changes', () => {
    const listener = jest.fn();
    const unsubscribe = subscribeToTheme(listener);
    setOsDark(true);
    expect(pageTheme()).toBe('dark');
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    expect(osListeners.size).toBe(0);
  });

  it('follows a choice made in another tab', () => {
    const unsubscribe = subscribeToTheme(jest.fn());
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    window.dispatchEvent(
      new StorageEvent('storage', { key: THEME_STORAGE_KEY })
    );
    expect(pageTheme()).toBe('dark');
    unsubscribe();
  });

  it('still switches when storage is blocked', () => {
    const setItem = jest
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('blocked');
      });
    setTheme('dark');
    expect(getTheme()).toBe('dark');
    expect(pageTheme()).toBe('dark');
    setItem.mockRestore();
    setTheme('system');
  });
});

describe('THEME_INIT_SCRIPT', () => {
  const run = () => new Function(THEME_INIT_SCRIPT)();

  it.each([
    [null, true, 'dark'],
    [null, false, 'light'],
    ['system', true, 'dark'],
    ['light', true, 'light'],
    ['dark', false, 'dark'],
  ])('stored %s with OS dark %s gives %s', (stored, dark, expected) => {
    if (stored) window.localStorage.setItem(THEME_STORAGE_KEY, stored);
    osDark = dark;
    run();
    expect(pageTheme()).toBe(expected);
    expect(getResolvedTheme()).toBe(expected);
  });
});

describe('globals.css', () => {
  it('repeats both brand scales from brand.ts', () => {
    const css = readFileSync(
      join(process.cwd(), 'src/app/globals.css'),
      'utf8'
    );
    const [light, dark] = css.split(":root[data-theme='dark'] {", 2);
    Object.entries(BRAND_SCALE).forEach(([step, hex]) =>
      expect(light).toContain(`--color-brand-${step}: ${hex.toLowerCase()};`)
    );
    Object.entries(BRAND_SCALE_DARK).forEach(([step, hex]) =>
      expect(dark).toContain(`--color-brand-${step}: ${hex.toLowerCase()};`)
    );
  });
});
