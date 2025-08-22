#!/usr/bin/env tsx
import fs from 'fs/promises';
import path from 'path';
import yaml from 'yaml';

type Problem = { file: string; message: string };

const AllowedCategories = new Set(['artist', 'genre', 'technology', 'history', 'theory']);
const AllowedKinds = new Set(['permanent', 'literature', 'fleeting', 'structure', 'misc']);

async function readAllMarkdownFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  async function walk(d: string) {
    let entries: any[] = [];
    try { entries = await fs.readdir(d, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (e.name.startsWith('.')) continue;
      const full = path.join(d, e.name);
      if (e.isDirectory()) await walk(full);
      else if (/\.md$/i.test(e.name)) out.push(full);
    }
  }
  await walk(dir);
  return out;
}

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

function countQuotes(body: string): number {
  return body.split(/\r?\n/).filter((l) => l.trim().startsWith('>')).length;
}

function findOverlongQuotes(body: string): { line: number; length: number }[] {
  const issues: { line: number; length: number }[] = [];
  const lines = body.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (t.startsWith('>')) {
      const content = t.replace(/^>\s?/, '');
      if (content.length > 200) issues.push({ line: i + 1, length: content.length });
    }
  }
  return issues;
}

function extractWikiLinks(body: string): string[] {
  return Array.from(body.matchAll(/\[\[(.+?)\]\]/g)).map((m) => m[1].split('|')[0].trim()).filter(Boolean);
}

function isISO8601(s: any): boolean {
  if (typeof s !== 'string') return false;
  const t = Date.parse(s);
  return Number.isFinite(t);
}

function validateIdFormat(id: any): boolean {
  if (typeof id !== 'string') return false;
  return /^\d{8}\d{4}-[a-z0-9-]+$/.test(id);
}

function canonicalLabelName(name: string): string {
  const map: Record<string, string> = {
    'def jam': 'Def Jam Recordings',
    'def jam recordings': 'Def Jam Recordings',
    'ruff ryders': 'Ruff Ryders Entertainment',
    'ruff ryders entertainment': 'Ruff Ryders Entertainment',
  };
  const key = name.toLowerCase();
  return map[key] || name;
}

function urlHost(u: string): string | null {
  try { return new URL(u).hostname; } catch { return null; }
}

function classifySourceQualityFromUrls(urls: string[]): 'high' | 'medium' | 'low' {
  if (urls.length === 0) return 'low';
  const highHosts = new Set([
    'en.wikipedia.org', 'ja.wikipedia.org', 'www.allmusic.com', 'www.discogs.com',
    'pitchfork.com', 'www.rollingstone.com', 'www.billboard.com', 'www.nytimes.com',
    'genius.com', 'www.genius.com', 'open.spotify.com', 'music.apple.com'
  ]);
  let anyHigh = false;
  let anyValid = false;
  for (const u of urls) {
    const h = urlHost(u);
    if (!h) continue;
    anyValid = true;
    if (highHosts.has(h)) anyHigh = true;
  }
  if (anyHigh) return 'high';
  return anyValid ? 'medium' : 'low';
}

async function lintFile(file: string): Promise<Problem[]> {
  const problems: Problem[] = [];
  const raw = await fs.readFile(file, 'utf8');
  const parsed = parseFrontmatter(raw);
  if (!parsed) return [{ file, message: 'invalid or missing frontmatter' }];
  const { fm, body } = parsed;

  if (!fm.kind || !AllowedKinds.has(fm.kind)) {
    problems.push({ file, message: `missing or invalid kind (got: ${fm.kind})` });
  }
  if (!fm.category || !AllowedCategories.has(fm.category)) {
    problems.push({ file, message: `missing or invalid category (got: ${fm.category})` });
  }

  // id format and timestamps
  if (!validateIdFormat(fm.id)) {
    problems.push({ file, message: `invalid id format (expected YYYYMMDDNNNN-slug): ${fm.id}` });
  }
  if (!isISO8601(fm.created)) problems.push({ file, message: 'created is not ISO8601' });
  if (!isISO8601(fm.updated)) problems.push({ file, message: 'updated is not ISO8601' });

  // zettelkansen lyric/quote policy
  const overlong = findOverlongQuotes(body);
  for (const q of overlong) {
    problems.push({ file, message: `quote on line ${q.line} too long (${q.length} > 200)` });
  }

  // Translation formatting: if body contains Full Translation, ensure no blockquotes
  if (fm.kind === 'literature' && /##\s*Full Translation/.test(body)) {
    const hasBlockquotes = countQuotes(body) > 0;
    if (hasBlockquotes) {
      problems.push({ file, message: 'translation body should not use blockquotes (>) lines' });
    }
  }

  // Sources presence and quality
  const sources: any[] = Array.isArray(fm.sources) ? fm.sources : [];
  const urls = sources.map((s) => (typeof s?.url === 'string' ? s.url : '')).filter(Boolean);
  if (fm.kind === 'literature' && urls.length === 0) {
    problems.push({ file, message: 'literature note must include at least one source url' });
  }
  if (sources.some((s) => !s.title || !s.credibility)) {
    problems.push({ file, message: 'each source must include title and credibility' });
  }
  const inferredQuality = classifySourceQualityFromUrls(urls);
  if (fm.source_quality && fm.source_quality !== inferredQuality) {
    problems.push({ file, message: `source_quality mismatch (fm: ${fm.source_quality}, inferred: ${inferredQuality})` });
  }

  // Links existence: frontmatter.links should include all wikilinks from body
  const bodyLinks = new Set(extractWikiLinks(body));
  const fmLinks: string[] = Array.isArray(fm.links) ? fm.links : [];
  for (const id of bodyLinks) {
    if (!fmLinks.includes(id)) {
      problems.push({ file, message: `links missing wikilink id: ${id}` });
    }
  }

  // Labels canonicalization
  if (Array.isArray(fm.labels)) {
    for (const lb of fm.labels) {
      if (typeof lb !== 'string') continue;
      const canon = canonicalLabelName(lb);
      if (canon !== lb) {
        problems.push({ file, message: `label should be canonical: "${lb}" -> "${canon}"` });
      }
    }
  }

  return problems;
}

async function main() {
  const root = process.cwd();
  const notesDir = path.join(root, 'content', 'notes');
  const files = await readAllMarkdownFiles(notesDir);
  const allProblems: Problem[] = [];
  for (const f of files) {
    const probs = await lintFile(f);
    allProblems.push(...probs);
  }
  if (allProblems.length > 0) {
    console.error('Lint failures:');
    for (const p of allProblems) console.error(`- ${p.file}: ${p.message}`);
    process.exit(1);
  } else {
    console.log('All notes passed lint');
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
