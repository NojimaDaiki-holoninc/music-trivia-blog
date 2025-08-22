#!/usr/bin/env tsx
import fs from 'fs/promises';
import path from 'path';
import yaml from 'yaml';
import slugify from 'slugify';

const ROOT = process.cwd();
const NOTES_DIR = path.join(ROOT, 'content', 'notes');

const AllowedKinds = new Set(['permanent', 'literature', 'fleeting', 'structure', 'misc']);

function nowIso(): string { return new Date().toISOString(); }

function parseFrontmatter(raw: string): { fm: any; body: string } | null {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) return null;
  try {
    const fm = yaml.parse(m[1]);
    const body = m[2] ?? '';
    return { fm, body };
  } catch {
    return null;
  }
}

async function walkMarkdown(dir: string): Promise<string[]> {
  const out: string[] = [];
  async function walk(d: string) {
    let ents: any[] = [];
    try { ents = await fs.readdir(d, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      if (e.name.startsWith('.')) continue;
      const full = path.join(d, e.name);
      if (e.isDirectory()) await walk(full);
      else if (/\.md$/i.test(e.name)) out.push(full);
    }
  }
  await walk(dir);
  return out;
}

function extractWikiLinks(body: string): string[] {
  return Array.from(body.matchAll(/\[\[(.+?)\]\]/g)).map(m => m[1].split('|')[0].trim()).filter(Boolean);
}

function validateIdFormat(id: any): boolean {
  return typeof id === 'string' && /^\d{8}\d{4}-[a-z0-9-]+$/.test(id);
}

function formatDatePart(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const da = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${da}`;
}

async function nextSequence(prefixDate: string): Promise<string> {
  const files: string[] = await walkMarkdown(NOTES_DIR);
  let maxSeq = 0;
  for (const f of files) {
    const base = path.basename(f);
    const m = base.match(new RegExp(`^${prefixDate}(\\d{4})`));
    if (m) {
      const n = parseInt(m[1], 10);
      if (!Number.isNaN(n)) maxSeq = Math.max(maxSeq, n);
    }
  }
  return String(maxSeq + 1).padStart(4, '0');
}

function canonicalLabelName(name: string): string {
  const map: Record<string, string> = {
    'def jam': 'Def Jam Recordings',
    'def jam recordings': 'Def Jam Recordings',
    'ruff ryders': 'Ruff Ryders Entertainment',
    'ruff ryders entertainment': 'Ruff Ryders Entertainment',
  };
  const key = String(name || '').toLowerCase();
  return map[key] || String(name || '');
}

function classifySourceQualityFromUrls(urls: string[]): 'high'|'medium'|'low' {
  if (urls.length === 0) return 'low';
  const highHosts = new Set([
    'en.wikipedia.org', 'ja.wikipedia.org', 'www.allmusic.com', 'www.discogs.com',
    'pitchfork.com', 'www.rollingstone.com', 'www.billboard.com', 'www.nytimes.com',
    'genius.com', 'www.genius.com', 'open.spotify.com', 'music.apple.com'
  ]);
  let anyHigh = false;
  let anyValid = false;
  for (const u of urls) {
    try {
      const h = new URL(u).hostname;
      if (!h) continue; anyValid = true; if (highHosts.has(h)) anyHigh = true;
    } catch { /* ignore */ }
  }
  if (anyHigh) return 'high';
  return anyValid ? 'medium' : 'low';
}

function tryInferGeniusSourceFromFilename(filePath: string): { url: string; title: string; credibility: string } | null {
  const base = path.basename(filePath).replace(/\.md$/i, '');
  const slugPart = base.replace(/^\d{8}\d{4}-/, '');
  if (!/dmx/.test(slugPart)) return null;
  // Heuristic: strip leading 'japanese-translation-of-' or similar prefixes
  const cleaned = slugPart
    .replace(/^japanese-translation-of-/, '')
    .replace(/^analysis-of-/, '')
    .replace(/^theme-of-/, '')
    .replace(/^female-image-in-the-lyrics-of-/, '')
    .replace(/^dmxs-/, 'dmx-')
    .replace(/\-full-translation$/, '')
    .replace(/\-lyrics$/, '');
  const url = `https://genius.com/${cleaned}-lyrics`;
  const title = `Genius lyrics: ${cleaned.replace(/-/g, ' ')}`;
  return { url, title, credibility: 'lyrics reference' };
}

async function fixOne(file: string): Promise<boolean> {
  const raw = await fs.readFile(file, 'utf8');
  const parsed = parseFrontmatter(raw);
  if (!parsed) return false;
  const { fm, body } = parsed;
  let changed = false;

  // Ensure created/updated
  if (!fm.created) { fm.created = nowIso(); changed = true; }
  if (!fm.updated) { fm.updated = nowIso(); changed = true; }

  // Ensure kind is valid
  if (!fm.kind || !AllowedKinds.has(fm.kind)) { fm.kind = 'permanent'; changed = true; }

  // Ensure links include body wikilinks
  const wikilinks = extractWikiLinks(body);
  fm.links = Array.isArray(fm.links) ? fm.links : [];
  for (const id of wikilinks) if (!fm.links.includes(id)) { fm.links.push(id); changed = true; }

  // Canonicalize labels
  if (Array.isArray(fm.labels)) {
    const normalized = Array.from(new Set(fm.labels.map((x: any) => canonicalLabelName(String(x)))));
    if (JSON.stringify(normalized) !== JSON.stringify(fm.labels)) { fm.labels = normalized; changed = true; }
  }

  // Sources / source_quality
  const sources: any[] = Array.isArray(fm.sources) ? fm.sources : [];
  let urls = sources.map((s) => (typeof s?.url === 'string' ? s.url : '')).filter(Boolean);
  if (fm.kind === 'literature' && urls.length === 0) {
    const guess = tryInferGeniusSourceFromFilename(file);
    if (guess) {
      sources.push({ url: guess.url, title: guess.title, credibility: guess.credibility });
      urls = [guess.url];
      fm.sources = sources;
      changed = true;
    }
  }
  const inferred = classifySourceQualityFromUrls(urls);
  if (fm.source_quality !== inferred) { fm.source_quality = inferred; changed = true; }

  // Ensure id format and filename alignment
  let desiredId = String(fm.id || '').trim();
  if (!validateIdFormat(desiredId)) {
    const date = formatDatePart(new Date());
    const seq = await nextSequence(date);
    const slug = slugify(String(fm.title_en || fm.title || 'note'), { lower: true, strict: true });
    desiredId = `${date}${seq}-${slug}`;
    fm.id = desiredId;
    changed = true;
  }
  const desiredFilename = `${fm.id}.md`;
  const currentFilename = path.basename(file);

  if (changed || desiredFilename !== currentFilename) {
    const newRaw = `---\n${yaml.stringify(fm).trim()}\n---\n\n${body}`;
    const destDir = path.dirname(file);
    const newPath = path.join(destDir, desiredFilename);
    await fs.writeFile(newPath, newRaw, 'utf8');
    if (newPath !== file) {
      await fs.rm(file, { force: true });
    }
    return true;
  }
  return false;
}

async function main() {
  const files = await walkMarkdown(NOTES_DIR);
  let modified = 0;
  for (const f of files) {
    const ok = await fixOne(f);
    if (ok) modified++;
  }
  console.log(`Fixed ${modified} file(s).`);
}

main().catch((e) => { console.error(e); process.exit(1); });
