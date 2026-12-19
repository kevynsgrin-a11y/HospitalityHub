// On-the-rail visual layer. Night service is the default.
// Day service cards are never pure white. Both services are checked for WCAG 2.2 AA.

export const THEME_STORAGE_KEY = 'hh-service';
export const THEME_COLOR_META = 'meta[name="theme-color"]';
export const NIGHT_THEME_COLOR = '#14181a';
export const DAY_THEME_COLOR = '#f3efe6';

export const TOKENS = {
  night: {
    bg: '#14181a',
    card: '#1e2628',
    ink: '#f3efe4',
    muted: '#c8c2b4',
    accent: '#8fd0a8',
    accentInk: '#102018',
    line: '#8ea0a4',
  },
  day: {
    bg: '#f3efe6',
    card: '#e7e1d4',
    ink: '#1c1914',
    muted: '#3f3a32',
    accent: '#0b5c34',
    accentInk: '#f7f4ec',
    line: '#5c564c',
  },
} as const;

export const RECEIPT = {
  maxWidthPx: 728,
  pitchPx: 16,
  radiusPx: 7,
} as const;

/** Routed metros from probe/config.json. Measurement-only California is not a skyline. */
export const ROUTED_METRO_SLUGS = [
  'san-diego',
  'los-angeles',
  'sf-bay-area',
  'sacramento',
  'las-vegas',
  'new-york-city',
  'miami',
  'seattle',
  'nashville',
] as const;

export type RoutedMetroSlug = (typeof ROUTED_METRO_SLUGS)[number];

export interface PayInput {
  compensationRaw: string | null;
  compensationMin: number | null;
  compensationMax: number | null;
  compensationUnit: string | null;
  state: string | null;
}

type AttrEl = {
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
  addEventListener(type: string, fn: () => void): void;
  click(): void;
};

export interface ThemeConsole {
  errors: unknown[][];
  logs: unknown[][];
  error(...args: unknown[]): void;
  log(...args: unknown[]): void;
}

export interface ThemeStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface ThemeHarness {
  document: {
    documentElement: AttrEl;
    querySelector(sel: string): AttrEl | null;
  };
  storage: ThemeStorage;
  console: ThemeConsole;
  button: AttrEl;
  meta: AttrEl;
}

interface ContrastPair {
  name: string;
  fg: string;
  bg: string;
  min: number;
}

function hexChannel(hex: string, index: number): number {
  const n = Number.parseInt(hex.slice(index, index + 2), 16);
  if (!Number.isFinite(n)) throw new Error(`bad color ${hex}`);
  return n;
}

