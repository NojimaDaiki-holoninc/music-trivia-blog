# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Music Trivia Zettelkasten - a Next.js application that visualizes interconnected music trivia notes as an interactive graph using D3.js. The app implements a Zettelkasten (slip-box) system for organizing music knowledge with wiki-style linking between notes.

## Essential Commands

```bash
# Development
npm run dev       # Start dev server with Turbopack at http://localhost:3000

# Production
npm run build     # Create production build
npm run start     # Start production server

# Code Quality
npm run lint      # Run ESLint

# Testing
npm test          # Run unit and integration tests with Vitest
npm run test:ui   # Run tests with UI
npm run test:coverage  # Run tests with coverage report
npm run test:e2e  # Run end-to-end tests with Playwright
npm run test:e2e:ui    # Run E2E tests with UI
```

## Architecture Overview

### Core Technologies
- **Next.js 15.4.6** with App Router and TypeScript
- **D3.js** for force-directed graph visualization
- **React 19.1.0** with Tailwind CSS v4
- **gray-matter** for parsing Markdown frontmatter
- **react-markdown** for rendering note content

### Data Flow
1. **Notes Storage**: Markdown files in `content/notes/` with YAML frontmatter
2. **API Layer**: `/api/notes` reads all notes, parses metadata, and computes backlinks
3. **Graph Visualization**: D3.js renders nodes (notes) and edges (links) with force simulation
4. **Note Viewer**: Displays selected note content with Markdown rendering

### Key Components

- **GraphView** (`src/components/GraphView/`): D3.js force-directed graph
  - Nodes colored/sized by category and connection count
  - Drag interaction and click-to-select functionality
  
- **NoteViewer** (`src/components/NoteViewer/`): Markdown renderer with syntax highlighting
  - Supports wiki-style links: `[[note-id|display-text]]`
  
- **SearchBar** (`src/components/SearchBar/`): Filters notes by title, tags, or content

### Note Structure (ZettelNote type)

```typescript
{
  id: string;              // Unique identifier (filename without .md)
  title: string;           // English title
  titleJa?: string;        // Japanese title
  category: 'artist' | 'genre' | 'technology' | 'history' | 'theory';
  tags: string[];
  links: string[];         // Outgoing links to other notes
  backlinks: string[];     // Computed incoming links
  content: string;         // Markdown content
  // Plus metadata: artists, year, genre, location, etc.
}
```

### Wiki-Link Syntax
- Links in content: `[[target-note-id|Display Text]]`
- The API automatically parses these and creates bidirectional connections

## UI Architecture (Enhanced)

### Three-Column Layout
- **Left Sidebar (FilterPanel)**: Collapsible filters with categories, edge types, timeline, and tag cloud
- **Center (GraphView)**: Interactive D3.js visualization with focus lens, zoom/pan, and real-time filtering
- **Right Sidebar (NoteViewer)**: Tabbed interface (Content, Metadata, Backlinks, Sources)

### Advanced Components

**Header Component:**
- Brand logo with gradient background
- Global search with real-time suggestions and keyboard shortcut (/)
- Theme toggle and info buttons

**GraphView Enhancements:**
- Focus lens with adjustable depth (1-3 levels)
- Node hover tooltips with connection counts
- Category-based color coding and shadows
- Filterable edge types with different stroke styles
- Minimap toggle and export controls
- Legend display for categories

**NoteViewer Tabs:**
- Content: Table of contents, syntax-highlighted Markdown
- Metadata: Progress bars, badges, reliability meters
- Backlinks: Context snippets from referencing notes  
- Sources: Credibility ratings and external links

### Design System
- Color palette: Purple/pink primary with category-specific gradients
- Typography: Inter (body), JetBrains Mono (code), Bebas Neue (display)
- Glass morphism effects with backdrop blur
- Consistent shadows, rounded corners, and spacing rhythm
- Skeleton loading states and error boundaries

## Development Patterns

### Adding New Notes
1. Create `.md` file in `content/notes/` with unique ID as filename
2. Include required frontmatter (title, category, tags, links)
3. Use wiki-link syntax for connections
4. The API will automatically detect and index the note

### Modifying Graph Behavior
- Graph physics: Edit force simulation in `GraphView/GraphView.tsx`
- Node styling: Modify color/size mappings based on category
- Link rendering: Adjust edge styling in the D3 link selection

### API Endpoints
- `GET /api/notes`: Returns all notes with computed backlinks
- `GET /api/search`: Full-text search with filters and fuzzy matching
- Response includes full note data and relationship mapping

## Testing Framework

### Test Structure
- **Unit Tests**: `/src/__tests__/` - Components, utilities, API routes
- **Integration Tests**: `/src/__tests__/integration/` - Component interactions
- **E2E Tests**: `/tests/e2e/` - Full user workflows
- **Mocks & Helpers**: `/src/__mocks__/`, `/src/test-utils/`

### Technologies
- **Vitest**: Unit and integration testing (fast, ESM-native)
- **Testing Library**: Component testing (user-centric approach)
- **Playwright**: E2E testing (cross-browser support)
- **JSDOM**: DOM environment for unit tests

### Coverage Targets
- Unit Tests: 80%+ line coverage, 70%+ branch coverage
- Integration: Critical user flows covered
- E2E: Core functionality across browsers

### Key Test Files
- `src/__tests__/lib/utils/markdown.test.ts`: Wiki-link parsing, frontmatter
- `src/__tests__/components/SearchBar.test.tsx`: Search input, debouncing
- `src/__tests__/integration/search-flow.test.tsx`: API integration
- `tests/e2e/basic-navigation.spec.ts`: Page loading, graph display
- `tests/e2e/search-functionality.spec.ts`: Search workflows

## UI/UX Conventions
- Dark theme using Tailwind's slate color palette
- 12-column grid layout (graph: 8 cols, viewer: 4 cols)
- Category-based color coding for graph nodes
- Responsive design with client-side rendering