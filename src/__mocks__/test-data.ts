import type { ZettelNote, GraphData } from '@/lib/types/ZettelNote'

export const mockNote1: ZettelNote = {
  id: 'test-note-1',
  title: 'Brian Eno and Ambient Music',
  title_en: 'Brian Eno and Ambient Music',
  content: `# Brian Eno and Ambient Music

Brian Eno is widely regarded as the pioneer of ambient music. His approach to sound design emphasizes atmosphere over traditional song structure.

## Key Innovations
- Introduced the term "ambient music"
- Used generative processes in composition
- Emphasized environmental sound design

See also: [[test-note-2|Musique Concrète]], [[test-note-3|Kraftwerk Minimalism]]`,
  tags: ['ambient', 'electronic', 'generative'],
  category: 'artist',
  links: ['test-note-2', 'test-note-3'],
  backlinks: [],
  metadata: {
    artists: ['Brian Eno'],
    year: 1978,
    genre: ['ambient', 'electronic'],
    location: 'UK',
    movements: ['ambient'],
    instruments: ['synthesizer', 'tape'],
    labels: [],
    confidence: 0.9,
    source_quality: 'high',
  },
  sources: [
    {
      url: 'https://example.com/brian-eno',
      title: 'Brian Eno Biography',
      credibility: 'high',
    },
  ],
  created: new Date('2024-01-01'),
  updated: new Date('2024-01-01'),
}

export const mockNote2: ZettelNote = {
  id: 'test-note-2',
  title: 'Musique Concrète',
  title_en: 'Concrete Music',
  content: `# Musique Concrète

Musique concrète is a form of electroacoustic music that utilizes acousmatic sound as a compositional resource.

## Characteristics
- Uses recorded sounds as raw material
- Developed by Pierre Schaeffer in 1940s
- Influenced modern electronic music

Related: [[test-note-1|Brian Eno]]`,
  tags: ['experimental', 'electroacoustic', 'french'],
  category: 'genre',
  links: ['test-note-1'],
  backlinks: ['test-note-1'],
  metadata: {
    artists: ['Pierre Schaeffer'],
    year: 1948,
    genre: ['experimental', 'electroacoustic'],
    location: 'France',
    movements: ['musique concrète'],
    instruments: ['tape recorder', 'turntable'],
    labels: [],
    confidence: 0.8,
    source_quality: 'medium',
  },
  sources: [],
  created: new Date('2024-01-02'),
  updated: new Date('2024-01-02'),
}

export const mockNote3: ZettelNote = {
  id: 'test-note-3',
  title: 'Kraftwerk and Electronic Minimalism',
  title_en: 'Kraftwerk and Electronic Minimalism',
  content: `# Kraftwerk and Electronic Minimalism

Kraftwerk pioneered the use of electronic instruments in popular music, creating a minimalist aesthetic.

## Impact
- Influenced hip-hop, techno, and synth-pop
- Introduced robot aesthetics to music
- Used repetitive electronic rhythms

Connected to: [[test-note-1|Brian Eno]]`,
  tags: ['electronic', 'minimalism', 'german'],
  category: 'artist',
  links: ['test-note-1'],
  backlinks: ['test-note-1'],
  metadata: {
    artists: ['Kraftwerk', 'Ralf Hütter', 'Florian Schneider'],
    year: 1970,
    genre: ['electronic', 'krautrock'],
    location: 'Germany',
    movements: ['krautrock', 'electronic'],
    instruments: ['synthesizer', 'drum machine', 'vocoder'],
    labels: ['Kling Klang'],
    confidence: 0.85,
    source_quality: 'high',
  },
  sources: [],
  created: new Date('2024-01-03'),
  updated: new Date('2024-01-03'),
}

export const mockNotes: ZettelNote[] = [mockNote1, mockNote2, mockNote3]

export const mockGraphData: GraphData = {
  nodes: [
    {
      id: 'test-note-1',
      title: 'Brian Eno and Ambient Music',
      category: 'artist',
      type: 'artist',
      size: 8,
      tags: ['ambient', 'electronic', 'generative'],
      year: 1978,
    },
    {
      id: 'test-note-2',
      title: 'Musique Concrète',
      category: 'genre',
      type: 'movement',
      size: 7,
      tags: ['experimental', 'electroacoustic', 'french'],
      year: 1948,
    },
    {
      id: 'test-note-3',
      title: 'Kraftwerk and Electronic Minimalism',
      category: 'artist',
      type: 'artist',
      size: 7,
      tags: ['electronic', 'minimalism', 'german'],
      year: 1970,
    },
  ],
  edges: [
    { source: 'test-note-1', target: 'test-note-2', kind: 'reference' },
    { source: 'test-note-1', target: 'test-note-3', kind: 'reference' },
    { source: 'test-note-3', target: 'test-note-1', kind: 'reference' },
  ],
}

export const mockSearchResults = [
  {
    ...mockNote1,
    score: 0.95,
    matches: [
      {
        type: 'title' as const,
        text: 'Brian Eno and Ambient Music',
      },
      {
        type: 'tag' as const,
        text: 'ambient',
      },
    ],
  },
  {
    ...mockNote2,
    score: 0.7,
    matches: [
      {
        type: 'content' as const,
        text: 'electroacoustic music',
        context: '...utilizes acousmatic sound as a compositional resource...',
      },
    ],
  },
]