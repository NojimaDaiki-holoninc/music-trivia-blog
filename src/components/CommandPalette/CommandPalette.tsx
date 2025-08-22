'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ZettelNote } from '@/lib/types/ZettelNote';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import { Badge } from '@/components/ui/badge';
import { 
  Search, 
  Hash, 
  User, 
  Music, 
  Disc,
  BookOpen,
  Clock,
  Lightbulb
} from 'lucide-react';

interface CommandPaletteProps {
  notes: ZettelNote[];
  onNoteSelect: (noteId: string) => void;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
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

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  notes,
  onNoteSelect,
  isOpen,
  onOpenChange,
}) => {
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  // Load recent searches from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('music-trivia-recent-searches');
    if (saved) {
      try {
        setRecentSearches(JSON.parse(saved));
      } catch (error) {
        console.warn('Failed to load recent searches:', error);
      }
    }
  }, []);

  const addToRecentSearches = useCallback((search: string) => {
    const updated = [search, ...recentSearches.filter(s => s !== search)].slice(0, 5);
    setRecentSearches(updated);
    localStorage.setItem('music-trivia-recent-searches', JSON.stringify(updated));
  }, [recentSearches]);

  const handleSelect = useCallback((noteId: string, title?: string) => {
    onNoteSelect(noteId);
    onOpenChange(false);
    if (title) {
      addToRecentSearches(title);
    }
  }, [onNoteSelect, onOpenChange, addToRecentSearches]);

  // Group notes by category
  const notesByCategory = notes.reduce((acc, note) => {
    if (!acc[note.category]) {
      acc[note.category] = [];
    }
    acc[note.category].push(note);
    return acc;
  }, {} as Record<string, ZettelNote[]>);

  // Get recent notes (sorted by updated date)
  const recentNotes = notes
    .sort((a, b) => new Date(b.updated).getTime() - new Date(a.updated).getTime())
    .slice(0, 5);

  // Get popular tags (most used tags)
  const tagCounts = notes.reduce((acc, note) => {
    note.tags.forEach(tag => {
      acc[tag] = (acc[tag] || 0) + 1;
    });
    return acc;
  }, {} as Record<string, number>);

  const popularTags = Object.entries(tagCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 8)
    .map(([tag]) => tag);

  return (
    <CommandDialog open={isOpen} onOpenChange={onOpenChange}>
      <CommandInput 
        placeholder="Search notes, tags, artists..." 
        className="border-0 focus:ring-0 text-base"
      />
      <CommandList className="max-h-[400px]">
        <CommandEmpty>
          <div className="flex flex-col items-center py-6 text-center">
            <Search className="h-8 w-8 text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">No notes found</p>
            <p className="text-xs text-muted-foreground mt-1">
              Try searching for artists, genres, or technical terms
            </p>
          </div>
        </CommandEmpty>

        {/* Recent Searches */}
        {recentSearches.length > 0 && (
          <>
            <CommandGroup heading="Recent Searches">
              {recentSearches.map((search, index) => (
                <CommandItem
                  key={index}
                  value={search}
                  onSelect={() => {
                    // Re-execute search with this term
                    const matchedNotes = notes.filter(note =>
                      note.title.toLowerCase().includes(search.toLowerCase()) ||
                      note.tags.some(tag => tag.toLowerCase().includes(search.toLowerCase()))
                    );
                    if (matchedNotes.length > 0) {
                      handleSelect(matchedNotes[0].id, search);
                    }
                  }}
                  className="flex items-center gap-3 cursor-pointer"
                >
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span>{search}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        {/* Recent Notes */}
        {recentNotes.length > 0 && (
          <>
            <CommandGroup heading="Recent Notes">
              {recentNotes.map((note) => {
                const IconComponent = CATEGORY_ICONS[note.category as keyof typeof CATEGORY_ICONS] || BookOpen;
                return (
                  <CommandItem
                    key={note.id}
                    value={`${note.title} ${note.title_en || ''} ${note.tags.join(' ')}`}
                    onSelect={() => handleSelect(note.id, note.title)}
                    className="flex items-start gap-3 py-3"
                  >
                    <IconComponent className={`h-4 w-4 mt-0.5 ${CATEGORY_COLORS[note.category as keyof typeof CATEGORY_COLORS] || 'text-muted-foreground'}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium truncate">{note.title}</span>
                        <Badge variant="secondary" className="text-xs">
                          {note.category}
                        </Badge>
                      </div>
                      {note.title_en && note.title_en !== note.title && (
                        <p className="text-xs text-muted-foreground mt-1 truncate">
                          {note.title_en}
                        </p>
                      )}
                      {note.tags.length > 0 && (
                        <div className="flex items-center gap-1 mt-1">
                          {note.tags.slice(0, 3).map((tag) => (
                            <span key={tag} className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                              <Hash className="h-3 w-3" />
                              {tag}
                            </span>
                          ))}
                          {note.tags.length > 3 && (
                            <span className="text-xs text-muted-foreground">
                              +{note.tags.length - 3}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </CommandItem>
                );
              })}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        {/* Notes by Category */}
        {Object.entries(notesByCategory).map(([category, categoryNotes]) => {
          const IconComponent = CATEGORY_ICONS[category as keyof typeof CATEGORY_ICONS] || BookOpen;
          return (
            <CommandGroup key={category} heading={`${category.charAt(0).toUpperCase() + category.slice(1)} Notes`}>
              {categoryNotes.slice(0, 5).map((note) => (
                <CommandItem
                  key={note.id}
                  value={`${note.title} ${note.title_en || ''} ${note.tags.join(' ')} ${category}`}
                  onSelect={() => handleSelect(note.id, note.title)}
                  className="flex items-start gap-3 py-2"
                >
                  <IconComponent className={`h-4 w-4 mt-0.5 ${CATEGORY_COLORS[category as keyof typeof CATEGORY_COLORS] || 'text-muted-foreground'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate">{note.title}</span>
                      {note.metadata?.year && (
                        <span className="text-xs text-muted-foreground">
                          {typeof note.metadata.year === 'number' ? note.metadata.year : `${note.metadata.year.start}-${note.metadata.year.end}`}
                        </span>
                      )}
                    </div>
                    {note.title_en && note.title_en !== note.title && (
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">
                        {note.title_en}
                      </p>
                    )}
                  </div>
                </CommandItem>
              ))}
              {categoryNotes.length > 5 && (
                <CommandItem disabled className="text-xs text-muted-foreground justify-center">
                  +{categoryNotes.length - 5} more {category} notes
                </CommandItem>
              )}
            </CommandGroup>
          );
        })}

        {/* Popular Tags */}
        {popularTags.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Popular Tags">
              <div className="px-2 py-1">
                <div className="flex flex-wrap gap-2">
                  {popularTags.map((tag) => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="text-xs cursor-pointer hover:bg-primary/20 transition-colors"
                    >
                      <Hash className="h-3 w-3 mr-1" />
                      {tag}
                      <span className="ml-1 text-muted-foreground">
                        ({tagCounts[tag]})
                      </span>
                    </Badge>
                  ))}
                </div>
              </div>
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
};