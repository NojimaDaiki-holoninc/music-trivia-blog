import { promises as fs } from 'fs';
import path from 'path';
import { parseMarkdown, extractWikiLinks } from '@/lib/utils/markdown';
import { notFound } from 'next/navigation';
import type { ZettelNote } from '@/lib/types/ZettelNote';
import NoteViewer from '@/components/NoteViewer/NoteViewer';

const NOTES_DIR = path.join(process.cwd(), 'content', 'notes');

type Frontmatter = {
  title?: string;
  title_en?: string;
  tags?: string[];
  category?: ZettelNote['category'];
  kind?: ZettelNote['kind'];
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
  sources?: ZettelNote['sources'];
  created?: string | number | Date;
  updated?: string | number | Date;
};

async function getNote(id: string): Promise<ZettelNote | null> {
  // Try top-level and subdirectories (kind folders)
  const candidates = [
    path.join(NOTES_DIR, `${id}.md`),
    path.join(NOTES_DIR, 'permanent', `${id}.md`),
    path.join(NOTES_DIR, 'literature', `${id}.md`),
    path.join(NOTES_DIR, 'fleeting', `${id}.md`),
    path.join(NOTES_DIR, 'structure', `${id}.md`),
    path.join(NOTES_DIR, 'misc', `${id}.md`),
  ];
  try {
    let raw: string | null = null;
    for (const f of candidates) {
      try { raw = await fs.readFile(f, 'utf8'); break; } catch {}
    }
    if (!raw) throw new Error('not found');
    const { content, frontmatter } = parseMarkdown<Frontmatter>(raw);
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
    return note;
  } catch {
    return null;
  }
}

export default async function NotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const note = await getNote(id);
  if (!note) {
    notFound();
  }
  return (
    <div className="max-w-3xl mx-auto p-6">
      <NoteViewer note={note} />
    </div>
  );
}

