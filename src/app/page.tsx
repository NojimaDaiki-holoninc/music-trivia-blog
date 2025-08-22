"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import GraphView from '@/components/GraphView/GraphView';
import NoteViewer from '@/components/NoteViewer/NoteViewer';
import { Header } from '@/components/Header/Header';
import { LoadingState } from '@/components/LoadingState/LoadingState';
import { ResizableLayout } from '@/components/ResizableLayout/ResizableLayout';
import type { GraphData, GraphNode, GraphNodeType, ZettelNote } from '@/lib/types/ZettelNote';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function Home() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [notes, setNotes] = useState<ZettelNote[]>([]);
  const [selected, setSelected] = useState<ZettelNote | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [readerMode, setReaderMode] = useState(false);
  const [showLeftPanel, setShowLeftPanel] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<typeof notes>([]);
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const hasRestoredRef = useRef(false);

  useEffect(() => {
    setIsLoading(true);
    fetch('/api/notes')
      .then((r) => r.json())
      .then((data) => {
        setNotes(data.notes ?? []);
        setError(null);
      })
      .catch((err) => {
        console.error('Failed to fetch notes:', err);
        setError('Failed to load notes. Please try again.');
        setNotes([]);
      })
      .finally(() => setIsLoading(false));
  }, []);

  // Restore UI state after notes load (once)
  useEffect(() => {
    if (hasRestoredRef.current) return;
    if (notes.length === 0) return;

    try {
      // Check URL first, then localStorage
      const urlNoteId = searchParams.get('note');
      const savedReader = localStorage.getItem('ui.readerMode');
      const savedSelected = localStorage.getItem('ui.selectedNodeId');
      
      if (savedReader !== null) setReaderMode(JSON.parse(savedReader));

      // Prioritize URL parameter
      const noteId = urlNoteId || savedSelected;
      if (noteId) {
        const note = notes.find(n => n.id === noteId);
        if (note) {
          setSelectedNodeId(noteId);
          setSelected(note);
          // Update URL if it came from localStorage
          if (!urlNoteId && noteId) {
            const newUrl = new URL(window.location.href);
            newUrl.searchParams.set('note', noteId);
            router.replace(newUrl.pathname + newUrl.search, { scroll: false });
          }
        }
      }
    } catch {}
    hasRestoredRef.current = true;
  }, [notes, searchParams, router]);

  // Persist UI state changes
  useEffect(() => {
    try {
      localStorage.setItem('ui.readerMode', JSON.stringify(readerMode));
    } catch {}
  }, [readerMode]);
  useEffect(() => {
    try {
      if (selectedNodeId) {
        localStorage.setItem('ui.selectedNodeId', selectedNodeId);
      }
    } catch {}
  }, [selectedNodeId]);

  const graph: GraphData = useMemo(() => {
    let filtered = notes;
    
    // Apply category filter
    if (categoryFilter) {
      filtered = notes.filter(note => note.category === categoryFilter);
    }
    
    // Apply search results filter
    if (searchResults.length > 0 && searchQuery) {
      filtered = searchResults;
    }

    const nodes: GraphNode[] = filtered.map((n) => {
      // 動的なノードタイプの決定
      let nodeType: GraphNodeType = 'generic';
      
      // タグベースでの判定
      const tags = (n.tags || []).map(t => t.toLowerCase());
      
      if (n.category === 'artist' || n.metadata.artists?.length > 0) {
        nodeType = 'artist';
      } else if (tags.includes('album') || tags.includes('アルバム')) {
        nodeType = 'album';
      } else if (tags.includes('song') || tags.includes('track') || tags.includes('楽曲')) {
        nodeType = 'track';
      } else if (tags.includes('movement') || n.metadata.movements?.length > 0) {
        nodeType = 'movement';
      } else if (n.category === 'technology') {
        nodeType = 'technology';
      } else if (n.category === 'theory') {
        nodeType = 'theory';
      } else if (tags.some(t => ['era', 'period', '時代', 'invasion'].includes(t))) {
        nodeType = 'era';
      } else if (tags.some(t => ['event', 'festival', 'concert', 'イベント'].includes(t))) {
        nodeType = 'event';
      }
      
      return {
        id: n.id,
        title: n.title,
        category: n.category,
        type: nodeType,
        size: Math.max(6, (n.backlinks?.length ?? 0) + 6),
        tags: n.tags,
        year: typeof n.metadata.year === 'number' ? n.metadata.year : undefined,
      };
    });
    const edges = filtered.flatMap((n) =>
      n.links
        .filter((l) => filtered.some((x) => x.id === l))
        .map((l) => {
          const targetNote = filtered.find(x => x.id === l);
          
          // エッジタイプの動的決定
          let edgeKind: 'reference' | 'influence' | 'chronology' | 'genre' = 'reference';
          
          // 時系列関係の判定
          const sourceYear = typeof n.metadata.year === 'number' ? n.metadata.year : 
                           (n.metadata.year && typeof n.metadata.year === 'object' ? n.metadata.year.start : null);
          const targetYear = targetNote && typeof targetNote.metadata.year === 'number' ? targetNote.metadata.year : 
                            (targetNote?.metadata.year && typeof targetNote.metadata.year === 'object' ? targetNote.metadata.year.start : null);
          
          if (sourceYear && targetYear && Math.abs(sourceYear - targetYear) <= 5) {
            edgeKind = 'chronology';
          }
          
          // ジャンル関係の判定
          const sourceGenres = n.metadata.genre || [];
          const targetGenres = targetNote?.metadata.genre || [];
          if (sourceGenres.some(g => targetGenres.includes(g))) {
            edgeKind = 'genre';
          }
          
          // 影響関係の判定、アーティストからムーブメントへ
          const sourceType = nodes.find(node => node.id === n.id)?.type;
          const targetType = nodes.find(node => node.id === l)?.type;
          if ((sourceType === 'artist' && targetType === 'movement') || 
              (sourceType === 'movement' && targetType === 'artist') ||
              (sourceType === 'artist' && targetType === 'artist')) {
            edgeKind = 'influence';
          }
          
          return {
            source: n.id, 
            target: l, 
            kind: edgeKind,
            weight: edgeKind === 'influence' ? 2 : 1
          };
        })
    );
    return { nodes, edges };
  }, [notes, categoryFilter, searchResults, searchQuery]);

  const handleNodeSelect = (nodeId: string) => {
    setSelectedNodeId(nodeId);
    const note = notes.find(n => n.id === nodeId);
    setSelected(note || null);
    
    // Update URL
    const newUrl = new URL(window.location.href);
    if (nodeId) {
      newUrl.searchParams.set('note', nodeId);
    } else {
      newUrl.searchParams.delete('note');
    }
    router.replace(newUrl.pathname + newUrl.search, { scroll: false });
  };

  const handleSearch = useCallback(async (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setSearchResults([]);
      setCategoryFilter(null);
      return;
    }

    try {
      const params = new URLSearchParams({ q: query });
      const response = await fetch(`/api/search?${params.toString()}`);
      const data = await response.json();
      setSearchResults(data.results || []);
      setCategoryFilter(null);
    } catch (error) {
      console.error('Search error:', error);
      setSearchResults([]);
    }
  }, []);

  const handleCategoryFilter = useCallback((category: string) => {
    setCategoryFilter(prev => prev === category ? null : category);
    setSearchQuery('');
    setSearchResults([]);
  }, []);

  // Calculate statistics for the layout
  const stats = useMemo(() => {
    const categories = notes.reduce((acc, note) => {
      acc[note.category] = (acc[note.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalNotes: notes.length,
      totalLinks: notes.reduce((acc, note) => acc + note.links.length, 0),
      categories,
      selectedNote: selected ? {
        title: selected.title,
        title_en: selected.title_en,
      } : undefined,
    };
  }, [notes, selected]);
  
  if (isLoading) {
    return (
      <div className="flex h-screen w-full">
        <Header notes={[]} onNodeSelect={() => {}} onSearch={() => {}} />
        <div className="flex-1 flex items-center justify-center">
          <LoadingState type="notes" message="Loading your music knowledge base..." />
        </div>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="flex h-screen w-full flex-col">
        <Header notes={[]} onNodeSelect={() => {}} onSearch={() => {}} />
        <div className="flex-1 flex items-center justify-center p-6">
          <Card className="max-w-md w-full p-6 text-center">
            <div className="text-destructive mb-4">
              <svg className="w-16 h-16 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold mb-2">Error Loading Notes</h2>
            <p className="text-muted-foreground mb-4">{error}</p>
            <Button onClick={() => window.location.reload()}>
              Try Again
            </Button>
          </Card>
        </div>
      </div>
    );
  }
  
  if (notes.length === 0) {
    return (
      <div className="flex h-screen w-full flex-col">
        <Header notes={[]} onNodeSelect={() => {}} onSearch={() => {}} />
        <div className="flex-1 flex items-center justify-center p-6">
          <Card className="max-w-md w-full p-6 text-center">
            <h2 className="text-2xl font-semibold mb-2">No Notes Found</h2>
            <p className="text-muted-foreground">Start by searching for music trivia to explore connections.</p>
          </Card>
        </div>
      </div>
    );
  }

  if (readerMode) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header notes={notes} onNodeSelect={handleNodeSelect} onSearch={handleSearch} />
        <main className="flex-1 flex justify-center p-6">
          <Card className="w-full max-w-4xl h-full flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div className="text-sm text-muted-foreground truncate">
                {selected ? (
                  <>
                    <span className="hidden sm:inline">All Notes</span>
                    <span className="mx-2 hidden sm:inline">/</span>
                    <span className="font-medium text-foreground">{selected.title}</span>
                  </>
                ) : (
                  'Reader Mode'
                )}
              </div>
              <Button size="sm" variant="outline" onClick={() => setReaderMode(false)}>
                Exit Reader Mode
              </Button>
            </div>
            <div className="flex-1 min-h-0">
              <NoteViewer note={selected} notes={notes} />
            </div>
          </Card>
          
          {/* Floating Exit (mobile friendly) */}
          <div className="absolute top-4 right-4 sm:hidden">
            <Button size="sm" variant="outline" onClick={() => setReaderMode(false)}>
              Exit
            </Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header notes={notes} onNodeSelect={handleNodeSelect} onSearch={handleSearch} />
      
      <main className="flex-1 overflow-hidden">
        <ResizableLayout
          showLeftPanel={showLeftPanel && !readerMode}
          onToggleLeftPanel={() => setShowLeftPanel(prev => !prev)}
          onCategoryFilter={handleCategoryFilter}
          categoryFilter={categoryFilter}
          stats={stats}
          leftPanel={
            <div className="space-y-4">
              {/* Reader Mode Toggle */}
              <div className="pt-4 border-t border-border">
                <Button
                  variant={readerMode ? "default" : "outline"}
                  onClick={() => setReaderMode(prev => !prev)}
                  className="w-full"
                >
                  <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6l7 2v10l-7-2-7 2V6l7-2z" />
                  </svg>
                  Reader Mode
                </Button>
              </div>
            </div>
          }
          centerPanel={
            <Card className="h-full overflow-hidden">
              <GraphView
                graph={graph}
                onSelectNode={(node) => node ? handleNodeSelect(node.id) : setSelectedNodeId(null)}
                selectedNodeId={selectedNodeId}
              />
            </Card>
          }
          rightPanel={<NoteViewer note={selected} notes={notes} />}
        />
      </main>
    </div>
  );
}
