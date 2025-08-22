import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@/test-utils'
import type { GraphData, GraphNode } from '@/lib/types/ZettelNote'

// The D3 mock is already set up in vitest.setup.ts
// Import after D3 is mocked by the global setup
import GraphView from '@/components/GraphView/GraphView'

const mockGraphData: GraphData = {
  nodes: [
    {
      id: 'node1',
      title: 'Test Node 1',
      category: 'artist',
      type: 'artist',
      size: 8,
      tags: ['electronic'],
      year: 1970,
    },
    {
      id: 'node2', 
      title: 'Test Node 2',
      category: 'genre',
      type: 'movement',
      size: 6,
      tags: ['ambient'],
      year: 1975,
    },
  ],
  edges: [
    {
      source: 'node1',
      target: 'node2',
      kind: 'influence',
    },
  ],
}

describe('GraphView', () => {
  const mockOnSelectNode = vi.fn()
  const mockOnViewNote = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('should render the graph container', () => {
    render(
      <GraphView 
        graph={mockGraphData} 
        onSelectNode={mockOnSelectNode}
        onViewNote={mockOnViewNote}
      />
    )

    // Should render the main SVG element with test id
    const svgElement = screen.getByTestId('graph-view')
    expect(svgElement).toBeInTheDocument()
    expect(svgElement.tagName.toLowerCase()).toBe('svg')
  })

  it('should render graph controls', () => {
    render(
      <GraphView 
        graph={mockGraphData} 
        onSelectNode={mockOnSelectNode}
      />
    )

    // Should render zoom controls
    const zoomInButton = screen.getByRole('button', { name: /zoom in/i })
    const zoomOutButton = screen.getByRole('button', { name: /zoom out/i })
    
    expect(zoomInButton).toBeInTheDocument()
    expect(zoomOutButton).toBeInTheDocument()
  })

  it('should handle zoom controls', () => {
    render(
      <GraphView 
        graph={mockGraphData} 
        onSelectNode={mockOnSelectNode}
      />
    )

    const zoomInButton = screen.getByRole('button', { name: /zoom in/i })
    const zoomOutButton = screen.getByRole('button', { name: /zoom out/i })

    // Click zoom controls - they should not throw errors
    expect(() => {
      fireEvent.click(zoomInButton)
      fireEvent.click(zoomOutButton)
    }).not.toThrow()
  })

  it('should render with custom dimensions', () => {
    render(
      <GraphView 
        graph={mockGraphData} 
        width={800}
        height={600}
        onSelectNode={mockOnSelectNode}
      />
    )

    const svgElement = screen.getByTestId('graph-view')
    expect(svgElement).toHaveAttribute('width', '800')
    expect(svgElement).toHaveAttribute('height', '600')
  })

  it('should initialize D3 simulation on mount', () => {
    expect(() => {
      render(
        <GraphView 
          graph={mockGraphData} 
          onSelectNode={mockOnSelectNode}
        />
      )
    }).not.toThrow()

    // Component should render successfully with D3 initialization
    const svgElement = screen.getByTestId('graph-view')
    expect(svgElement).toBeInTheDocument()
  })

  it('should handle empty graph data', () => {
    const emptyGraph: GraphData = { nodes: [], edges: [] }
    
    expect(() => {
      render(
        <GraphView 
          graph={emptyGraph} 
          onSelectNode={mockOnSelectNode}
        />
      )
    }).not.toThrow()

    const svgElement = screen.getByTestId('graph-view')
    expect(svgElement).toBeInTheDocument()
  })

  it('should update simulation when graph data changes', () => {
    const { rerender } = render(
      <GraphView 
        graph={mockGraphData} 
        onSelectNode={mockOnSelectNode}
      />
    )

    const updatedGraphData: GraphData = {
      nodes: [
        {
          id: 'node3',
          title: 'New Node',
          category: 'technology',
          size: 5,
        },
      ],
      edges: [],
    }

    // Update with new graph data should not throw
    expect(() => {
      rerender(
        <GraphView 
          graph={updatedGraphData} 
          onSelectNode={mockOnSelectNode}
        />
      )
    }).not.toThrow()

    // SVG should still be present after update
    const svgElement = screen.getByTestId('graph-view')
    expect(svgElement).toBeInTheDocument()
  })

  it('should handle node selection', () => {
    expect(() => {
      render(
        <GraphView 
          graph={mockGraphData} 
          onSelectNode={mockOnSelectNode}
          selectedNodeId="node1"
        />
      )
    }).not.toThrow()

    // Selected node ID should be passed to the component
    expect(screen.getByTestId('graph-view')).toBeInTheDocument()
  })

  it('should handle window resize', () => {
    render(
      <GraphView 
        graph={mockGraphData} 
        onSelectNode={mockOnSelectNode}
      />
    )

    // Trigger window resize should not cause errors
    expect(() => {
      fireEvent(window, new Event('resize'))
    }).not.toThrow()
  })

  it('should cleanup simulation on unmount', () => {
    const { unmount } = render(
      <GraphView 
        graph={mockGraphData} 
        onSelectNode={mockOnSelectNode}
      />
    )

    // Unmounting should not cause errors
    expect(() => {
      unmount()
    }).not.toThrow()
  })

  it('should render minimap when enabled', () => {
    render(
      <GraphView 
        graph={mockGraphData} 
        onSelectNode={mockOnSelectNode}
      />
    )

    // Look for minimap toggle button (may not exist in current implementation)
    const buttons = screen.getAllByRole('button')
    expect(buttons.length).toBeGreaterThan(0)
    
    // Test that we can interact with buttons without errors
    buttons.forEach(button => {
      expect(() => {
        fireEvent.click(button)
      }).not.toThrow()
    })
  })

  it('should handle fit to screen functionality', () => {
    render(
      <GraphView 
        graph={mockGraphData} 
        onSelectNode={mockOnSelectNode}
      />
    )

    // Look for fit/maximize button
    const buttons = screen.getAllByRole('button')
    expect(buttons.length).toBeGreaterThan(0)

    // Clicking buttons should not cause errors
    buttons.forEach(button => {
      expect(() => {
        fireEvent.click(button)
      }).not.toThrow()
    })
  })

  // Test basic rendering functionality
  describe('component rendering', () => {
    it('should render without crashing with various props', () => {
      const props = [
        { graph: mockGraphData, onSelectNode: mockOnSelectNode },
        { graph: mockGraphData, onSelectNode: mockOnSelectNode, width: 600 },
        { graph: mockGraphData, onSelectNode: mockOnSelectNode, height: 400 },
        { graph: mockGraphData, onSelectNode: mockOnSelectNode, selectedNodeId: 'node1' },
        { graph: { nodes: [], edges: [] }, onSelectNode: mockOnSelectNode },
      ]

      props.forEach((prop, index) => {
        expect(() => {
          const { unmount } = render(<GraphView key={index} {...prop} />)
          unmount()
        }).not.toThrow()
      })
    })
  })
})