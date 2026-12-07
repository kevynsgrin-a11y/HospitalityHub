import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createThemeHarness,
  NIGHT_THEME_COLOR,
  runThemeSource,
  THEME_BOOT,
  THEME_TOGGLE,
  visualCss,
} from './render.ts';

const SKIP_DIRS = new Set(['src', 'tests', 'dist']);
const ASSET_RE = /^(?:\/assets\/.+\.(?:css|js|mjs|svg|png|jpe?g|webp|gif|ico|woff2?|ttf|otf|json)|.+\.(?:css|js|mjs|svg|png|jpe?g|webp|gif|ico|woff2?|ttf|otf))$/i;

function repoRoot(): string {
  return join(dirname(fileURLToPath(import.meta.url)), '..', '..');
}

async function copyTree(src: string, dest: string, depth: number): Promise<void> {
  await mkdir(dest, { recursive: true });
  const entries = await readdir(src, { withFileTypes: true });
  for (const entry of entries) {
    if (depth === 0 && SKIP_DIRS.has(entry.name)) continue;
    const from = join(src, entry.name);
    const to = join(dest, entry.name);
    if (entry.isDirectory()) await copyTree(from, to, depth + 1);
    else if (entry.isFile()) {
      await mkdir(dirname(to), { recursive: true });
      await copyFile(from, to);
    }
  }
}

function refsIn(text: string): string[] {
  const found: string[] = [];
  const attr = /(?:src|href)\s*=\s*(['"])([^'"]+)\1/gi;
  const urls = /url\(\s*(['"]?)([^'")]+)\1\s*\)/gi;
  for (const re of [attr, urls]) {
    re.lastIndex = 0;
    let match = re.exec(text);
    while (match) {
      const value = match[2] ?? '';
      if (value && !value.includes('{{') && !value.startsWith('data:') && !value.startsWith('#')) {
        found.push(value);
      }
      match = re.exec(text);
    }
  }
  return found;
}

function isLocalAsset(ref: string): boolean {
  if (/^(https?:|mailto:|tel:|\/\/)/i.test(ref)) return false;
  const path = ref.split(/[?#]/)[0] ?? '';
  return ASSET_RE.test(path);
}

async function walkFiles(dir: string, out: string[]): Promise<void> {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walkFiles(path, out);
    else if (entry.isFile()) out.push(path);
  }
}

async function verifyAssets(dist: string): Promise<void> {
  const files: string[] = [];
  await walkFiles(dist, files);
  const broken: string[] = [];
  for (const file of files) {
    if (!/\.(html|css)$/i.test(file)) continue;
    const text = await readFile(file, 'utf8');
    for (const ref of refsIn(text)) {
      if (!isLocalAsset(ref)) continue;
      const pathOnly = (ref.split(/[?#]/)[0] ?? '').replace(/^\//, '');
      const target = ref.startsWith('/') ? join(dist, pathOnly) : join(dirname(file), pathOnly);
      try {
        await readFile(target);
      } catch {
        broken.push(`${relative(dist, file)} -> ${ref}`);
      }
    }
  }
  if (broken.length) {
    throw new Error(`broken asset references:\n${broken.join('\n')}`);
  }
}

function smokeTheme(): void {
  const harness = createThemeHarness();
  runThemeSource(THEME_BOOT, harness);
  runThemeSource(THEME_TOGGLE, harness);
  if (harness.console.errors.length) throw new Error('theme scripts logged console errors');
  if (harness.document.documentElement.getAttribute('data-theme') !== 'night') {
    throw new Error('night service is not the default');
  }
  if (harness.meta.getAttribute('content') !== NIGHT_THEME_COLOR) {
    throw new Error('theme-color meta did not match night service');
  }
  const failed = createThemeHarness({ throwOnGet: true, throwOnSet: true });
  runThemeSource(THEME_BOOT, failed);
  runThemeSource(THEME_TOGGLE, failed);
  failed.button.click();
  if (failed.console.errors.length) throw new Error('storage failure logged console errors');
  if (failed.document.documentElement.getAttribute('data-theme') !== 'day') {
    throw new Error('storage failure blocked the theme toggle');
  }
}

export async function buildSite(root = repoRoot()): Promise<void> {
  const site = join(root, 'site');
  const dist = join(site, 'dist');
  const cssPath = join(site, 'assets', 'on-the-rail.css');
  await mkdir(dirname(cssPath), { recursive: true });
  await writeFile(cssPath, visualCss(), 'utf8');
  await rm(dist, { recursive: true, force: true });
  await copyTree(site, dist, 0);
  await verifyAssets(dist);
  smokeTheme();
}

const entry = process.argv[1] ?? '';
if (entry.endsWith('build.ts') || entry.endsWith('build.js')) {
  buildSite().catch((err: unknown) => {
    const message = err instanceof Error ? err.message : String(err);
    console.error(message);
    process.exitCode = 1;
  });
}
