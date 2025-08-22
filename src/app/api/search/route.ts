import { NextRequest, NextResponse } from 'next/server';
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

export interface SearchResult extends ZettelNote {
  score: number;
  matches: {
    type: 'title' | 'content' | 'tag' | 'artist' | 'genre';
    text: string;
    context?: string;
  }[];
}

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

function fuzzyMatch(query: string, text: string, threshold = 0.3): number {
  const queryLower = query.toLowerCase();
  const textLower = text.toLowerCase();
  
  // Exact match gets highest score
  if (textLower.includes(queryLower)) {
    return 1.0;
  }
  
  // Character-based fuzzy matching
  let matches = 0;
  let queryIndex = 0;
  
  for (let i = 0; i < textLower.length && queryIndex < queryLower.length; i++) {
    if (textLower[i] === queryLower[queryIndex]) {
      matches++;
      queryIndex++;
    }
  }
  
  const score = matches / queryLower.length;
  return score >= threshold ? score * 0.7 : 0; // Reduce score for fuzzy matches
}

function highlightMatch(text: string, query: string, contextLength = 100): { text: string; context: string } {
  const queryLower = query.toLowerCase();
  const textLower = text.toLowerCase();
  const index = textLower.indexOf(queryLower);
  
  if (index === -1) {
    return { text, context: text.substring(0, contextLength) + '...' };
  }
  
  const start = Math.max(0, index - contextLength / 2);
  const end = Math.min(text.length, index + query.length + contextLength / 2);
  const context = (start > 0 ? '...' : '') + text.substring(start, end) + (end < text.length ? '...' : '');
  
  return { text, context };
}

function searchNotes(notes: ZettelNote[], query: string, filters?: {
  categories?: string[];
  tags?: string[];
  minConfidence?: number;
  sourceQuality?: ('high' | 'medium' | 'low')[];
  hasBacklinks?: boolean;
  yearRange?: { min?: number; max?: number };
}): SearchResult[] {
  if (!query.trim()) return [];
  
  const results: SearchResult[] = [];
  const queryWords = query.toLowerCase().split(/\s+/);
  
  for (const note of notes) {
    // Apply filters
    if (filters?.categories && !filters.categories.includes(note.category)) continue;
    if (filters?.minConfidence && (note.metadata?.confidence ?? 0) < filters.minConfidence) continue;
    if (filters?.tags && !filters.tags.some(tag => note.tags.includes(tag))) continue;
    if (filters?.sourceQuality && !filters.sourceQuality.includes(note.metadata?.source_quality ?? 'medium')) continue;
    if (filters?.hasBacklinks !== undefined) {
      const hasBacklinks = (note.backlinks?.length ?? 0) > 0;
      if (filters.hasBacklinks !== hasBacklinks) continue;
    }
    if (filters?.yearRange) {
      const noteYear = typeof note.metadata?.year === 'number' ? note.metadata.year : null;
      if (noteYear !== null) {
        if (filters.yearRange.min && noteYear < filters.yearRange.min) continue;
        if (filters.yearRange.max && noteYear > filters.yearRange.max) continue;
      }
    }
    
    let totalScore = 0;
    const matches: SearchResult['matches'] = [];
    
    // Search in title (highest weight)
    const titleScore = Math.max(
      fuzzyMatch(query, note.title),
      fuzzyMatch(query, note.title_en || '')
    );
    if (titleScore > 0) {
      totalScore += titleScore * 3;
      matches.push({
        type: 'title',
        text: note.title,
        context: note.title_en !== note.title ? note.title_en : undefined
      });
    }
    
    // Search in content (medium weight)
    const contentScore = fuzzyMatch(query, note.content);
    if (contentScore > 0) {
      totalScore += contentScore * 2;
      const highlight = highlightMatch(note.content, query);
      matches.push({
        type: 'content',
        text: highlight.text,
        context: highlight.context
      });
    }
    
    // Search in tags (medium weight)
    for (const tag of note.tags) {
      const tagScore = fuzzyMatch(query, tag);
      if (tagScore > 0) {
        totalScore += tagScore * 1.5;
        matches.push({
          type: 'tag',
          text: tag,
        });
      }
    }
    
    // Search in artists (medium weight)
    for (const artist of note.metadata?.artists || []) {
      const artistScore = fuzzyMatch(query, artist);
      if (artistScore > 0) {
        totalScore += artistScore * 1.5;
        matches.push({
          type: 'artist',
          text: artist,
        });
      }
    }
    
    // Search in genres (low weight)
    for (const genre of note.metadata?.genre || []) {
      const genreScore = fuzzyMatch(query, genre);
      if (genreScore > 0) {
        totalScore += genreScore;
        matches.push({
          type: 'genre',
          text: genre,
        });
      }
    }
    
    // Bonus for multiple word matches
    const wordMatches = queryWords.filter(word => 
      note.title.toLowerCase().includes(word) ||
      note.content.toLowerCase().includes(word) ||
      note.tags.some(tag => tag.toLowerCase().includes(word))
    );
    if (wordMatches.length > 1) {
      totalScore *= 1.2;
    }
    
    if (totalScore > 0) {
      results.push({
        ...note,
        score: totalScore,
        matches
      });
    }
  }
  
  return results.sort((a, b) => b.score - a.score).slice(0, 20);
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || '';
    const categories = searchParams.get('categories')?.split(',').filter(Boolean);
    const tags = searchParams.get('tags')?.split(',').filter(Boolean);
    const sourceQuality = searchParams.get('sourceQuality')?.split(',').filter(Boolean) as ('high' | 'medium' | 'low')[];
    const minConfidence = searchParams.get('minConfidence') ? parseFloat(searchParams.get('minConfidence')!) : undefined;
    const hasBacklinks = searchParams.get('hasBacklinks') ? searchParams.get('hasBacklinks') === 'true' : undefined;
    const minYear = searchParams.get('minYear') ? parseInt(searchParams.get('minYear')!) : undefined;
    const maxYear = searchParams.get('maxYear') ? parseInt(searchParams.get('maxYear')!) : undefined;
    
    const notes = await readAllNotes();
    const results = searchNotes(notes, query, {
      categories,
      tags,
      minConfidence,
      sourceQuality,
      hasBacklinks,
      yearRange: minYear || maxYear ? { min: minYear, max: maxYear } : undefined,
    });
    
    return NextResponse.json({ results, query, total: results.length });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}