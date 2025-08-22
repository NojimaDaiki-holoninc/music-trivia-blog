import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { GET } from '@/app/api/search/route'
import { NextRequest } from 'next/server'
import type { SearchResult } from '@/app/api/search/route'

// Mock file system operations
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

describe('/api/search', () => {
  const fs = vi.mocked(await import('fs'))
  const { parseMarkdown, extractWikiLinks } = vi.mocked(await import('@/lib/utils/markdown'))

  const mockNote1 = {
    frontmatter: {
      id: 'ambient-music',
      title: 'Ambient Music',
      title_en: 'Ambient Music',
      category: 'genre',
      tags: ['ambient', 'electronic', 'atmospheric'],
      artists: ['Brian Eno'],
      year: 1978,
      confidence: 0.9,
      source_quality: 'high',
    },
    content: 'Ambient music is a genre of music that emphasizes atmosphere and tone over traditional structure.',
  }

  const mockNote2 = {
    frontmatter: {
      id: 'brian-eno',
      title: 'Brian Eno',
      title_en: 'Brian Eno', 
      category: 'artist',
      tags: ['producer', 'ambient', 'electronic'],
      artists: ['Brian Eno'],
      year: 1970,
      confidence: 0.95,
      source_quality: 'high',
    },
    content: 'Brian Eno is a musician and producer known for pioneering ambient music.',
  }

  beforeEach(() => {
    vi.clearAllMocks()
    
    // Setup default mocks
    fs.promises.readdir.mockResolvedValue([
      { name: 'ambient-music.md', isDirectory: () => false },
      { name: 'brian-eno.md', isDirectory: () => false },
    ] as any)
    
    fs.promises.readFile
      .mockResolvedValueOnce('mock file content 1')
      .mockResolvedValueOnce('mock file content 2')
    
    parseMarkdown
      .mockReturnValueOnce(mockNote1)
      .mockReturnValueOnce(mockNote2)
    
    extractWikiLinks.mockReturnValue([])
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('should return all notes when no query provided', async () => {
    const request = new NextRequest('http://localhost:3000/api/search')
    
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.results).toHaveLength(2)
    expect(data.total).toBe(2)
    expect(data.query).toBe('')
  })

  it('should search by title', async () => {
    const request = new NextRequest('http://localhost:3000/api/search?q=ambient')
    
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.results).toHaveLength(2) // Both notes contain "ambient"
    expect(data.query).toBe('ambient')
    
    const result = data.results[0] as SearchResult
    expect(result.score).toBeGreaterThan(0)
    expect(result.matches).toBeDefined()
    expect(Array.isArray(result.matches)).toBe(true)
  })

  it('should search by content', async () => {
    const request = new NextRequest('http://localhost:3000/api/search?q=atmosphere')
    
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.query).toBe('atmosphere')
    
    // Should find notes with "atmosphere" in content
    const results = data.results as SearchResult[]
    if (results.length > 0) {
      expect(results[0].score).toBeGreaterThan(0)
    }
  })

  it('should search by tags', async () => {
    const request = new NextRequest('http://localhost:3000/api/search?q=electronic')
    
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.query).toBe('electronic')
    
    // Should find notes tagged with "electronic"
    const results = data.results as SearchResult[]
    expect(results.length).toBeGreaterThan(0)
  })

  it('should search by artist', async () => {
    const request = new NextRequest('http://localhost:3000/api/search?q=Brian+Eno')
    
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.query).toBe('Brian Eno')
    
    const results = data.results as SearchResult[]
    expect(results.length).toBeGreaterThan(0)
  })

  it('should handle empty search results', async () => {
    const request = new NextRequest('http://localhost:3000/api/search?q=nonexistent')
    
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.results).toHaveLength(0)
    expect(data.total).toBe(0)
    expect(data.query).toBe('nonexistent')
  })

  it('should filter by category', async () => {
    const request = new NextRequest('http://localhost:3000/api/search?category=artist')
    
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    
    const results = data.results as SearchResult[]
    results.forEach(result => {
      expect(result.category).toBe('artist')
    })
  })

  it('should filter by tags', async () => {
    const request = new NextRequest('http://localhost:3000/api/search?tags=ambient')
    
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    
    const results = data.results as SearchResult[]
    results.forEach(result => {
      expect(result.tags).toContain('ambient')
    })
  })

  it('should limit results', async () => {
    const request = new NextRequest('http://localhost:3000/api/search?limit=1')
    
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.results.length).toBeLessThanOrEqual(1)
  })

  it('should handle pagination with offset', async () => {
    const request = new NextRequest('http://localhost:3000/api/search?offset=1&limit=1')
    
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.results.length).toBeLessThanOrEqual(1)
  })

  it('should sort results by score', async () => {
    const request = new NextRequest('http://localhost:3000/api/search?q=ambient')
    
    const response = await GET(request)
    const data = await response.json()

    const results = data.results as SearchResult[]
    if (results.length > 1) {
      for (let i = 1; i < results.length; i++) {
        expect(results[i-1].score).toBeGreaterThanOrEqual(results[i].score)
      }
    }
  })

  it('should handle file system errors gracefully', async () => {
    fs.promises.readdir.mockRejectedValue(new Error('File system error'))
    
    const request = new NextRequest('http://localhost:3000/api/search?q=test')
    
    const response = await GET(request)
    
    expect(response.status).toBe(500)
    const data = await response.json()
    expect(data.error).toBe('Internal server error')
  })

  it('should handle malformed query parameters', async () => {
    const request = new NextRequest('http://localhost:3000/api/search?limit=invalid&offset=negative')
    
    const response = await GET(request)
    
    expect(response.status).toBe(200)
    // Should handle invalid parameters gracefully
    expect(data).toBeDefined()
  })

  it('should combine query and filters', async () => {
    const request = new NextRequest('http://localhost:3000/api/search?q=music&category=genre&tags=ambient')
    
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.query).toBe('music')
    
    // Results should match all criteria
    const results = data.results as SearchResult[]
    results.forEach(result => {
      if (results.length > 0) {
        expect(result.category).toBe('genre')
        expect(result.tags).toContain('ambient')
      }
    })
  })

  it('should provide match context', async () => {
    const request = new NextRequest('http://localhost:3000/api/search?q=ambient')
    
    const response = await GET(request)
    const data = await response.json()

    const results = data.results as SearchResult[]
    if (results.length > 0) {
      const result = results[0]
      expect(result.matches).toBeDefined()
      expect(Array.isArray(result.matches)).toBe(true)
      
      if (result.matches.length > 0) {
        const match = result.matches[0]
        expect(match.type).toMatch(/^(title|content|tag|artist|genre)$/)
        expect(typeof match.text).toBe('string')
      }
    }
  })

  it('should handle case insensitive search', async () => {
    const request = new NextRequest('http://localhost:3000/api/search?q=AMBIENT')
    
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    // Should find results despite case difference
    const results = data.results as SearchResult[]
    expect(results.length).toBeGreaterThan(0)
  })

  it('should handle special characters in search', async () => {
    const request = new NextRequest('http://localhost:3000/api/search?q=music%26sound')
    
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    // Should decode URL-encoded characters properly
    expect(data.query).toContain('&')
  })

  it('should return proper response structure', async () => {
    const request = new NextRequest('http://localhost:3000/api/search?q=test')
    
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data).toHaveProperty('results')
    expect(data).toHaveProperty('total')
    expect(data).toHaveProperty('query')
    expect(Array.isArray(data.results)).toBe(true)
    expect(typeof data.total).toBe('number')
    expect(typeof data.query).toBe('string')
  })
})