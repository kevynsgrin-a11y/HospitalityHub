import { describe, expect, it } from 'vitest';
import {
  payDisplay,
  RECEIPT,
  receiptEdgeGaps,
  receiptHoleCenters,
  renderJobCard,
  renderReceipt,
  visualCss,
  type PayInput,
} from '../src/render.ts';

function pay(overrides: Partial<PayInput>): PayInput {
  return {
    compensationRaw: overrides.compensationRaw ?? null,
    compensationMin: overrides.compensationMin ?? null,
    compensationMax: overrides.compensationMax ?? null,
    compensationUnit: overrides.compensationUnit ?? null,
    state: overrides.state ?? null,
  };
}

function cssBlock(css: string, header: string): string {
  const start = css.indexOf(header);
  expect(start).toBeGreaterThanOrEqual(0);
  const open = css.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < css.length; i += 1) {
    const ch = css[i];
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) return css.slice(open + 1, i);
    }
  }
  throw new Error(`unclosed ${header}`);
}

describe('receipt pay display', () => {
  it('shows supplied raw text', () => {
    expect(payDisplay(pay({ compensationRaw: '  $18 an hour  ', compensationMin: 10, compensationMax: 12, state: 'CA' }))).toBe('$18 an hour');
  });

  it('shows a numeric range when raw is missing', () => {
    expect(payDisplay(pay({ compensationMin: 22, compensationMax: 18, compensationUnit: 'hr', state: 'NY' }))).toBe('$18\u2013$22/hr');
  });

  it('falls through whitespace-only raw to the numeric range', () => {
    expect(payDisplay(pay({ compensationRaw: ' \n\t ', compensationMin: 18, compensationMax: 22, compensationUnit: 'hr', state: 'NV' }))).toBe('$18\u2013$22/hr');
  });

  it('says Pay not stated for California when nothing was supplied', () => {
    expect(payDisplay(pay({ compensationRaw: '   ', state: 'ca' }))).toBe('Pay not stated');
  });

  it('says See posting outside California when nothing was supplied', () => {
    expect(payDisplay(pay({ compensationRaw: '', state: 'FL' }))).toBe('See posting');
    expect(payDisplay(pay({ state: null }))).toBe('See posting');
  });

  it('escapes raw pay inside the receipt', () => {
    expect(renderReceipt(pay({ compensationRaw: '<b>$18</b>', state: 'CA' }))).toContain('<b>$18</b>');
  });
});

describe('receipt geometry and apply dock', () => {
  it('keeps scallops symmetric through 728px with no flat right edge', () => {
    for (const width of [360, 728]) {
      const gaps = receiptEdgeGaps(width);
      expect(gaps.left).toBeCloseTo(gaps.right, 5);
      expect(gaps.flatRight).toBe(false);
      expect(gaps.right).toBeLessThanOrEqual(RECEIPT.radiusPx);
      const centers = receiptHoleCenters(width);
      const last = centers[centers.length - 1] ?? 0;
      expect(last).toBeLessThanOrEqual(width);
    }
    const css = visualCss();
    expect(css).toContain(`max-width: ${RECEIPT.maxWidthPx}px`);
    expect(css).toContain('mask-position: center top');
    expect(css).toContain('mask-repeat: repeat-x');
    expect(css).not.toMatch(/polygon\([^)]*100%/);
  });

  it('keeps the 360px apply dock from covering footer and report links', () => {
    const block = cssBlock(visualCss(), '@media (max-width: 360px)');
    expect(block).toContain('.apply-dock');
    expect(block).toMatch(/position:\s*sticky/);
    expect(block).not.toMatch(/position:\s*fixed/);
    expect(block).toContain('footer.site');
    expect(block).toContain('.report-links');
    expect(block).toContain('a.report');
    expect(block).toContain('z-index: 2');
  });

  it('sweeps article.job and staggers with nth-of-type only when motion is ok', () => {
    const css = visualCss();
    const motion = cssBlock(css, '@media (prefers-reduced-motion: no-preference)');
    expect(motion).toContain('article.job:hover::before');
    expect(motion).toMatch(/article\.job:nth-of-type\(\d+\)/);
    expect(motion).not.toMatch(/:nth-child/);
    const before = css.slice(0, css.indexOf('@media (prefers-reduced-motion: no-preference)'));
    expect(before).not.toContain('onrail-sweep');
    expect(before).not.toContain(':nth-of-type');
    expect(renderJobCard({ href: '/jobs/1/', title: 'Server', employer: 'House', city: 'Miami' })).toMatch(/^<article class="job">/);
  });
});
