import matter from 'gray-matter';

// Extract [[note-id|Label]] wiki-links
export function extractWikiLinks(markdownContent: string): string[] {
  const linkPattern = /\[\[(.+?)\]\]/g; // [[...]]
  const ids: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = linkPattern.exec(markdownContent)) !== null) {
    const inner = match[1];
    const id = inner.split('|')[0].trim();
    if (id) ids.push(id);
  }
  return Array.from(new Set(ids));
}

export interface ParsedMarkdown<TFrontmatter = Record<string, unknown>> {
  content: string;
  frontmatter: TFrontmatter;
}

export function parseMarkdown<TFrontmatter = Record<string, unknown>>(
  fileContent: string
): ParsedMarkdown<TFrontmatter> {
  const { content, data } = matter(fileContent);
  return { content, frontmatter: data as TFrontmatter };
}

