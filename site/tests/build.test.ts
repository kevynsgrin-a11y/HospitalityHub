import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { buildSite } from '../src/build.ts';
import { visualCss } from '../src/render.ts';

describe('site build', () => {
  it('writes dist with the on-the-rail stylesheet and no broken assets', async () => {
    const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
    await buildSite(root);
    const css = readFileSync(join(root, 'site', 'assets', 'on-the-rail.css'), 'utf8');
    expect(css).toBe(visualCss());
    const distCss = readFileSync(join(root, 'site', 'dist', 'assets', 'on-the-rail.css'), 'utf8');
    expect(distCss).toBe(visualCss());
    const index = readFileSync(join(root, 'site', 'dist', 'index.html'), 'utf8');
    expect(index).toContain('/assets/on-the-rail.css');
    expect(index).toContain('/assets/styles.css');
  });
});
