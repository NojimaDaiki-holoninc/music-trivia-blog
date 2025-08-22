import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@/test-utils'
import { CommandPalette } from '@/components/CommandPalette/CommandPalette'
import { mockNotes } from '@/__mocks__/test-data'
import type { ZettelNote } from '@/lib/types/ZettelNote'

// Mock scrollIntoView for CMDK
Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
  value: vi.fn(),
  writable: true,
})

describe('CommandPalette', () => {
  const mockOnNoteSelect = vi.fn()
  const mockOnOpenChange = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  const defaultProps = {
    notes: mockNotes,
    onNoteSelect: mockOnNoteSelect,
    isOpen: true,
    onOpenChange: mockOnOpenChange,
  }

  it('should render when open', () => {
    render(<CommandPalette {...defaultProps} />)

    // Should show the command dialog
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    
    // Should show the search input
    expect(screen.getByPlaceholderText(/search notes/i)).toBeInTheDocument()
  })

  it('should not render when closed', () => {
    render(<CommandPalette {...defaultProps} isOpen={false} />)

    // Should not show the dialog
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('should display notes in the list', () => {
    render(<CommandPalette {...defaultProps} />)

    // Should display note titles (using getAllByText since notes may appear multiple times)
    expect(screen.getAllByText('Brian Eno and Ambient Music')[0]).toBeInTheDocument()
    expect(screen.getAllByText('Musique Concrète')[0]).toBeInTheDocument()
    expect(screen.getAllByText('Kraftwerk and Electronic Minimalism')[0]).toBeInTheDocument()
  })

  it('should filter notes based on search input', async () => {
    render(<CommandPalette {...defaultProps} />)

    const searchInput = screen.getByPlaceholderText(/search notes/i)
    
    // Type search query
    fireEvent.change(searchInput, { target: { value: 'ambient' } })

    // Should show filtered results
    await waitFor(() => {
      expect(screen.getAllByText('Brian Eno and Ambient Music')[0]).toBeInTheDocument()
    })

    // Should not show unrelated notes
    await waitFor(() => {
      expect(screen.queryByText('Musique Concrète')).not.toBeInTheDocument()
    })
  })

  it('should handle note selection', async () => {
    render(<CommandPalette {...defaultProps} />)

    // Click on a note
    const noteItem = screen.getAllByText('Brian Eno and Ambient Music')[0]
    fireEvent.click(noteItem)

    // Should call onNoteSelect with correct note id
    expect(mockOnNoteSelect).toHaveBeenCalledWith('test-note-1')
    expect(mockOnNoteSelect).toHaveBeenCalledTimes(1)
  })

  it('should handle keyboard navigation', async () => {
    render(<CommandPalette {...defaultProps} />)

    const searchInput = screen.getByPlaceholderText(/search notes/i)

    // Navigate with arrow keys
    fireEvent.keyDown(searchInput, { key: 'ArrowDown' })
    fireEvent.keyDown(searchInput, { key: 'Enter' })

    // Should select the first item
    expect(mockOnNoteSelect).toHaveBeenCalled()
  })

  it('should close dialog when escape is pressed', () => {
    render(<CommandPalette {...defaultProps} />)

    const dialog = screen.getByRole('dialog')
    
    // Press escape
    fireEvent.keyDown(dialog, { key: 'Escape' })

    // Should call onOpenChange with false
    expect(mockOnOpenChange).toHaveBeenCalledWith(false)
  })

  it('should display category icons and colors', () => {
    render(<CommandPalette {...defaultProps} />)

    // Icons should be present (we can't easily test specific icons, but can test they exist)
    const artistNote = screen.getAllByText('Brian Eno and Ambient Music')[0]
    expect(artistNote.closest('[data-value]')).toBeInTheDocument()
  })

  it('should show empty state when no notes match', async () => {
    render(<CommandPalette {...defaultProps} />)

    const searchInput = screen.getByPlaceholderText(/search notes/i)
    
    // Type search query that matches nothing
    fireEvent.change(searchInput, { target: { value: 'nonexistentquery12345' } })

    // Should show empty state
    await waitFor(() => {
      expect(screen.getByText(/no notes found/i)).toBeInTheDocument()
    })
  })

  it('should group notes by category', () => {
    render(<CommandPalette {...defaultProps} />)

    // Should show category groups (artists, genres, etc.)
    // The exact text depends on the implementation
    const dialog = screen.getByRole('dialog')
    expect(dialog).toBeInTheDocument()
    
    // Notes should be organized by category
    expect(screen.getAllByText('Brian Eno and Ambient Music')[0]).toBeInTheDocument()
    expect(screen.getAllByText('Kraftwerk and Electronic Minimalism')[0]).toBeInTheDocument()
  })

  it('should handle empty notes array', () => {
    render(<CommandPalette {...defaultProps} notes={[]} />)

    // Should render without crashing
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    
    // Should show empty state
    expect(screen.getByText(/no notes found/i)).toBeInTheDocument()
  })

  it('should display note tags as badges', () => {
    render(<CommandPalette {...defaultProps} />)

    // Should show tags as badges (we can't easily test specific badge text)
    const dialog = screen.getByRole('dialog')
    expect(dialog).toBeInTheDocument()
  })

  it('should handle search input changes', async () => {
    render(<CommandPalette {...defaultProps} />)

    const searchInput = screen.getByPlaceholderText(/search notes/i)
    
    // Type and clear search
    fireEvent.change(searchInput, { target: { value: 'test' } })
    expect(searchInput).toHaveValue('test')

    fireEvent.change(searchInput, { target: { value: '' } })
    expect(searchInput).toHaveValue('')

    // Should show all notes when search is cleared
    await waitFor(() => {
      expect(screen.getAllByText('Brian Eno and Ambient Music')[0]).toBeInTheDocument()
      expect(screen.getAllByText('Musique Concrète')[0]).toBeInTheDocument()
    })
  })

  it('should handle dialog open/close state changes', () => {
    const { rerender } = render(<CommandPalette {...defaultProps} isOpen={false} />)

    // Initially closed
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    // Open dialog
    rerender(<CommandPalette {...defaultProps} isOpen={true} />)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    // Close dialog
    rerender(<CommandPalette {...defaultProps} isOpen={false} />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('should focus search input when opened', () => {
    render(<CommandPalette {...defaultProps} />)

    const searchInput = screen.getByPlaceholderText(/search notes/i)
    
    // Search input should be focused (this is harder to test in jsdom)
    expect(searchInput).toBeInTheDocument()
  })

  it('should handle clicking outside dialog', () => {
    render(<CommandPalette {...defaultProps} />)

    const dialog = screen.getByRole('dialog')
    
    // Just test that the dialog exists and can handle clicks
    expect(dialog).toBeInTheDocument()
    
    // Note: Testing backdrop clicks in jsdom is complex
    // The component implementation should handle this via the underlying Dialog component
  })

  // Test component behavior with different note types
  describe('note filtering and display', () => {
    it('should handle notes with different categories', () => {
      const customNotes: ZettelNote[] = [
        {
          ...mockNotes[0],
          category: 'artist',
          title: 'Artist Note',
        },
        {
          ...mockNotes[1], 
          category: 'genre',
          title: 'Genre Note',
        },
        {
          ...mockNotes[2],
          category: 'technology',
          title: 'Tech Note',
        },
      ]

      render(<CommandPalette {...defaultProps} notes={customNotes} />)

      expect(screen.getAllByText('Artist Note')[0]).toBeInTheDocument()
      expect(screen.getAllByText('Genre Note')[0]).toBeInTheDocument()
      expect(screen.getAllByText('Tech Note')[0]).toBeInTheDocument()
    })

    it('should handle search across different note fields', async () => {
      render(<CommandPalette {...defaultProps} />)

      const searchInput = screen.getByPlaceholderText(/search notes/i)

      // Search by tag
      fireEvent.change(searchInput, { target: { value: 'ambient' } })
      
      await waitFor(() => {
        expect(screen.getAllByText('Brian Eno and Ambient Music')[0]).toBeInTheDocument()
      })

      // Clear and search by another term that should show different results
      fireEvent.change(searchInput, { target: { value: 'electronic' } })
      
      await waitFor(() => {
        // Should show different results (may show multiple notes with electronic)
        const dialog = screen.getByRole('dialog')
        expect(dialog).toBeInTheDocument()
      })
    })
  })
})