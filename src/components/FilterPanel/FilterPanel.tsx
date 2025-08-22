'use client';

import React, { useState, useMemo } from 'react';
import { ZettelNote } from '@/lib/types/ZettelNote';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Card } from '@/components/ui/card';
import { ChevronDown } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

interface FilterPanelProps {
  notes: ZettelNote[];
  onFiltersChange: (filters: FilterState) => void;
}

export interface FilterState {
  categories: string[];
  tags: string[];
  yearRange: [number, number] | null;
  edgeTypes: string[];
}

const EDGE_TYPES = [
  { id: 'reference', label: 'Reference', color: 'text-blue-400' },
  { id: 'influence', label: 'Influence', color: 'text-purple-400' },
  { id: 'chronology', label: 'Chronology', color: 'text-yellow-400' },
  { id: 'genre', label: 'Genre', color: 'text-green-400' },
];

const CATEGORIES = [
  { id: 'artist', label: 'Artist', color: 'category-artist' },
  { id: 'genre', label: 'Genre', color: 'category-genre' },
  { id: 'technology', label: 'Technology', color: 'category-technology' },
  { id: 'history', label: 'History', color: 'category-history' },
  { id: 'theory', label: 'Theory', color: 'category-theory' },
];

export const FilterPanel: React.FC<FilterPanelProps> = ({ notes, onFiltersChange }) => {
  const [filters, setFilters] = useState<FilterState>({
    categories: CATEGORIES.map(c => c.id),
    tags: [],
    yearRange: null,
    edgeTypes: EDGE_TYPES.map(e => e.id),
  });

  const [expandedSections, setExpandedSections] = useState({
    categories: true,
    edges: true,
    timeline: false,
    tags: false,
  });

  // タグ集計
  const tagCloud = useMemo(() => {
    const tagCounts: Record<string, number> = {};
    notes.forEach(note => {
      note.tags.forEach(tag => {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      });
    });
    return Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20);
  }, [notes]);

  // 年代範囲
  const yearRange = useMemo(() => {
    const years = notes
      .map(n => typeof n.metadata.year === 'number' ? n.metadata.year : undefined)
      .filter((y): y is number => y !== undefined && y !== null);
    if (years.length === 0) return null;
    return [Math.min(...years), Math.max(...years)];
  }, [notes]);

  const toggleCategory = (categoryId: string) => {
    const newCategories = filters.categories.includes(categoryId)
      ? filters.categories.filter(c => c !== categoryId)
      : [...filters.categories, categoryId];
    const newFilters = { ...filters, categories: newCategories };
    setFilters(newFilters);
    onFiltersChange(newFilters);
  };

  const toggleEdgeType = (edgeId: string) => {
    const newEdgeTypes = filters.edgeTypes.includes(edgeId)
      ? filters.edgeTypes.filter(e => e !== edgeId)
      : [...filters.edgeTypes, edgeId];
    const newFilters = { ...filters, edgeTypes: newEdgeTypes };
    setFilters(newFilters);
    onFiltersChange(newFilters);
  };

  const toggleTag = (tag: string) => {
    const newTags = filters.tags.includes(tag)
      ? filters.tags.filter(t => t !== tag)
      : [...filters.tags, tag];
    const newFilters = { ...filters, tags: newTags };
    setFilters(newFilters);
    onFiltersChange(newFilters);
  };

  const handleYearRangeChange = (range: [number, number] | null) => {
    const newFilters = { ...filters, yearRange: range };
    setFilters(newFilters);
    onFiltersChange(newFilters);
  };

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  return (
    <Card className="w-64 h-full bg-background/95 backdrop-blur-sm border-border">
      <ScrollArea className="h-full p-4">
        <h2 className="text-lg font-semibold mb-4">Filters</h2>

      {/* カテゴリフィルタ */}
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={() => toggleSection('categories')}
          className="flex items-center justify-between w-full text-sm font-medium mb-3 p-0 h-auto hover:bg-transparent hover:text-primary-400"
        >
          <span>Categories</span>
          <ChevronDown className={`h-4 w-4 transition-transform ${expandedSections.categories ? 'rotate-180' : ''}`} />
        </Button>
        {expandedSections.categories && (
          <div className="space-y-2 animate-in">
            {CATEGORIES.map(category => (
              <label
                key={category.id}
                className="flex items-center gap-2 cursor-pointer hover:bg-white/5 p-2 rounded-lg transition-colors"
              >
                <Checkbox
                  id={category.id}
                  checked={filters.categories.includes(category.id)}
                  onCheckedChange={() => toggleCategory(category.id)}
                  className="border-white/20"
                />
                <Badge variant="secondary" className={`badge-${category.color} text-xs`}>
                  {category.label}
                </Badge>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* エッジタイプフィルタ */}
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={() => toggleSection('edges')}
          className="flex items-center justify-between w-full text-sm font-medium mb-3 p-0 h-auto hover:bg-transparent hover:text-primary-400"
        >
          <span>Edge Types</span>
          <ChevronDown className={`h-4 w-4 transition-transform ${expandedSections.edges ? 'rotate-180' : ''}`} />
        </Button>
        {expandedSections.edges && (
          <div className="space-y-2 animate-in">
            {EDGE_TYPES.map(edge => (
              <label
                key={edge.id}
                className="flex items-center gap-2 cursor-pointer hover:bg-white/5 p-2 rounded-lg transition-colors"
              >
                <Checkbox
                  id={edge.id}
                  checked={filters.edgeTypes.includes(edge.id)}
                  onCheckedChange={() => toggleEdgeType(edge.id)}
                  className="border-white/20"
                />
                <span className={`text-xs ${edge.color}`}>
                  {edge.label}
                </span>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* タイムラインスライダー */}
      {yearRange && (
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={() => toggleSection('timeline')}
            className="flex items-center justify-between w-full text-sm font-medium mb-3 p-0 h-auto hover:bg-transparent hover:text-primary-400"
          >
            <span>Timeline</span>
            <ChevronDown className={`h-4 w-4 transition-transform ${expandedSections.timeline ? 'rotate-180' : ''}`} />
          </Button>
          {expandedSections.timeline && (
            <div className="animate-in">
              <div className="text-xs text-text-secondary mb-2">
                {filters.yearRange ? `${filters.yearRange[0]} - ${filters.yearRange[1]}` : `${yearRange[0]} - ${yearRange[1]}`}
              </div>
              <div className="px-2">
                <input
                  type="range"
                  min={yearRange[0]}
                  max={yearRange[1]}
                  value={filters.yearRange?.[0] || yearRange[0]}
                  onChange={(e) => {
                    const min = parseInt(e.target.value);
                    const max = filters.yearRange?.[1] || yearRange[1];
                    handleYearRangeChange([min, Math.max(min, max)]);
                  }}
                  className="w-full"
                />
                <input
                  type="range"
                  min={yearRange[0]}
                  max={yearRange[1]}
                  value={filters.yearRange?.[1] || yearRange[1]}
                  onChange={(e) => {
                    const max = parseInt(e.target.value);
                    const min = filters.yearRange?.[0] || yearRange[0];
                    handleYearRangeChange([Math.min(min, max), max]);
                  }}
                  className="w-full"
                />
              </div>
              <Button
                variant="link"
                onClick={() => handleYearRangeChange(null)}
                className="text-xs text-primary-400 hover:text-primary-300 mt-2 p-0 h-auto"
              >
                Reset
              </Button>
            </div>
          )}
        </div>
      )}

      {/* タグクラウド */}
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={() => toggleSection('tags')}
          className="flex items-center justify-between w-full text-sm font-medium mb-3 p-0 h-auto hover:bg-transparent hover:text-primary-400"
        >
          <span>Tags</span>
          <ChevronDown className={`h-4 w-4 transition-transform ${expandedSections.tags ? 'rotate-180' : ''}`} />
        </Button>
        {expandedSections.tags && (
          <div className="flex flex-wrap gap-2 animate-in">
            {tagCloud.map(([tag, count]) => (
              <Button
                key={tag}
                variant={filters.tags.includes(tag) ? "default" : "secondary"}
                size="sm"
                onClick={() => toggleTag(tag)}
                className={`text-xs px-2 py-1 h-auto rounded-full transition-all ${
                  filters.tags.includes(tag)
                    ? 'bg-primary-500/20 text-primary-400 border border-primary-500/30 hover:bg-primary-500/30'
                    : 'bg-white/5 text-text-secondary hover:bg-white/10'
                }`}
                style={{
                  fontSize: `${Math.min(0.75 + (count / 10), 1)}rem`,
                }}
              >
                {tag}
              </Button>
            ))}
          </div>
        )}
      </div>

      {/* リセットボタン */}
      {(filters.categories.length < CATEGORIES.length ||
        filters.edgeTypes.length < EDGE_TYPES.length ||
        filters.tags.length > 0 ||
        filters.yearRange !== null) && (
        <Button
          variant="secondary"
          onClick={() => {
            const newFilters = {
              categories: CATEGORIES.map(c => c.id),
              tags: [],
              yearRange: null,
              edgeTypes: EDGE_TYPES.map(e => e.id),
            };
            setFilters(newFilters);
            onFiltersChange(newFilters);
          }}
          className="w-full text-sm"
        >
          Reset All Filters
        </Button>
      )}
      </ScrollArea>
    </Card>
  );
};