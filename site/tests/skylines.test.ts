import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ROUTED_METRO_SLUGS, skylineSvg, visualCss } from '../src/render.ts';

describe('metro skylines', () => {
  it('draws one currentColor path for every routed metro, including New York City, Miami, Seattle, and Nashville', () => {
    const config = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'probe', 'config.json'), 'utf8')) as {
      markets: Array<{ slug: string }>;
      statewide: { slug: string };
    };
    const slugs = config.markets.map((market) => market.slug);
    expect(slugs).toEqual([...ROUTED_METRO_SLUGS]);
    expect(ROUTED_METRO_SLUGS).toEqual([
      'san-diego',
      'los-angeles',
      'sf-bay-area',
      'sacramento',
      'las-vegas',
      'new-york-city',
      'miami',
      'seattle',
      'nashville',
    ]);
    const paths = new Set<string>();
    for (const slug of slugs) {
      const svg = skylineSvg(slug);
      expect(svg).toContain(`data-metro="${slug}"`);
      expect(svg).toContain('fill="currentColor"');
      expect(svg.match(/<path\b/g)).toEqual(['<path']);
      expect(svg).not.toMatch(/<(?:rect|polygon|circle|polyline|line)\b/);
      const d = svg.match(/\sd="([^"]+)"/)?.[1] ?? '';
      expect(d.length).toBeGreaterThan(20);
      paths.add(d);
    }
    expect(paths.size).toBe(slugs.length);
    expect(skylineSvg(config.statewide.slug)).toBe('');
    expect(skylineSvg('not-a-metro')).toBe('');
    expect(visualCss()).not.toMatch(/fonts\.google|pagefind/i);
  });
});
