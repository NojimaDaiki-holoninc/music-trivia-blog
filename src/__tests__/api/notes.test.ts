import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { GET } from '@/app/api/notes/route'
import { NextRequest } from 'next/server'
import type { ZettelNote } from '@/lib/types/ZettelNote'

// Mock file system operations
const mockFiles = new Map<string, string>()

vi.mock('fs', async () => {
  const actual = await vi.importActual('fs')
  return {
    ...actual,
    promises: {
      readdir: vi.fn(),
      readFile: vi.fn(),
    }
  }
})

vi.mock('@/lib/utils/markdown', () => ({
  parseMarkdown: vi.fn(),
  extractWikiLinks: vi.fn(),
}))

// Mock data
const mockMarkdownContent = `---
id: test-note
title: Test Note
title_en: Test Note
category: artist
tags: [electronic, ambient]
artists: [Test Artist]
year: 2020
confidence: 0.9
source_quality: high
---

# Test Note

This is test content with [[linked-note|Linked Note]] reference.
`

const mockParsedMarkdown = {
  frontmatter: {
    id: 'test-note',
    title: 'Test Note',
    title_en: 'Test Note',
    category: 'artist',
    tags: ['electronic', 'ambient'],
    artists: ['Test Artist'],
    year: 2020,
    confidence: 0.9,
    source_quality: 'high',
  },
  content: 'This is test content with [[linked-note|Linked Note]] reference.',
}

