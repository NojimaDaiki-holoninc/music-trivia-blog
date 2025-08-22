#!/usr/bin/env tsx
import 'dotenv/config';
import fs from 'fs/promises';
import path from 'path';
import { GoogleGenerativeAI } from '@google/generative-ai';
import slugify from 'slugify';
import yaml from 'yaml';
import { z } from 'zod';

/**
 * CLI to convert input files (txt/md) into Zettelkasten notes using Gemini.
 *
 * Usage:
 *   npm run ingest                # process all files under scripts/ingest/input
 *   npm run ingest:one -- --file scripts/ingest/input/sample.txt
 */

const ROOT = process.cwd();
const PROJECT_DIR = path.join(ROOT);
const INGEST_DIR = path.join(PROJECT_DIR, 'scripts', 'ingest');
const INPUT_DIR = path.join(INGEST_DIR, 'input');
const OUTPUT_DIR = path.join(INGEST_DIR, 'output');
const NOTES_DIR = path.join(PROJECT_DIR, 'content', 'notes');
const PROMPT_PATH = path.join(INGEST_DIR, 'templates', 'prompt.md');
const JSON_PROMPT_PATH = path.join(INGEST_DIR, 'templates', 'json_prompt.md');
const PLAN_PROMPT_PATH = path.join(INGEST_DIR, 'templates', 'plan_prompt.md');

const FrontmatterSchema = z.object({
  id: z.string(),
  title: z.string(),
  title_en: z.string(),
  category: z.enum(['artist', 'genre', 'technology', 'history', 'theory']),
  kind: z.enum(['permanent', 'literature', 'fleeting', 'structure', 'misc']).optional(),
  tags: z.array(z.string()).default([]),
  links: z.array(z.string()).default([]),
  artists: z.array(z.string()).optional(),
  year: z.union([
    z.number(),
    z.object({ start: z.number(), end: z.number() }),
  ]).optional(),
  genre: z.array(z.string()).optional(),
  location: z.string().optional(),
  movements: z.array(z.string()).optional(),
  instruments: z.array(z.string()).optional(),
  labels: z.array(z.string()).optional(),
  confidence: z.number().min(0).max(1).default(0.7),
  source_quality: z.enum(['high', 'medium', 'low']).default('medium'),
  sources: z.array(z.object({
    url: z.string(),
    title: z.string(),
    author: z.string().optional(),
    date: z.string().optional(),
    credibility: z.string(),
  })).default([]),
  created: z.string().optional(),
  updated: z.string().optional(),
});

async function ensureDirs() {
  await fs.mkdir(INPUT_DIR, { recursive: true });
  await fs.mkdir(OUTPUT_DIR, { recursive: true });
  await fs.mkdir(NOTES_DIR, { recursive: true });
}

async function nextSequenceIdSlug(baseTitle: string) {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const date = `${y}${m}${d}`;
  // find existing files for today to compute next 4-digit sequence
  let maxSeq = 0;
  try {
    const files = await fs.readdir(NOTES_DIR);
    for (const f of files) {
      const m = f.match(new RegExp(`^${date}(\\d{4})`));
      if (m) {
        const n = parseInt(m[1], 10);
        if (!Number.isNaN(n)) maxSeq = Math.max(maxSeq, n);
      }
    }
  } catch {
    // ignore if notes dir doesn't exist yet
  }
  const next = String(maxSeq + 1).padStart(4, '0');
  const slug = slugify(baseTitle, { lower: true, strict: true });
  return `${date}${next}-${slug}`;
}

async function readPromptTemplate() {
  const [p1, p2, p3] = await Promise.all([
    fs.readFile(PROMPT_PATH, 'utf8').catch(() => ''),
    fs.readFile(JSON_PROMPT_PATH, 'utf8').catch(() => ''),
    fs.readFile(PLAN_PROMPT_PATH, 'utf8').catch(() => ''),
  ]);
  return { mdTemplate: p1, jsonTemplate: p2, planTemplate: p3 };
}

