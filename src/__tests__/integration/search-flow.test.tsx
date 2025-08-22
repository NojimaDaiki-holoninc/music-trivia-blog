import React from 'react'
import { describe, expect, it, vi, beforeEach, afterAll } from 'vitest'
import { render, screen, fireEvent, waitFor, act } from '@/test-utils'
import { mockSearchResults } from '@/__mocks__/test-data'
import type { ZettelNote } from '@/lib/types/ZettelNote'

// Define proper types for search results
interface SearchResult extends ZettelNote {
  score: number
  matches: Array<{ type: string; text: string; context?: string }>
}

// Mock the search API
const originalFetch = global.fetch
global.fetch = vi.fn()
const mockFetch = vi.mocked(global.fetch)

// Simple component to test search integration
function SearchIntegrationTest() {
  const [query, setQuery] = React.useState('')
  const [results, setResults] = React.useState<SearchResult[]>([])
  const [loading, setLoading] = React.useState(false)

  const handleSearch = async (searchQuery: string) => {
    setQuery(searchQuery)
    if (!searchQuery.trim()) {
      setResults([])
      return
    }

    setLoading(true)
    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}`)
      const data = await response.json()
      setResults(data.results || [])
    } catch (error) {
      console.error('Search error:', error)
      setResults([])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <input
        type="search"
        value={query}
        onChange={(e) => handleSearch(e.target.value)}
        placeholder="Search..."
        data-testid="search-input"
      />
      {loading && <div data-testid="loading">Loading...</div>}
      <div data-testid="results">
        {results.map((result: SearchResult) => (
          <div key={result.id} data-testid="result-item">
            {result.title} (Score: {result.score.toFixed(2)})
          </div>
        ))}
      </div>
    </div>
  )
}

describe('Search Flow Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterAll(() => {
    global.fetch = originalFetch
  })

  it('should handle complete search flow', async () => {
    // Mock successful API response
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        results: mockSearchResults,
        total: mockSearchResults.length,
      }),
    } as Response)

    render(<SearchIntegrationTest />)

    const searchInput = screen.getByTestId('search-input')
    
    // Perform search
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: 'ambient' } })
    })

    // Wait for results (loading state might be too fast to catch)
    await waitFor(() => {
      expect(screen.queryByTestId('loading')).not.toBeInTheDocument()
    })

    // Should display results
    const resultItems = screen.getAllByTestId('result-item')
    expect(resultItems).toHaveLength(mockSearchResults.length)
    
    // Verify API was called correctly
    expect(mockFetch).toHaveBeenCalledWith('/api/search?q=ambient')
    expect(mockFetch).toHaveBeenCalledTimes(1)
  })

  it('should handle empty search query', async () => {
    render(<SearchIntegrationTest />)

    const searchInput = screen.getByTestId('search-input')
    
    // Start with empty search - should not trigger API call
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: '' } })
    })

    // Should not show results
    const resultItems = screen.queryAllByTestId('result-item')
    expect(resultItems).toHaveLength(0)

    // Should not call API for empty query
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('should handle API error gracefully', async () => {
    // Mock API error
    mockFetch.mockRejectedValueOnce(new Error('Network error'))

    render(<SearchIntegrationTest />)

    const searchInput = screen.getByTestId('search-input')
    
    // Perform search
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: 'test' } })
    })

    // Wait for error handling
    await waitFor(() => {
      expect(screen.queryByTestId('loading')).not.toBeInTheDocument()
    })

    // Should not show results on error
    const resultItems = screen.queryAllByTestId('result-item')
    expect(resultItems).toHaveLength(0)
  })

  it('should handle malformed API response', async () => {
    // Mock malformed response
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({}), // Missing results field
    } as Response)

    render(<SearchIntegrationTest />)

    const searchInput = screen.getByTestId('search-input')
    
    // Perform search
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: 'test' } })
    })

    // Wait for handling
    await waitFor(() => {
      expect(screen.queryByTestId('loading')).not.toBeInTheDocument()
    })

    // Should handle gracefully
    const resultItems = screen.queryAllByTestId('result-item')
    expect(resultItems).toHaveLength(0)
  })

  it('should encode search query correctly', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ results: [] }),
    } as Response)

    render(<SearchIntegrationTest />)

    const searchInput = screen.getByTestId('search-input')
    
    // Search with special characters
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: 'test & query' } })
    })

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/api/search?q=test%20%26%20query')
    })
  })
})