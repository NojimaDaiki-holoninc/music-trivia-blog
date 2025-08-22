'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ZettelNote } from '@/lib/types/ZettelNote';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Slider } from '@/components/ui/slider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { 
  Search, 
  Filter,
  X,
  ChevronDown,
  Hash,
  User,
  Music,
  Disc,
  Clock,
  Lightbulb,
  BookOpen,
  Star,
  Calendar,
  MapPin
} from 'lucide-react';
import { SearchResult } from '@/app/api/search/route';

interface AdvancedSearchProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onNoteSelect: (noteId: string) => void;
  allNotes: ZettelNote[];
}

interface SearchFilters {
  categories: string[];
  tags: string[];
  minConfidence: number;
  sourceQuality: string[];
  hasBacklinks: boolean | null;
  yearRange: { min?: number; max?: number };
}

const CATEGORY_ICONS = {
  artist: User,
  genre: Music,
  technology: Disc,
  history: Clock,
  theory: Lightbulb,
} as const;

const CATEGORY_COLORS = {
  artist: 'text-blue-400',
  genre: 'text-green-400',
  technology: 'text-purple-400',
  history: 'text-yellow-400',
  theory: 'text-pink-400',
} as const;

const MATCH_TYPE_ICONS = {
  title: BookOpen,
  content: Search,
  tag: Hash,
  artist: User,
  genre: Music,
} as const;