function linear(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function contrastRatio(foreground: string, background: string): number {
  const lum = (hex: string): number => {
    const h = hex.trim().toLowerCase();
    if (!/^#[0-9a-f]{6}$/.test(h)) throw new Error(`bad color ${hex}`);
    const r = linear(hexChannel(h, 1));
    const g = linear(hexChannel(h, 3));
    const b = linear(hexChannel(h, 5));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const a = lum(foreground);
  const b = lum(background);
  const hi = Math.max(a, b);
  const lo = Math.min(a, b);
  return (hi + 0.05) / (lo + 0.05);
}

export function isPureWhite(color: string): boolean {
  const c = color.trim().toLowerCase().replace(/\s+/g, '');
  return c === 'white' || c === '#fff' || c === '#ffffff' || c === 'rgb(255,255,255)';
}

export function themeContrastViolations(): string[] {
  const pairs: ContrastPair[] = [
    { name: 'night ink on bg', fg: TOKENS.night.ink, bg: TOKENS.night.bg, min: 4.5 },
    { name: 'night ink on card', fg: TOKENS.night.ink, bg: TOKENS.night.card, min: 4.5 },
    { name: 'night muted on bg', fg: TOKENS.night.muted, bg: TOKENS.night.bg, min: 4.5 },
    { name: 'night muted on card', fg: TOKENS.night.muted, bg: TOKENS.night.card, min: 4.5 },
    { name: 'night accent on bg', fg: TOKENS.night.accent, bg: TOKENS.night.bg, min: 4.5 },
    { name: 'night accent on card', fg: TOKENS.night.accent, bg: TOKENS.night.card, min: 4.5 },
    { name: 'night accent ink', fg: TOKENS.night.accentInk, bg: TOKENS.night.accent, min: 4.5 },
    { name: 'night line on bg', fg: TOKENS.night.line, bg: TOKENS.night.bg, min: 3 },
    { name: 'night line on card', fg: TOKENS.night.line, bg: TOKENS.night.card, min: 3 },
    { name: 'day ink on bg', fg: TOKENS.day.ink, bg: TOKENS.day.bg, min: 4.5 },
    { name: 'day ink on card', fg: TOKENS.day.ink, bg: TOKENS.day.card, min: 4.5 },
    { name: 'day muted on bg', fg: TOKENS.day.muted, bg: TOKENS.day.bg, min: 4.5 },
    { name: 'day muted on card', fg: TOKENS.day.muted, bg: TOKENS.day.card, min: 4.5 },
    { name: 'day accent on bg', fg: TOKENS.day.accent, bg: TOKENS.day.bg, min: 4.5 },
    { name: 'day accent on card', fg: TOKENS.day.accent, bg: TOKENS.day.card, min: 4.5 },
    { name: 'day accent ink', fg: TOKENS.day.accentInk, bg: TOKENS.day.accent, min: 4.5 },
    { name: 'day line on bg', fg: TOKENS.day.line, bg: TOKENS.day.bg, min: 3 },
    { name: 'day line on card', fg: TOKENS.day.line, bg: TOKENS.day.card, min: 3 },
  ];
  const out: string[] = [];
  if (isPureWhite(TOKENS.day.card) || isPureWhite(TOKENS.day.bg)) {
    out.push('day service surface is pure white');
  }
  for (const pair of pairs) {
    const ratio = contrastRatio(pair.fg, pair.bg);
    if (ratio < pair.min) out.push(`${pair.name} ${ratio.toFixed(2)} < ${pair.min}`);
  }
  return out;
}

function themeAssign(night: string, day: string): string {
  return [
    `  var sel = '${THEME_COLOR_META}';`,
    `  var night = '${night}';`,
    `  var day = '${day}';`,
    '  var meta = document.querySelector(sel);',
    "  document.documentElement.setAttribute('data-theme', theme);",
    "  if (meta) meta.setAttribute('content', theme === 'day' ? day : night);",
  ].join('\n');
}

/** Inline head script. Night unless storage holds day or night. Storage failure stays on night. */
export const THEME_BOOT = `(function () {
  var theme = 'night';
  try {
    var stored = localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});
    if (stored === 'day' || stored === 'night') theme = stored;
  } catch (err) {
    theme = 'night';
  }
${themeAssign(NIGHT_THEME_COLOR, DAY_THEME_COLOR)}
})();`;

/** Inline control script. Updates the same theme-color meta, aria-pressed, and storage. */
export const THEME_TOGGLE = `(function () {
  var button = document.querySelector('[data-theme-toggle]');
  if (!button) return;
  function apply(theme, persist) {
${themeAssign(NIGHT_THEME_COLOR, DAY_THEME_COLOR)}
    button.setAttribute('aria-pressed', theme === 'day' ? 'true' : 'false');
    if (!persist) return;
    try { localStorage.setItem(${JSON.stringify(THEME_STORAGE_KEY)}, theme); } catch (err) {}
  }
  var current = document.documentElement.getAttribute('data-theme') === 'day' ? 'day' : 'night';
  apply(current, false);
  button.addEventListener('click', function () {
    var next = document.documentElement.getAttribute('data-theme') === 'day' ? 'night' : 'day';
    apply(next, true);
  });
})();`;

export function documentHeadThemeTags(): string {
  return [
    `<meta name="theme-color" content="${NIGHT_THEME_COLOR}">`,
    `<script>${THEME_BOOT}</script>`,
  ].join('\n');
}

export function themeToggleButton(): string {
  return '<button type="button" class="theme-toggle" data-theme-toggle aria-pressed="false">Day service</button>';
}

export function themeToggleScript(): string {
  return `<script>${THEME_TOGGLE}</script>`;
}

export function stylesheetLink(): string {
  return '<link rel="stylesheet" href="/assets/on-the-rail.css">';
}

function el(initial: Record<string, string>): AttrEl {
  const attrs: Record<string, string> = { ...initial };
  const listeners: Record<string, Array<() => void>> = {};
  return {
    getAttribute(name: string): string | null {
      return Object.prototype.hasOwnProperty.call(attrs, name) ? (attrs[name] ?? null) : null;
    },
    setAttribute(name: string, value: string): void {
      attrs[name] = value;
    },
    addEventListener(type: string, fn: () => void): void {
      const list = listeners[type] ?? [];
      list.push(fn);
      listeners[type] = list;
    },
    click(): void {
      const list = listeners.click ?? [];
      for (const fn of list) fn();
    },
  };
}

export function createThemeHarness(opts?: {
  stored?: string | null;
  throwOnGet?: boolean;
  throwOnSet?: boolean;
}): ThemeHarness {
  const data = new Map<string, string>();
  if (opts?.stored != null) data.set(THEME_STORAGE_KEY, opts.stored);
  const storage: ThemeStorage = {
    getItem(key: string): string | null {
      if (opts?.throwOnGet) throw new Error('storage get failed');
      return data.has(key) ? (data.get(key) ?? null) : null;
    },
    setItem(key: string, value: string): void {
      if (opts?.throwOnSet) throw new Error('storage set failed');
      data.set(key, value);
    },
  };
  const meta = el({ name: 'theme-color', content: NIGHT_THEME_COLOR });
  const button = el({ 'aria-pressed': 'false', type: 'button' });
  const root = el({});
  const errors: unknown[][] = [];
  const logs: unknown[][] = [];
  return {
    meta,
    button,
    storage,
    console: {
      errors,
      logs,
      error(...args: unknown[]) {
        errors.push(args);
      },
      log(...args: unknown[]) {
        logs.push(args);
      },
    },
    document: {
      documentElement: root,
      querySelector(sel: string): AttrEl | null {
        if (sel === THEME_COLOR_META) return meta;
        if (sel === '[data-theme-toggle]') return button;
        return null;
      },
    },
  };
}

export function runThemeSource(source: string, harness: ThemeHarness): void {
  const fn = new Function('document', 'localStorage', 'console', source);
  fn(harness.document, harness.storage, harness.console);
}

function money(n: number): string {
  const neg = n < 0;
  const abs = Math.abs(n);
  const body = Number.isInteger(abs) ? abs.toString() : abs.toFixed(2);
  return `${neg ? '-' : ''}$${body}`;
}

/** Supplied raw text wins. Whitespace-only raw falls through to a numeric range, then a state fallback. */
export function payDisplay(input: PayInput): string {
  const raw = input.compensationRaw;
  if (raw != null && raw.trim() !== '') return raw.trim();
  const minOk = input.compensationMin != null && Number.isFinite(input.compensationMin);
  const maxOk = input.compensationMax != null && Number.isFinite(input.compensationMax);
  const unit = input.compensationUnit?.trim() ? `/${input.compensationUnit.trim()}` : '';
  if (minOk && maxOk && input.compensationMin != null && input.compensationMax != null) {
    const lo = Math.min(input.compensationMin, input.compensationMax);
    const hi = Math.max(input.compensationMin, input.compensationMax);
    if (lo === hi) return `${money(lo)}${unit}`;
    return `${money(lo)}\u2013${money(hi)}${unit}`;
  }
  if (minOk && input.compensationMin != null) return `${money(input.compensationMin)}${unit}`;
  if (maxOk && input.compensationMax != null) return `${money(input.compensationMax)}${unit}`;
  if ((input.state ?? '').trim().toUpperCase() === 'CA') return 'Pay not stated';
  return 'See posting';
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"');
}

export function renderReceipt(pay: PayInput): string {
  return `<div class="receipt"><p class="pay">${escapeHtml(payDisplay(pay))}</p></div>`;
}

export function renderJobCard(input: {
  href: string;
  title: string;
  employer: string | null;
  city: string | null;
}): string {
  const meta = [input.employer, input.city].filter((part): part is string => part != null && part.trim() !== '');
  const metaHtml = meta.length ? `<p class="meta">${escapeHtml(meta.join(' — '))}</p>` : '';
  return `<article class="job"><a class="card" href="${escapeHtml(input.href)}"><span class="title">${escapeHtml(input.title)}</span>${metaHtml}</a></article>`;
}

/** Centered scallop centers. Left and right edge gaps match, including at 728px. */
export function receiptHoleCenters(width: number): number[] {
  if (!(width > 0)) return [];
  const pitch = RECEIPT.pitchPx;
  const count = Math.max(1, Math.ceil(width / pitch));
  const span = (count - 1) * pitch;
  const start = (width - span) / 2;
  const centers: number[] = [];
  for (let i = 0; i < count; i += 1) centers.push(start + i * pitch);
  return centers;
}

export function receiptEdgeGaps(width: number): { left: number; right: number; flatRight: boolean } {
  const centers = receiptHoleCenters(width);
  const first = centers[0] ?? 0;
  const last = centers[centers.length - 1] ?? 0;
  const left = first;
  const right = width - last;
  return { left, right, flatRight: right > RECEIPT.radiusPx };
}

const SKYLINE_PATHS: Record<RoutedMetroSlug, string> = {
  'san-diego':
    'M0 72H240V70H0ZM6 70V56H40V70ZM44 70V60H62V70ZM62 64C86 64 96 42 120 42C144 42 154 64 178 64V68H62ZM182 70V52H214V70ZM218 70V60H234V70Z',
  'los-angeles':
    'M0 72H240V70H0ZM8 70V48H34V70ZM38 70V40H52V28H66V40H78V70ZM82 70V52H110V70ZM114 70V36H128V22H140V36H154V70ZM168 70C174 52 176 42 184 30C178 34 170 36 166 32C174 28 180 18 178 12C184 20 190 24 196 22C188 28 186 38 190 50C184 46 176 54 174 70Z',
  'sf-bay-area':
    'M0 72H240V70H0ZM8 70V50H28V70ZM32 70V44H48V70ZM56 70V46L72 18L88 46V70ZM96 70V40H118V70ZM126 70V58H140V70ZM148 58H156V28H160V18H164V28H168V58H176V70H148ZM184 70V48H208V70ZM212 70V56H232V70Z',
  sacramento:
    'M0 72H240V70H0ZM10 70V54H46V70ZM54 70V58H78V70ZM86 70V50H104V70ZM104 50H136V70H104ZM112 50V40H128V50ZM114 40C120 28 122 28 128 40ZM140 70V56H168V70ZM172 70V60H200V70ZM204 70V52H230V70Z',
  'las-vegas':
    'M0 72H240V70H0ZM8 70V46H70V70ZM74 70V58H96V70ZM108 70V24H116V10H124V24H132V70ZM136 70V50H168V70ZM172 70V42H228V70Z',
  'new-york-city':
    'M0 72H240V70H0ZM4 70V44H18V70ZM22 70V36H28V22H32V14H36V22H40V36H48V70ZM52 70V28H60V12L64 4L68 12V28H78V70ZM82 70V38H98V70ZM102 70V24H110V16H116V24H132V70ZM136 70V46H154V70ZM158 70V32H166V20H174V32H192V70ZM196 70V48H214V70ZM218 70V56H236V70Z',
  miami:
    'M0 72H240V70H0ZM6 70V54H42V70ZM46 70V46H78V70ZM82 70V50H120V70ZM124 70V42H150V70ZM154 70V52H188V70ZM198 70C204 52 206 40 214 28C208 32 200 34 196 30C204 26 210 16 208 10C214 18 220 22 226 20C218 26 216 36 220 48C214 44 206 52 204 70Z',
  seattle:
    'M0 72H240V70H0ZM8 70V50H36V70ZM42 70V46H70V70ZM78 70V54H96V70ZM108 40C108 30 132 30 132 40C132 46 108 46 108 40ZM116 40H124V16H120V6H116ZM100 46H140V40H100ZM104 70V46H136V70ZM144 70V52H168V70ZM174 70V44H204V70ZM208 70V56H232V70Z',
  nashville:
    'M0 72H240V70H0ZM8 70V52H36V70ZM40 70V58H64V70ZM72 70V34L92 8L100 22L108 8L128 34V70ZM132 70V48H160V70ZM164 70V56H196V70ZM200 70V44H232V70Z',
};

export function skylineSvg(slug: string): string {
  if (!isRoutedMetro(slug)) return '';
  const d = SKYLINE_PATHS[slug];
  return `<svg class="skyline" data-metro="${slug}" viewBox="0 0 240 72" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg>`;
}

export function isRoutedMetro(slug: string): slug is RoutedMetroSlug {
  return (ROUTED_METRO_SLUGS as readonly string[]).includes(slug);
}

function staggerRules(): string {
  const lines: string[] = [];
  for (let i = 1; i <= 12; i += 1) {
    lines.push(`  article.job:nth-of-type(${i}) { animation-delay: ${(i - 1) * 35}ms; }`);
  }
  return lines.join('\n');
}

export function visualCss(): string {
  const n = TOKENS.night;
  const d = TOKENS.day;
  return `/* On the rail visual layer. Source of truth: site/src/render.ts */
:root {
  --bg: ${n.bg};
  --card: ${n.card};
  --ink: ${n.ink};
  --ink-soft: ${n.muted};
  --accent: ${n.accent};
  --accent-ink: ${n.accentInk};
  --line: ${n.line};
  color-scheme: dark;
}
:root[data-theme="night"] {
  --bg: ${n.bg};
  --card: ${n.card};
  --ink: ${n.ink};
  --ink-soft: ${n.muted};
  --accent: ${n.accent};
  --accent-ink: ${n.accentInk};
  --line: ${n.line};
  color-scheme: dark;
}
:root[data-theme="day"] {
  --bg: ${d.bg};
  --card: ${d.card};
  --ink: ${d.ink};
  --ink-soft: ${d.muted};
  --accent: ${d.accent};
  --accent-ink: ${d.accentInk};
  --line: ${d.line};
  color-scheme: light;
}
body { background: var(--bg); color: var(--ink); }
header.site .inner { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; }
.theme-toggle {
  min-height: 44px;
  min-width: 44px;
  padding: 0.4rem 0.8rem;
  background: var(--card);
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: 8px;
  font: inherit;
  font-weight: 700;
}
a { color: var(--accent); }
ul.job-list li,
article.job,
.role-links a,
.receipt { background: var(--card); color: var(--ink); }
.job-list { margin: 0; padding: 0; }
article.job {
  position: relative;
  border: 1px solid var(--line);
  border-radius: 8px;
  margin: 0 0 0.75rem;
}
article.job a.card { display: block; padding: 0.85rem 1rem; text-decoration: none; color: inherit; min-height: 44px; }
.skyline { display: block; width: 100%; max-width: ${RECEIPT.maxWidthPx}px; height: auto; color: var(--ink); }
.metro-skyline { max-width: ${RECEIPT.maxWidthPx}px; }
.receipt {
  max-width: ${RECEIPT.maxWidthPx}px;
  width: 100%;
  box-sizing: border-box;
  margin: 1rem 0;
  padding: 1.15rem 1rem 0.85rem;
  border: 1px solid var(--line);
  -webkit-mask-image: radial-gradient(circle at 50% 0, transparent ${RECEIPT.radiusPx}px, #000 ${RECEIPT.radiusPx + 0.5}px);
  mask-image: radial-gradient(circle at 50% 0, transparent ${RECEIPT.radiusPx}px, #000 ${RECEIPT.radiusPx + 0.5}px);
  -webkit-mask-size: ${RECEIPT.pitchPx}px 100%;
  mask-size: ${RECEIPT.pitchPx}px 100%;
  -webkit-mask-repeat: repeat-x;
  mask-repeat: repeat-x;
  -webkit-mask-position: center top;
  mask-position: center top;
}
.apply-dock { z-index: 1; }
@media (max-width: 360px) {
  .apply-dock {
    position: sticky;
    bottom: 0;
    z-index: 1;
    margin-top: 0.5rem;
  }
  footer.site,
  .report-links,
  a.report {
    position: relative;
    z-index: 2;
    scroll-margin-bottom: 4.75rem;
  }
}
@media (prefers-reduced-motion: no-preference) {
  article.job { animation-name: onrail-rise; animation-duration: 0.45s; animation-fill-mode: both; animation-timing-function: ease; }
${staggerRules()}
  article.job::before {
    content: "";
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    width: 40%;
    background: linear-gradient(90deg, transparent, rgba(243, 239, 228, 0.28), transparent);
    transform: translateX(-130%);
    pointer-events: none;
  }
  article.job:hover::before { animation: onrail-sweep 0.7s ease; }
}
@keyframes onrail-sweep { to { transform: translateX(320%); } }
@keyframes onrail-rise { from { transform: translateY(6px); } to { transform: none; } }
`;
}