function extractSongCandidates(doc: string): string[] {
  const lines = doc.split(/\r?\n/);
  const candidates = new Set<string>();
  for (const line of lines) {
    const l = line.trim();
    // Pattern: DMX - Song Title
    const m1 = l.match(/\bDMX\s*[-–—]\s*([^\n\r\(\[]+)/i);
    if (m1) {
      const title = m1[1].trim();
      if (title.length >= 3 && title.length <= 120) candidates.add(title);
    }
    // Quoted titles near DMX mention
    const m2 = l.match(/DMX[^\n]*?["“”'’]([^"“”'’]{3,120})["“”'’]/i);
    if (m2) candidates.add(m2[1].trim());
    // Bullet list style: Title (Year)
    const m3 = l.match(/^[-*]\s*([^\(\)]+)\s*\(\d{4}[^\)]*\)/);
    if (m3) {
      const title = m3[1].trim();
      if (title.length >= 3 && title.length <= 120) candidates.add(title);
    }
  }
  return Array.from(candidates).slice(0, 20);
}

function buildSystemPrompt(template: string, doc: string) {
  const songs = extractSongCandidates(doc);
  const hints = songs.length
    ? `\n\nDETECTED SONG CANDIDATES (ensure coverage where relevant):\n- ${songs.join('\n- ')}`
    : '';
  return `${template}\n\n---\n\nSOURCE DOCUMENT:\n\n${doc}${hints}`;
}

function getModel() {
  const apiKey = process.env.GOOGLE_GENAI_API_KEY || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Missing GOOGLE_GENAI_API_KEY or GEMINI_API_KEY in .env');
  }
  const genAI = new GoogleGenerativeAI(apiKey);
  // You can switch to a specific Gemini model if needed
  return genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
}

let callModelOverride: null | ((prompt: string, opts?: { temperature?: number; maxOutputTokens?: number }) => Promise<string>) = null;
export function setCallModelOverride(fn: typeof callModelOverride) { callModelOverride = fn; }

async function callModel(
  prompt: string,
  opts: { temperature?: number; maxOutputTokens?: number } = {}
): Promise<string> {
  if (callModelOverride) return callModelOverride(prompt, opts) as Promise<string>;
  const model = getModel();
  const res = await model.generateContent({
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: opts.temperature ?? 0.2,
      maxOutputTokens: opts.maxOutputTokens ?? 4096,
    },
  });
  const text = res.response.text();
  return text.trim();
}

type Plan = {
  songs?: { title: string; year?: number }[];
  themes?: string[];
  periods?: { start?: number; end?: number; label?: string }[];
  entities?: string[];
  must_cover?: string[];
  notes?: string;
};

const AllowedCategories = new Set(['artist','genre','technology','history','theory']);

type SourceEntry = { url?: string | null; title?: string; author?: string; date?: string; credibility?: string };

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
    try {
      const h = new URL(u).hostname;
      if (!h) continue;
      anyValid = true;
      if (highHosts.has(h)) anyHigh = true;
    } catch { /* ignore */ }
  }
  if (anyHigh) return 'high';
  return anyValid ? 'medium' : 'low';
}

function normalizeCategoryKind(inputCategory: unknown, inputKind: unknown): { category: string; kind?: string } {
  const rawCat = typeof inputCategory === 'string' ? inputCategory.toLowerCase() : '';
  const rawKind = typeof inputKind === 'string' ? inputKind.toLowerCase() : '';
  let category = AllowedCategories.has(rawCat) ? rawCat : 'history';
  let kind = rawKind || (rawCat === 'literature' ? 'literature' : undefined);
  return { category, kind };
}

function normalizeSources(sources: unknown): { normalized: SourceEntry[]; source_quality: 'high'|'medium'|'low' } {
  const arr = Array.isArray(sources) ? (sources as SourceEntry[]) : [];
  const filtered = arr.filter(s => typeof s?.url === 'string' && (s.url as string).trim().length > 0)
    .map(s => ({ ...s, url: (s.url as string).trim() }));
  const quality = classifySourceQualityFromUrls(filtered.map((s) => s.url as string));
  return { normalized: filtered, source_quality: quality };
}