describe('/api/notes', () => {

  beforeEach(async () => {
    vi.clearAllMocks()
    
    const fs = vi.mocked(await import('fs'))
    const { parseMarkdown, extractWikiLinks } = vi.mocked(await import('@/lib/utils/markdown'))
    
    // Setup default mocks
    fs.promises.readdir.mockResolvedValue([
      { name: 'test-note.md', isDirectory: () => false },
      { name: '.gitkeep', isDirectory: () => false }, // Should be ignored
      { name: 'subdir', isDirectory: () => true },
    ] as any)
    
    fs.promises.readFile.mockResolvedValue(mockMarkdownContent)
    parseMarkdown.mockReturnValue(mockParsedMarkdown)
    extractWikiLinks.mockReturnValue(['linked-note'])
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('should return notes with computed backlinks', async () => {
    const request = new NextRequest('http://localhost:3000/api/notes')
    
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(Array.isArray(data)).toBe(true)
    expect(data).toHaveLength(1)
    
    const note = data[0] as ZettelNote
    expect(note.id).toBe('test-note')
    expect(note.title).toBe('Test Note')
    expect(note.category).toBe('artist')
    expect(note.tags).toEqual(['electronic', 'ambient'])
    expect(note.links).toEqual(['linked-note'])
  })

  it('should handle file system errors gracefully', async () => {
    const fs = vi.mocked(await import('fs'))
    fs.promises.readdir.mockRejectedValue(new Error('Permission denied'))
    
    const request = new NextRequest('http://localhost:3000/api/notes')
    
    const response = await GET(request)
    
    expect(response.status).toBe(500)
    const data = await response.json()
    expect(data.error).toBe('Internal server error')
  })

  it('should ignore non-markdown files', async () => {
    fs.promises.readdir.mockResolvedValue([
      { name: 'test.txt', isDirectory: () => false },
      { name: 'image.png', isDirectory: () => false },
      { name: 'valid.md', isDirectory: () => false },
    ] as any)

    const request = new NextRequest('http://localhost:3000/api/notes')
    
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data).toHaveLength(1) // Only the .md file should be processed
  })

  it('should compute backlinks correctly', async () => {
    // Mock two notes where note-a links to note-b
    fs.promises.readdir.mockResolvedValue([
      { name: 'note-a.md', isDirectory: () => false },
      { name: 'note-b.md', isDirectory: () => false },
    ] as any)

    fs.promises.readFile
      .mockResolvedValueOnce(`---
id: note-a
title: Note A
category: artist
---
Content with [[note-b|Note B]] link.`)
      .mockResolvedValueOnce(`---
id: note-b  
title: Note B
category: genre
---
Content without links.`)

    parseMarkdown
      .mockReturnValueOnce({
        frontmatter: { id: 'note-a', title: 'Note A', category: 'artist' },
        content: 'Content with [[note-b|Note B]] link.'
      })
      .mockReturnValueOnce({
        frontmatter: { id: 'note-b', title: 'Note B', category: 'genre' },
        content: 'Content without links.'
      })

    extractWikiLinks
      .mockReturnValueOnce(['note-b'])
      .mockReturnValueOnce([])

    const request = new NextRequest('http://localhost:3000/api/notes')
    
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data).toHaveLength(2)
    
    const noteA = data.find((n: ZettelNote) => n.id === 'note-a')
    const noteB = data.find((n: ZettelNote) => n.id === 'note-b')
    
    expect(noteA.links).toEqual(['note-b'])
    expect(noteA.backlinks).toEqual([])
    
    expect(noteB.links).toEqual([])
    expect(noteB.backlinks).toEqual(['note-a'])
  })

  it('should handle missing frontmatter gracefully', async () => {
    fs.promises.readFile.mockResolvedValue('# Just content without frontmatter')
    parseMarkdown.mockReturnValue({
      frontmatter: {},
      content: '# Just content without frontmatter'
    })

    const request = new NextRequest('http://localhost:3000/api/notes')
    
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data).toHaveLength(1)
    
    const note = data[0] as ZettelNote
    expect(note.id).toBe('test-note') // Should use filename
    expect(note.title).toBe('Test Note') // Should derive from filename
  })

  it('should handle nested directories', async () => {
    fs.promises.readdir
      .mockResolvedValueOnce([
        { name: 'root.md', isDirectory: () => false },
        { name: 'subdir', isDirectory: () => true },
      ] as any)
      .mockResolvedValueOnce([
        { name: 'nested.md', isDirectory: () => false },
      ] as any)

    const request = new NextRequest('http://localhost:3000/api/notes')
    
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data).toHaveLength(2) // Should find both root and nested files
  })

  it('should set correct default values', async () => {
    parseMarkdown.mockReturnValue({
      frontmatter: {
        id: 'minimal-note',
        title: 'Minimal Note'
      },
      content: 'Minimal content'
    })

    const request = new NextRequest('http://localhost:3000/api/notes')
    
    const response = await GET(request)
    const data = await response.json()

    const note = data[0] as ZettelNote
    expect(note.tags).toEqual([])
    expect(note.links).toEqual([])
    expect(note.backlinks).toEqual([])
    expect(note.metadata.confidence).toBe(0.5) // Default confidence
    expect(note.metadata.source_quality).toBe('medium') // Default quality
    expect(note.created).toBeDefined()
    expect(note.updated).toBeDefined()
  })

  it('should handle malformed markdown files', async () => {
    fs.promises.readFile.mockResolvedValue('Invalid markdown content')
    parseMarkdown.mockImplementation(() => {
      throw new Error('Parse error')
    })

    const request = new NextRequest('http://localhost:3000/api/notes')
    
    const response = await GET(request)
    
    // Should handle the error gracefully and continue
    expect(response.status).toBe(200)
    const data = await response.json()
    expect(Array.isArray(data)).toBe(true)
  })

  it('should process source information correctly', async () => {
    const frontmatterWithSources = {
      ...mockParsedMarkdown.frontmatter,
      sources: [
        {
          url: 'https://example.com',
          title: 'Example Source',
          credibility: 'high'
        }
      ]
    }

    parseMarkdown.mockReturnValue({
      frontmatter: frontmatterWithSources,
      content: mockParsedMarkdown.content
    })

    const request = new NextRequest('http://localhost:3000/api/notes')
    
    const response = await GET(request)
    const data = await response.json()

    const note = data[0] as ZettelNote
    expect(note.sources).toHaveLength(1)
    expect(note.sources![0].url).toBe('https://example.com')
    expect(note.sources![0].credibility).toBe('high')
  })
})