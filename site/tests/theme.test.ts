import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  createThemeHarness,
  DAY_THEME_COLOR,
  documentHeadThemeTags,
  isPureWhite,
  NIGHT_THEME_COLOR,
  runThemeSource,
  stylesheetLink,
  THEME_BOOT,
  THEME_COLOR_META,
  THEME_STORAGE_KEY,
  THEME_TOGGLE,
  themeContrastViolations,
  themeToggleButton,
  themeToggleScript,
  TOKENS,
} from '../src/render.ts';

const siteDir = join(dirname(fileURLToPath(import.meta.url)), '..');

function htmlFiles(): string[] {
  const root = ['index.html', '410.html'].map((name) => join(siteDir, name));
  const templates = readdirSync(join(siteDir, 'templates'))
    .filter((name) => name.endsWith('.html'))
    .map((name) => join(siteDir, 'templates', name));
  return [...root, ...templates];
}

describe('theme service', () => {
  it('defaults to night service and one theme-color meta', () => {
    const harness = createThemeHarness();
    runThemeSource(THEME_BOOT, harness);
    expect(harness.console.errors).toEqual([]);
    expect(harness.document.documentElement.getAttribute('data-theme')).toBe('night');
    expect(harness.meta.getAttribute('content')).toBe(NIGHT_THEME_COLOR);
    expect(documentHeadThemeTags().match(/<meta name="theme-color"/g)).toEqual(['<meta name="theme-color"']);
    expect(THEME_BOOT).toContain(THEME_COLOR_META);
    expect(THEME_TOGGLE).toContain(THEME_COLOR_META);
    expect(THEME_BOOT).toContain(NIGHT_THEME_COLOR);
    expect(THEME_TOGGLE).toContain(NIGHT_THEME_COLOR);
    expect(THEME_BOOT).toContain(DAY_THEME_COLOR);
    expect(THEME_TOGGLE).toContain(DAY_THEME_COLOR);
  });

  it('restores day service from storage', () => {
    const harness = createThemeHarness({ stored: 'day' });
    runThemeSource(THEME_BOOT, harness);
    expect(harness.document.documentElement.getAttribute('data-theme')).toBe('day');
    expect(harness.meta.getAttribute('content')).toBe(DAY_THEME_COLOR);
    expect(harness.storage.getItem(THEME_STORAGE_KEY)).toBe('day');
  });

  it('syncs aria-pressed and theme-color on toggle click', () => {
    const harness = createThemeHarness();
    runThemeSource(THEME_BOOT, harness);
    runThemeSource(THEME_TOGGLE, harness);
    expect(harness.button.getAttribute('aria-pressed')).toBe('false');
    harness.button.click();
    expect(harness.document.documentElement.getAttribute('data-theme')).toBe('day');
    expect(harness.button.getAttribute('aria-pressed')).toBe('true');
    expect(harness.meta.getAttribute('content')).toBe(DAY_THEME_COLOR);
    expect(harness.storage.getItem(THEME_STORAGE_KEY)).toBe('day');
    harness.button.click();
    expect(harness.document.documentElement.getAttribute('data-theme')).toBe('night');
    expect(harness.button.getAttribute('aria-pressed')).toBe('false');
    expect(harness.meta.getAttribute('content')).toBe(NIGHT_THEME_COLOR);
    expect(harness.storage.getItem(THEME_STORAGE_KEY)).toBe('night');
    expect(harness.console.errors).toEqual([]);
  });

  it('falls back to night when storage throws and still toggles', () => {
    const harness = createThemeHarness({ throwOnGet: true, throwOnSet: true });
    expect(() => runThemeSource(THEME_BOOT, harness)).not.toThrow();
    expect(harness.document.documentElement.getAttribute('data-theme')).toBe('night');
    expect(harness.meta.getAttribute('content')).toBe(NIGHT_THEME_COLOR);
    expect(() => runThemeSource(THEME_TOGGLE, harness)).not.toThrow();
    expect(() => harness.button.click()).not.toThrow();
    expect(harness.document.documentElement.getAttribute('data-theme')).toBe('day');
    expect(harness.button.getAttribute('aria-pressed')).toBe('true');
    expect(harness.meta.getAttribute('content')).toBe(DAY_THEME_COLOR);
    expect(harness.console.errors).toEqual([]);
  });

  it('keeps day cards off pure white and meets WCAG 2.2 AA', () => {
    expect(isPureWhite(TOKENS.day.card)).toBe(false);
    expect(isPureWhite(TOKENS.day.bg)).toBe(false);
    expect(TOKENS.day.card).not.toBe('#ffffff');
    expect(themeContrastViolations()).toEqual([]);
  });

  it('stamps the same theme tags on every page without replacing links', () => {
    for (const file of htmlFiles()) {
      const html = readFileSync(file, 'utf8');
      expect(html).toContain(documentHeadThemeTags());
      expect(html).toContain(stylesheetLink());
      expect(html).toContain(themeToggleButton());
      expect(html).toContain(themeToggleScript());
      expect(html.match(/<meta name="theme-color"/g)).toEqual(['<meta name="theme-color"']);
      expect(html).not.toMatch(/pagefind/i);
      expect(html).toMatch(/<a [^>]*href="/);
    }
  });
});