function clampConfidence(value: unknown, fallback = 0.7): number {
  const num = typeof value === 'number' ? value : fallback;
  return Math.max(0, Math.min(1, num));
}

function countBlockquoteLines(body: string): number {
  return body.split(/\r?\n/).filter((l) => l.trim().startsWith('>')).length;
}

function intersectNonEmpty(a: string[] = [], b: string[] = []): string[] {
  const sb = new Set(b.map((x) => x.toLowerCase()));
  return a.filter((x) => sb.has(x.toLowerCase()));
}

async function buildPlan(planTemplate: string, source: string): Promise<Plan | null> {
  if (!planTemplate) return null;
  const prompt = buildSystemPrompt(planTemplate, source);
  const out = await callModel(prompt, { temperature: 0.1 });
  try {
    return JSON.parse(unwrapCodeFence(out));
  } catch {
    return null;
  }
}

function unwrapCodeFence(text: string): string {
  const fence = text.match(/^```[a-zA-Z]*\n([\s\S]*?)\n```\s*$/);
  if (fence) return fence[1].trim();
  return text.trim();
}

function isTranslationMode(source: string): boolean {
  const s = source.toLowerCase();
  // Heuristics: explicit requests or presence of lyric-like sections
  return /翻訳して|translate|lyrics|日本語訳|歌詞を/i.test(s) || /\b(chorus|verse|intro|outro|bridge|skit)\b/i.test(s);
}

function findFrontmatterAnywhere(markdown: string): { frontmatter: any; body: string } | null {
  const content = unwrapCodeFence(markdown);
  const lines = content.split(/\r?\n/);
  let start = -1;
  let end = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim() === '---') { start = i; break; }
  }
  if (start >= 0) {
    for (let j = start + 1; j < lines.length; j++) {
      if (lines[j].trim() === '---') { end = j; break; }
    }
  }
  if (start >= 0 && end > start) {
    const fmYaml = lines.slice(start + 1, end).join('\n');
    const body = lines.slice(end + 1).join('\n').trimStart();
    try {
      const fm = yaml.parse(fmYaml);
      return { frontmatter: fm, body };
    } catch {
      return null;
    }
  }
  return null;
}

function extractFrontmatterAndBodyOrNull(markdown: string) {
  return findFrontmatterAnywhere(markdown);
}

function enforceExcerptsPolicy(body: string): string {
  // Limit only blockquoted excerpts (lyrics) with a global budget; keep non-quote lines intact
  const lines = body.split(/\r?\n/);
  const QUOTE_PER_LINE_MAX = 200; // zettelkansen: max 200 chars per quoted line
  const QUOTE_TOTAL_BUDGET = 2000; // total quote chars allowed across the doc
  let used = 0;
  const out: string[] = [];
  for (const l of lines) {
    const stripped = l.trim();
    if (stripped.startsWith('>')) {
      const content = stripped.replace(/^>\s?/, '');
      const remain = Math.max(0, QUOTE_TOTAL_BUDGET - used);
      if (remain <= 0) continue; // skip quotes beyond budget
      const sliceLen = Math.min(QUOTE_PER_LINE_MAX, remain);
      const truncated = content.length > sliceLen ? content.slice(0, sliceLen) + ' …' : content;
      used += truncated.length;
      out.push(`> ${truncated}`);
    } else {
      out.push(l);
    }
  }
  return out.join('\n');
}
function normalizeLabelNames(labels: unknown): string[] | undefined {
  if (!Array.isArray(labels)) return undefined;
  const map: Record<string, string> = {
    'def jam': 'Def Jam Recordings',
    'def jam recordings': 'Def Jam Recordings',
    'ruff ryders': 'Ruff Ryders Entertainment',
    'ruff ryders entertainment': 'Ruff Ryders Entertainment',
  };
  const normalized = (labels as string[])
    .map((x) => (typeof x === 'string' ? x.trim() : ''))
    .filter(Boolean)
    .map((x) => {
      const key = x.toLowerCase();
      return map[key] || x;
    });
  // Remove duplicates preserving order
  return Array.from(new Set(normalized));
}

