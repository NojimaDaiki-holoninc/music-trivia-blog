import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@/test-utils'
import SearchBar from '@/components/SearchBar/SearchBar'

describe('SearchBar', () => {
  const mockOnSearch = vi.fn()
  const mockOnFocus = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('should render with default placeholder', () => {
    render(<SearchBar onSearch={mockOnSearch} />)
    
    const input = screen.getByPlaceholderText('Search notes, tags, and content...')
    expect(input).toBeInTheDocument()
  })

  it('should render with custom placeholder', () => {
    render(<SearchBar onSearch={mockOnSearch} placeholder="Custom placeholder" />)
    
    const input = screen.getByPlaceholderText('Custom placeholder')
    expect(input).toBeInTheDocument()
  })

  it('should display search icon', () => {
    render(<SearchBar onSearch={mockOnSearch} />)
    
    const searchIcon = screen.getByRole('searchbox').parentElement?.querySelector('svg')
    expect(searchIcon).toBeInTheDocument()
  })

  it('should display keyboard shortcut hint', () => {
    render(<SearchBar onSearch={mockOnSearch} />)
    
    const kbdElement = screen.getByText('/')
    expect(kbdElement).toBeInTheDocument()
    expect(kbdElement).toHaveClass('font-mono')
  })

  it('should call onFocus when input is focused', () => {
    render(<SearchBar onSearch={mockOnSearch} onFocus={mockOnFocus} />)
    
    const input = screen.getByRole('searchbox')
    fireEvent.focus(input)
    
    expect(mockOnFocus).toHaveBeenCalledOnce()
  })

  it('should not call onFocus if not provided', () => {
    render(<SearchBar onSearch={mockOnSearch} />)
    
    const input = screen.getByRole('searchbox')
    
    // Should not throw error
    expect(() => fireEvent.focus(input)).not.toThrow()
  })

  it('should update input value when typed', () => {
    render(<SearchBar onSearch={mockOnSearch} />)
    
    const input = screen.getByRole('searchbox') as HTMLInputElement
    fireEvent.change(input, { target: { value: 'test query' } })
    
    expect(input.value).toBe('test query')
  })

  it('should debounce search calls', async () => {
    render(<SearchBar onSearch={mockOnSearch} />)
    
    const input = screen.getByRole('searchbox')
    
    // Type quickly
    fireEvent.change(input, { target: { value: 't' } })
    fireEvent.change(input, { target: { value: 'te' } })
    fireEvent.change(input, { target: { value: 'test' } })
    
    // Should not call immediately
    expect(mockOnSearch).not.toHaveBeenCalled()
    
    // Advance debounce delay (250ms implemented)
    vi.advanceTimersByTime(251)
    await Promise.resolve()
    expect(mockOnSearch).toHaveBeenCalledWith('test')
    
    // Should only call once (debounced)
    expect(mockOnSearch).toHaveBeenCalledTimes(1)
  })

  it('should trim whitespace from search query', async () => {
    render(<SearchBar onSearch={mockOnSearch} />)
    
    const input = screen.getByRole('searchbox')
    fireEvent.change(input, { target: { value: '  test query  ' } })
    vi.advanceTimersByTime(251)
    await Promise.resolve()
    expect(mockOnSearch).toHaveBeenCalledWith('test query')
  })

  it('should call onSearch with empty string when cleared', async () => {
    render(<SearchBar onSearch={mockOnSearch} />)
    
    const input = screen.getByRole('searchbox')
    
    // Type something first
    fireEvent.change(input, { target: { value: 'test' } })
    vi.advanceTimersByTime(251)
    await Promise.resolve()
    expect(mockOnSearch).toHaveBeenCalledWith('test')
    
    // Clear the input
    fireEvent.change(input, { target: { value: '' } })
    vi.advanceTimersByTime(251)
    await Promise.resolve()
    expect(mockOnSearch).toHaveBeenCalledWith('')
    
    expect(mockOnSearch).toHaveBeenCalledTimes(2)
  })

  it('should have correct input attributes', () => {
    render(<SearchBar onSearch={mockOnSearch} />)
    
    const input = screen.getByRole('searchbox')
    
    expect(input).toHaveAttribute('type', 'search')
    expect(input).toHaveAttribute('autoComplete', 'off')
    expect(input).toHaveAttribute('spellCheck', 'false')
  })

  it('should have appropriate CSS classes', () => {
    render(<SearchBar onSearch={mockOnSearch} />)
    
    const input = screen.getByRole('searchbox')
    
    expect(input).toHaveClass('pl-10', 'pr-14', 'bg-background/50', 'backdrop-blur-sm')
  })

  it('should clean up timer on unmount', () => {
    const clearTimeoutSpy = vi.spyOn(global, 'clearTimeout')
    
    const { unmount } = render(<SearchBar onSearch={mockOnSearch} />)
    
    const input = screen.getByRole('searchbox')
    fireEvent.change(input, { target: { value: 'test' } })
    
    unmount()
    
    // Should have called clearTimeout during cleanup
    expect(clearTimeoutSpy).toHaveBeenCalled()
    
    clearTimeoutSpy.mockRestore()
  })

  it('should handle rapid successive changes', async () => {
    render(<SearchBar onSearch={mockOnSearch} />)
    
    const input = screen.getByRole('searchbox')
    
    // Simulate rapid typing
    const queries = ['a', 'am', 'amb', 'ambi', 'ambie', 'ambien', 'ambient']
    
    queries.forEach(query => {
      fireEvent.change(input, { target: { value: query } })
    })
    
    // Should only call with the final value
    vi.advanceTimersByTime(251)
    await Promise.resolve()
    expect(mockOnSearch).toHaveBeenCalledWith('ambient')
    
    expect(mockOnSearch).toHaveBeenCalledTimes(1)
  })
})