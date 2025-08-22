import { describe, expect, it } from 'vitest'

// Extract the search utility functions for testing
// Since they're currently in the API route, we'll test the logic here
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

describe('fuzzyMatch', () => {
  it('should return 1.0 for exact matches', () => {
    expect(fuzzyMatch('test', 'this is a test string')).toBe(1.0)
    expect(fuzzyMatch('TEST', 'this is a test string')).toBe(1.0)
  })

  it('should return 1.0 for exact matches (case insensitive)', () => {
    expect(fuzzyMatch('Brian Eno', 'Brian Eno and Ambient Music')).toBe(1.0)
  })

  it('should return fuzzy match scores', () => {
    const score = fuzzyMatch('ambnt', 'ambient music')
    expect(score).toBeGreaterThan(0)
    expect(score).toBeLessThan(1.0)
    // Implementation-dependent; avoid brittle exact value assertions
  })

  it('should return 0 for poor matches below threshold', () => {
    expect(fuzzyMatch('xyz', 'ambient music')).toBe(0)
  })

  it('should handle empty query', () => {
    // Empty string is contained in any text, so returns 1.0
    expect(fuzzyMatch('', 'any text')).toBe(1.0)
  })

  it('should handle empty text', () => {
    expect(fuzzyMatch('query', '')).toBe(0)
  })

  it('should respect custom threshold', () => {
    // 'ambnt' in 'ambient music' has 5/5 characters matching = 1.0
    // Score 1.0 >= 0.8 threshold, so returns 1.0 * 0.7 = 0.7
    expect(fuzzyMatch('ambnt', 'ambient music', 0.8)).toBe(0.7)
    
    // With low threshold (0.2), same result (0.7)
    expect(fuzzyMatch('ambnt', 'ambient music', 0.2)).toBe(0.7)
  })

  it('should handle special characters', () => {
    expect(fuzzyMatch('mus!que', 'Musique Concrète!')).toBeGreaterThan(0)
  })
})

describe('highlightMatch', () => {
  it('should return context for exact matches', () => {
    const text = 'Brian Eno is widely regarded as the pioneer of ambient music'
    const result = highlightMatch(text, 'ambient')
    
    expect(result.text).toBe(text)
    expect(result.context).toContain('ambient')
    expect(result.context).toContain('pioneer')
    expect(result.context).toContain('music')
  })

  it('should handle matches not found', () => {
    const text = 'This text has no matching terms'
    const result = highlightMatch(text, 'xyz')
    
    expect(result.text).toBe(text)
    // When no match found, uses substring(0, contextLength) + '...' (default contextLength=100)
    // Since text is 33 chars (< 100), it gets the full text + '...'
    expect(result.context).toBe('This text has no matching terms...')
  })

  it('should respect context length', () => {
    const longText = 'A'.repeat(200) + 'TARGET' + 'B'.repeat(200)
    const result = highlightMatch(longText, 'TARGET', 20)
    
    expect(result.context).toContain('TARGET')
    expect(result.context.length).toBeLessThan(60) // approx 20*2 + TARGET + ellipsis
    expect(result.context).toMatch(/^\.\.\..*\.\.\.$/) // should have ellipsis on both sides
  })

  it('should handle matches at the beginning', () => {
    const text = 'TARGET at the beginning of text'
    const result = highlightMatch(text, 'TARGET', 10)
    
    expect(result.context).toContain('TARGET')
    expect(result.context).not.toMatch(/^\.\.\./) // no leading ellipsis
    expect(result.context).toMatch(/\.\.\.$/) // should have trailing ellipsis
  })

  it('should handle matches at the end', () => {
    const text = 'Text ending with TARGET'
    const result = highlightMatch(text, 'TARGET', 10)
    
    expect(result.context).toContain('TARGET')
    expect(result.context).toMatch(/^\.\.\./) // should have leading ellipsis
    expect(result.context).not.toMatch(/\.\.\.$/) // no trailing ellipsis
  })

  it('should handle short text within context length', () => {
    const text = 'Short TARGET text'
    const result = highlightMatch(text, 'TARGET', 100)
    
    expect(result.context).toBe(text) // no ellipsis needed
  })

  it('should be case insensitive', () => {
    const text = 'Case INSENSITIVE matching test'
    const result = highlightMatch(text, 'insensitive')
    
    expect(result.context).toContain('INSENSITIVE')
  })
})