function enforceTranslationFormatting(body: string): string {
  // Ensure a top-level Full Translation heading and avoid blockquotes in translation body
  let out = body;
  if (!/^##\s+Full Translation/m.test(out)) {
    out = `## Full Translation\n\n${out.trimStart()}`;
  }
  // Remove blockquote markers globally in translation mode to avoid quote-length lint issues
  out = out.replace(/^(>\s?)/gm, '');
  return out;
}


async function regenerateStrict(template: string, source: string): Promise<string> {
  const strict = `${template}\n\n---\n\nConvert the SOURCE DOCUMENT strictly to a Markdown document that begins at the very first character with '---' (YAML frontmatter), followed by '---' on its own line, then a blank line, then the body.\n\nRules:\n- Do NOT wrap the output in code fences.\n- Do NOT add any commentary before or after.\n- Ensure frontmatter keys follow the provided schema.\n\nSOURCE DOCUMENT (repeat):\n\n${source}`;
  return callModel(strict);
}

async function normalizeFrontmatter(frontmatter: any, body: string) {
  // Ensure id exists; if missing, generate from English title
  if (!frontmatter.id) {
    const titleBase = typeof frontmatter.title_en === 'string' && frontmatter.title_en.length > 0
      ? frontmatter.title_en
      : (frontmatter.title || 'note');
    frontmatter.id = await nextSequenceIdSlug(titleBase);
  }
  if (!frontmatter.created) frontmatter.created = new Date().toISOString();
  if (!frontmatter.updated) frontmatter.updated = new Date().toISOString();
  // Derive links from wikilinks in body if not provided
  if (!Array.isArray(frontmatter.links)) frontmatter.links = [];
  const wikilinks = Array.from(body.matchAll(/\[\[(.+?)\]\]/g)).map(m => m[1].split('|')[0].trim());
  for (const id of wikilinks) if (id && !frontmatter.links.includes(id)) frontmatter.links.push(id);
  // Normalize labels per zettelkansen canonical names
  if (frontmatter.labels) {
    frontmatter.labels = normalizeLabelNames(frontmatter.labels);
  }
  return frontmatter;
}

async function writeNote(frontmatter: any, body: string) {
  const parsed = FrontmatterSchema.parse(frontmatter);
  const filename = `${parsed.id}.md`;
  const destDir = parsed.kind ? path.join(NOTES_DIR, parsed.kind) : NOTES_DIR;
  await fs.mkdir(destDir, { recursive: true });
  const filepath = path.join(destDir, filename);
  const fmYaml = yaml.stringify(parsed).trim();
  const content = `---\n${fmYaml}\n---\n\n${body.trim()}\n`;
  await fs.writeFile(filepath, content, 'utf8');
  return filepath;
}

async function readAllInputFiles(): Promise<string[]> {
  const walk = async (dir: string, acc: string[] = []) => {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const e of entries) {
      if (e.name.startsWith('.')) continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) await walk(full, acc);
      else if (/\.(md|txt|markdown|mdx)$/i.test(e.name)) acc.push(full);
    }
    return acc;
  };
  try {
    const files = await walk(INPUT_DIR, []);
    return files;
  } catch {
    return [];
  }
}