export const AdvancedSearch: React.FC<AdvancedSearchProps> = ({
  isOpen,
  onOpenChange,
  onNoteSelect,
  allNotes,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  
  const [filters, setFilters] = useState<SearchFilters>({
    categories: [],
    tags: [],
    minConfidence: 0,
    sourceQuality: [],
    hasBacklinks: null,
    yearRange: {},
  });

  // Load search history
  useEffect(() => {
    const saved = localStorage.getItem('advanced-search-history');
    if (saved) {
      try {
        setSearchHistory(JSON.parse(saved));
      } catch (error) {
        console.warn('Failed to load search history:', error);
      }
    }
  }, []);

  // Extract available filter options from all notes
  const filterOptions = useMemo(() => {
    const categories = Array.from(new Set(allNotes.map(note => note.category)));
    const tags = Array.from(new Set(allNotes.flatMap(note => note.tags)));
    const sourceQualities = Array.from(new Set(allNotes.map(note => note.metadata?.source_quality).filter(Boolean)));
    const years = allNotes
      .map(note => note.metadata?.year)
      .filter((year): year is number => typeof year === 'number');
    
    return {
      categories,
      tags: tags.sort(),
      sourceQualities,
      yearRange: {
        min: years.length ? Math.min(...years) : 1950,
        max: years.length ? Math.max(...years) : new Date().getFullYear(),
      },
    };
  }, [allNotes]);

  const saveSearchHistory = useCallback((searchQuery: string) => {
    if (!searchQuery.trim()) return;
    
    const updated = [searchQuery, ...searchHistory.filter(q => q !== searchQuery)].slice(0, 10);
    setSearchHistory(updated);
    localStorage.setItem('advanced-search-history', JSON.stringify(updated));
  }, [searchHistory]);

  const performSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const params = new URLSearchParams({
        q: searchQuery,
      });

      if (filters.categories.length > 0) {
        params.set('categories', filters.categories.join(','));
      }
      if (filters.tags.length > 0) {
        params.set('tags', filters.tags.join(','));
      }
      if (filters.minConfidence > 0) {
        params.set('minConfidence', filters.minConfidence.toString());
      }
      if (filters.sourceQuality.length > 0) {
        params.set('sourceQuality', filters.sourceQuality.join(','));
      }
      if (filters.hasBacklinks !== null) {
        params.set('hasBacklinks', filters.hasBacklinks.toString());
      }
      if (filters.yearRange.min) {
        params.set('minYear', filters.yearRange.min.toString());
      }
      if (filters.yearRange.max) {
        params.set('maxYear', filters.yearRange.max.toString());
      }

      const response = await fetch(`/api/search?${params.toString()}`);
      const data = await response.json();
      
      setResults(data.results || []);
      saveSearchHistory(searchQuery);
    } catch (error) {
      console.error('Search error:', error);
      setResults([]);
    } finally {
      setIsSearching(false);
    }
  }, [filters, saveSearchHistory]);

  // Debounced search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      performSearch(query);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [query, performSearch]);

  const clearFilters = () => {
    setFilters({
      categories: [],
      tags: [],
      minConfidence: 0,
      sourceQuality: [],
      hasBacklinks: null,
      yearRange: {},
    });
  };

  const activeFiltersCount = 
    filters.categories.length + 
    filters.tags.length + 
    (filters.minConfidence > 0 ? 1 : 0) +
    filters.sourceQuality.length +
    (filters.hasBacklinks !== null ? 1 : 0) +
    (filters.yearRange.min || filters.yearRange.max ? 1 : 0);

  const handleNoteSelect = (noteId: string) => {
    onNoteSelect(noteId);
    onOpenChange(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Advanced Search
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col h-full max-h-[calc(90vh-8rem)]">
          {/* Search Input */}
          <div className="space-y-4 pb-4 border-b">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search across titles, content, tags, artists..."
                className="pl-10 pr-4 h-12 text-base"
                autoFocus
              />
              {query && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setQuery('')}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 h-8 w-8 p-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>

            {/* Quick search history */}
            {searchHistory.length > 0 && !query && (
              <div className="flex flex-wrap gap-2">
                <span className="text-sm text-muted-foreground">Recent:</span>
                {searchHistory.slice(0, 5).map((historyQuery, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    size="sm"
                    onClick={() => setQuery(historyQuery)}
                    className="h-7 text-xs"
                  >
                    {historyQuery}
                  </Button>
                ))}
              </div>
            )}
          </div>

          {/* Filters */}
          <Collapsible open={isFiltersOpen} onOpenChange={setIsFiltersOpen}>
            <div className="flex items-center justify-between py-3 border-b">
              <CollapsibleTrigger asChild>
                <Button variant="ghost" className="flex items-center gap-2">
                  <Filter className="h-4 w-4" />
                  Filters
                  {activeFiltersCount > 0 && (
                    <Badge variant="secondary" className="ml-2">
                      {activeFiltersCount}
                    </Badge>
                  )}
                  <ChevronDown className="h-4 w-4 transition-transform data-[state=open]:rotate-180" />
                </Button>
              </CollapsibleTrigger>
              {activeFiltersCount > 0 && (
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  Clear all
                </Button>
              )}
            </div>

            <CollapsibleContent className="space-y-4 pt-4 pb-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Categories */}
                <div>
                  <label className="text-sm font-medium mb-2 block">カテゴリ</label>
                  <div className="space-y-2">
                    {filterOptions.categories.map((category) => (
                      <div key={category} className="flex items-center space-x-2">
                        <Checkbox
                          id={`category-${category}`}
                          checked={filters.categories.includes(category)}
                          onCheckedChange={(checked) => {
                            setFilters(prev => ({
                              ...prev,
                              categories: checked
                                ? [...prev.categories, category]
                                : prev.categories.filter(c => c !== category)
                            }));
                          }}
                        />
                        <label htmlFor={`category-${category}`} className="text-sm">
                          {category === 'artist' ? 'アーティスト' : 
                           category === 'genre' ? 'ジャンル' :
                           category === 'technology' ? 'テクノロジー' :
                           category === 'history' ? '歴史' :
                           category === 'theory' ? '理論' : category}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Confidence */}
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    最小信頼度: {filters.minConfidence.toFixed(1)}
                  </label>
                  <Slider
                    value={[filters.minConfidence]}
                    onValueChange={([value]) => setFilters(prev => ({ ...prev, minConfidence: value }))}
                    max={1}
                    min={0}
                    step={0.1}
                    className="w-full"
                  />
                </div>

                {/* Year Range */}
                <div className="md:col-span-2">
                  <label className="text-sm font-medium mb-2 block">
                    年代範囲: {filters.yearRange.min || filterOptions.yearRange.min} - {filters.yearRange.max || filterOptions.yearRange.max}
                  </label>
                  <Slider
                    value={[filters.yearRange.min || filterOptions.yearRange.min, filters.yearRange.max || filterOptions.yearRange.max]}
                    onValueChange={([min, max]) => setFilters(prev => ({ 
                      ...prev, 
                      yearRange: { min: min === filterOptions.yearRange.min ? undefined : min, max: max === filterOptions.yearRange.max ? undefined : max }
                    }))}
                    max={filterOptions.yearRange.max}
                    min={filterOptions.yearRange.min}
                    step={1}
                    className="w-full"
                  />
                </div>

                {/* Source Quality */}
                <div>
                  <label className="text-sm font-medium mb-2 block">ソース品質</label>
                  {['high', 'medium', 'low'].map((quality) => (
                    <div key={quality} className="flex items-center space-x-2">
                      <Checkbox
                        id={`quality-${quality}`}
                        checked={filters.sourceQuality.includes(quality)}
                        onCheckedChange={(checked) => {
                          setFilters(prev => ({
                            ...prev,
                            sourceQuality: checked
                              ? [...prev.sourceQuality, quality]
                              : prev.sourceQuality.filter(q => q !== quality)
                          }));
                        }}
                      />
                      <label htmlFor={`quality-${quality}`} className="text-sm">
                        {quality === 'high' ? '高' : quality === 'medium' ? '中' : '低'}
                      </label>
                    </div>
                  ))}
                </div>

                {/* Has Backlinks */}
                <div>
                  <label className="text-sm font-medium mb-2 block">バックリンク</label>
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="has-backlinks-any"
                        checked={filters.hasBacklinks === null}
                        onCheckedChange={(checked) => {
                          if (checked) setFilters(prev => ({ ...prev, hasBacklinks: null }));
                        }}
                      />
                      <label htmlFor="has-backlinks-any" className="text-sm">すべて</label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="has-backlinks-yes"
                        checked={filters.hasBacklinks === true}
                        onCheckedChange={(checked) => {
                          if (checked) setFilters(prev => ({ ...prev, hasBacklinks: true }));
                        }}
                      />
                      <label htmlFor="has-backlinks-yes" className="text-sm">バックリンクあり</label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="has-backlinks-no"
                        checked={filters.hasBacklinks === false}
                        onCheckedChange={(checked) => {
                          if (checked) setFilters(prev => ({ ...prev, hasBacklinks: false }));
                        }}
                      />
                      <label htmlFor="has-backlinks-no" className="text-sm">バックリンクなし</label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Popular tags */}
              <div>
                <label className="text-sm font-medium mb-2 block">Popular Tags</label>
                <div className="flex flex-wrap gap-2">
                  {filterOptions.tags.slice(0, 15).map((tag) => (
                    <Badge
                      key={tag}
                      variant={filters.tags.includes(tag) ? "default" : "secondary"}
                      className="cursor-pointer transition-colors"
                      onClick={() => {
                        setFilters(prev => ({
                          ...prev,
                          tags: prev.tags.includes(tag)
                            ? prev.tags.filter(t => t !== tag)
                            : [...prev.tags, tag]
                        }));
                      }}
                    >
                      <Hash className="h-3 w-3 mr-1" />
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Results */}
          <div className="flex-1 overflow-auto">
            {isSearching && (
              <div className="flex items-center justify-center py-8">
                <div className="text-sm text-muted-foreground">Searching...</div>
              </div>
            )}

            {!isSearching && query && results.length === 0 && (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Search className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-sm text-muted-foreground">No results found for "{query}"</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Try adjusting your search terms or filters
                </p>
              </div>
            )}

            {!isSearching && results.length > 0 && (
              <div className="py-4 space-y-3">
                {results.map((result) => {
                  const IconComponent = CATEGORY_ICONS[result.category as keyof typeof CATEGORY_ICONS] || BookOpen;
                  return (
                    <div
                      key={result.id}
                      onClick={() => handleNoteSelect(result.id)}
                      className="p-4 border rounded-lg hover:bg-accent/50 cursor-pointer transition-colors"
                    >
                      <div className="flex items-start gap-3">
                        <IconComponent className={`h-5 w-5 mt-1 ${CATEGORY_COLORS[result.category as keyof typeof CATEGORY_COLORS] || 'text-muted-foreground'}`} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-medium truncate">{result.title}</h3>
                            <Badge variant="outline" className="text-xs">
                              {result.category}
                            </Badge>
                            <div className="flex items-center gap-1">
                              <Star className="h-3 w-3 text-yellow-500" />
                              <span className="text-xs">{result.score.toFixed(1)}</span>
                            </div>
                          </div>
                          
                          {result.title_en && result.title_en !== result.title && (
                            <p className="text-sm text-muted-foreground mb-2">{result.title_en}</p>
                          )}

                          <div className="space-y-2">
                            {result.matches.slice(0, 3).map((match, index) => {
                              const MatchIcon = MATCH_TYPE_ICONS[match.type] || Search;
                              return (
                                <div key={index} className="flex items-start gap-2 text-xs">
                                  <MatchIcon className="h-3 w-3 mt-0.5 text-muted-foreground" />
                                  <div className="flex-1">
                                    <span className="text-muted-foreground capitalize">{match.type}:</span>
                                    {match.context ? (
                                      <p className="text-foreground mt-1">{match.context}</p>
                                    ) : (
                                      <span className="text-foreground ml-1">{match.text}</span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          {result.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-3">
                              {result.tags.slice(0, 4).map((tag) => (
                                <Badge key={tag} variant="secondary" className="text-xs">
                                  <Hash className="h-2 w-2 mr-1" />
                                  {tag}
                                </Badge>
                              ))}
                              {result.tags.length > 4 && (
                                <Badge variant="secondary" className="text-xs">
                                  +{result.tags.length - 4}
                                </Badge>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};