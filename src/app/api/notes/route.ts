import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { parseMarkdown, extractWikiLinks } from '@/lib/utils/markdown';
import type { ZettelNote, ZettelSource, ZettelCategory, NoteKind } from '@/lib/types/ZettelNote';

const NOTES_DIR = path.join(process.cwd(), 'content', 'notes');

type Frontmatter = {
  id?: string;
  title?: string;
  title_en?: string;
  tags?: string[];
  category?: ZettelCategory;
  kind?: NoteKind;
  links?: string[];
  artists?: string[];
  year?: number | { start: number; end: number };
  genre?: string[];
  location?: string;
  movements?: string[];
  instruments?: string[];
  labels?: string[];
  confidence?: number;
  source_quality?: 'high' | 'medium' | 'low';
  sources?: ZettelSource[];
  created?: string | number | Date;
  updated?: string | number | Date;
};

async function walk(dir: string, acc: string[] = []): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const e of entries) {
    if (e.name.startsWith('.')) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) await walk(full, acc);
    else if (full.endsWith('.md') || full.endsWith('.mdx')) acc.push(full);
  }
  return acc;
}

async function readAllNotes(): Promise<ZettelNote[]> {
  const mdFiles = await walk(NOTES_DIR);

  const notes: ZettelNote[] = [];
  for (const file of mdFiles) {
    const raw = await fs.readFile(file, 'utf8');
    const { content, frontmatter } = parseMarkdown<Frontmatter>(raw);
    const id = (frontmatter.id as string) ?? path.basename(file).replace(/\.(md|mdx)$/i, '');
    const note: ZettelNote = {
      id,
      title: frontmatter.title ?? id,
      title_en: frontmatter.title_en ?? frontmatter.title ?? id,
      content,
      tags: frontmatter.tags ?? [],
      category: frontmatter.category ?? 'history',
      kind: frontmatter.kind,
      links: Array.from(new Set([...(frontmatter.links ?? []), ...extractWikiLinks(content)])),
      metadata: {
        artists: frontmatter.artists ?? [],
        year: frontmatter.year,
        genre: frontmatter.genre ?? [],
        location: frontmatter.location,
        movements: frontmatter.movements ?? [],
        instruments: frontmatter.instruments ?? [],
        labels: frontmatter.labels ?? [],
        confidence: typeof frontmatter.confidence === 'number' ? frontmatter.confidence : 0.7,
        source_quality: frontmatter.source_quality ?? 'medium',
      },
      sources: frontmatter.sources ?? [],
      created: new Date(frontmatter.created ?? Date.now()),
      updated: new Date(frontmatter.updated ?? Date.now()),
    };
    notes.push(note);
  }

  // compute backlinks
  const idToNote = new Map(notes.map((n) => [n.id, n]));
  for (const note of notes) {
    for (const targetId of note.links) {
      const target = idToNote.get(targetId);
      if (target) {
        target.backlinks = Array.from(new Set([...(target.backlinks ?? []), note.id]));
      }
    }
  }

  return notes;
}

export async function GET() {
  try {
    const notes = await readAllNotes();
    return NextResponse.json({ notes });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