export async function processFile(filePath: string, options: { forceKind?: string } = {}) {
  const raw = await fs.readFile(filePath, 'utf8');
  const { mdTemplate, jsonTemplate, planTemplate } = await readPromptTemplate();
  const translationMode = isTranslationMode(raw);
  // Phase 1: PLAN (extract topics to ensure coverage)
  const plan = await buildPlan(planTemplate, raw);
  const mustCoverTitles = plan?.must_cover || plan?.songs?.map(s => s.title) || [];
  // Prefer JSON flow to allow multi-note, fallback to MD flow
  let output: string;
  if (jsonTemplate) {
    const promptJson = buildSystemPrompt(jsonTemplate, raw);
    output = await callModel(promptJson, { temperature: 0.1, maxOutputTokens: 8192 });
    try {
      const parsed = JSON.parse(unwrapCodeFence(output));
      if (!parsed || !Array.isArray(parsed.notes) || parsed.notes.length === 0) throw new Error('Empty notes');
      const producedTitles: string[] = [];
      for (const note of parsed.notes) {
        const titleBase = typeof note.title_en === 'string' && note.title_en.length > 0 ? note.title_en : (note.title || 'note');
        const id = await nextSequenceIdSlug(titleBase);
        const nk = normalizeCategoryKind(note.category, (options.forceKind as any) || note.kind);
        // Force literature kind in translation mode
        const category = nk.category;
        // Default to 'permanent' when kind is not specified and not in translation mode
        const kind = translationMode ? 'literature' : (nk.kind ?? 'permanent');
        const srcNorm = normalizeSources(note.sources);
        const fm = {
          id,
          title: note.title || titleBase,
          title_en: note.title_en || titleBase,
          category,
          kind,
          tags: note.tags || [],
          links: note.links || [],
          artists: note.artists,
          year: note.year,
          genre: note.genre,
          location: note.location,
          movements: note.movements,
          instruments: note.instruments,
          labels: normalizeLabelNames(note.labels),
          confidence: clampConfidence(note.confidence),
          source_quality: srcNorm.source_quality,
          sources: srcNorm.normalized,
          created: new Date().toISOString(),
          updated: new Date().toISOString(),
        };
        let body = note.body || '';
        // In translation mode, do not apply excerpt augmentation; otherwise, enforce policy and augment if too short
        if (!translationMode) {
          body = enforceExcerptsPolicy(body);
        } else {
          body = enforceTranslationFormatting(body);
        }
        // Ensure minimum excerpts for literature notes (skip in translation mode)
        if (!translationMode && (fm.kind === 'literature' || fm.category === 'artist' || fm.category === 'history') && countBlockquoteLines(body) < 8 && mdTemplate) {
          const titleForFocus = fm.title_en || fm.title;
          const expansion = `\n\n[Expansion requirements]\n- Focus on: ${titleForFocus}.\n- Provide 8-16 short excerpt lines distributed across chorus/verse/bridge (do not include full lyrics).\n- For each excerpt, include translation and 1-2 sentences of commentary.\n- Maintain headings and bullet structure.\n`;
          const targetedPrompt = buildSystemPrompt(mdTemplate, raw + expansion);
          const targetedOut = await callModel(targetedPrompt, { temperature: 0.3, maxOutputTokens: 8192 });
          const parsedTarget = extractFrontmatterAndBodyOrNull(targetedOut);
          if (parsedTarget) {
            const extra = enforceExcerptsPolicy(parsedTarget.body);
            body = `${body}\n\n## Excerpts (additional)\n${extra}`;
          } else {
            await fs.writeFile(path.join(OUTPUT_DIR, path.basename(filePath) + `.augment.${slugify(titleForFocus)}.invalid.md`), targetedOut, 'utf8');
          }
        }
        const normalized = await normalizeFrontmatter(fm, body);
        await writeNote(normalized, body);
        producedTitles.push((note.title || '').toLowerCase());
      }
      // Phase 3: VERIFY coverage by must_cover titles; if missing, attempt targeted generation per title
      const missing = (mustCoverTitles || []).filter(t => !producedTitles.includes((t || '').toLowerCase()));
      if (!translationMode && missing.length > 0 && mdTemplate) {
        for (const title of missing) {
          const targetedSource = `${raw}\n\n[Targeted topic to ensure coverage]: ${title}`;
          const targetedPrompt = buildSystemPrompt(mdTemplate, targetedSource);
          const expansionDirective = `\n\n[Expansion requirements]\n- Focus on the topic above.\n- Provide 8-16 short excerpt lines distributed across chorus/verse/bridge (do not include full lyrics).\n- For each excerpt, include translation and 1-2 sentences of commentary.\n- Maintain headings and bullet structure.\n`;
          const targetedOut = await callModel(targetedPrompt + expansionDirective, { temperature: 0.3, maxOutputTokens: 8192 });
          const parsedTarget = extractFrontmatterAndBodyOrNull(targetedOut);
          if (parsedTarget) {
            let { frontmatter, body } = parsedTarget;
            if (!translationMode) body = enforceExcerptsPolicy(body);
            else body = enforceTranslationFormatting(body);
            const normalized = await normalizeFrontmatter(frontmatter, body);
            await writeNote(normalized, body);
          } else {
            await fs.writeFile(path.join(OUTPUT_DIR, path.basename(filePath) + `.retry.${slugify(title)}.invalid.md`), targetedOut, 'utf8');
          }
        }
      }
      console.log(`✔ Wrote ${parsed.notes.length} note(s) from ${path.basename(filePath)}`);
      return;
    } catch (err) {
      await fs.writeFile(path.join(OUTPUT_DIR, path.basename(filePath) + '.json.invalid.txt'), output, 'utf8');
      // Fallback to MD flow
    }
  }
  const prompt = buildSystemPrompt(mdTemplate || '', raw);
  output = await callModel(prompt, { maxOutputTokens: translationMode ? 8192 : 4096 });
  // Try to parse as-is
  let parsed = extractFrontmatterAndBodyOrNull(output);
  if (!parsed) {
    // Save invalid output for debugging
    await fs.writeFile(path.join(OUTPUT_DIR, path.basename(filePath) + '.invalid.md'), output, 'utf8');
    // Regenerate with strict instruction (one retry)
    output = await regenerateStrict(mdTemplate || '', raw);
    parsed = extractFrontmatterAndBodyOrNull(output);
  }
  if (!parsed) {
    // Last resort: synthesize minimal frontmatter and keep entire output as body
    const titleLine = raw.split(/\r?\n/).find(l => l.trim().length > 0) || 'Untitled Note';
    const id = await nextSequenceIdSlug(titleLine);
    const fm = {
      id,
      title: titleLine,
      title_en: titleLine,
      category: 'history',
      kind: translationMode ? 'literature' : 'permanent',
      tags: [],
      links: [],
      confidence: 0.5,
      source_quality: 'medium',
      created: new Date().toISOString(),
      updated: new Date().toISOString(),
    };
    const dest = await writeNote(fm, output);
    console.warn(`! Could not parse model output. Wrote synthesized note: ${dest}`);
    return;
  }
  let { frontmatter, body } = parsed as { frontmatter: any; body: string };
  if (options.forceKind && !frontmatter.kind) {
    frontmatter.kind = options.forceKind;
  } else if (!translationMode && !frontmatter.kind) {
    // Ensure default kind is 'permanent' when not explicitly provided
    frontmatter.kind = 'permanent';
  }
  if (!translationMode) {
    body = enforceExcerptsPolicy(body);
  } else {
    body = enforceTranslationFormatting(body);
  }
  const normalized = await normalizeFrontmatter(frontmatter, body);
  const dest = await writeNote(normalized, body);
  await fs.writeFile(path.join(OUTPUT_DIR, path.basename(filePath) + '.out.md'), output, 'utf8');
  console.log(`✔ Wrote ${dest}`);
}

async function processAll() {
  await ensureDirs();
  const args = process.argv.slice(2);
  const fileFlagIndex = args.indexOf('--file');
  const singleFile = fileFlagIndex >= 0 ? args[fileFlagIndex + 1] : undefined;
  const kindFlagIndex = args.indexOf('--kind');
  const forceKind = kindFlagIndex >= 0 ? args[kindFlagIndex + 1] : undefined;
  if (singleFile) {
    const abs = path.isAbsolute(singleFile) ? singleFile : path.join(ROOT, singleFile);
    await processFile(abs, { forceKind });
    return;
  }
  const files = await readAllInputFiles();
  if (files.length === 0) {
    console.log(`No input files found under ${INPUT_DIR}. Put .txt or .md and rerun.`);
    return;
  }
  for (const f of files) {
    try {
      await processFile(f, { forceKind });
    } catch (err) {
      console.error(`✖ Failed for ${f}:`, err);
    }
  }
}

if (process.env.NODE_ENV !== 'test') {
  processAll().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
