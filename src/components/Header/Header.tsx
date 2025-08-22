'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { CommandPalette } from '../CommandPalette/CommandPalette';
import { AdvancedSearch } from '../AdvancedSearch/AdvancedSearch';
import { AboutModal } from '../AboutModal/AboutModal';
import SearchBar from '../SearchBar/SearchBar';
import { ZettelNote } from '@/lib/types/ZettelNote';
import { Button } from '@/components/ui/button';
import { Info, Search, Filter, HelpCircle } from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface HeaderProps {
  notes: ZettelNote[];
  onNodeSelect: (nodeId: string) => void;
  onSearch?: (query: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ notes, onNodeSelect, onSearch }) => {
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isAdvancedSearchOpen, setIsAdvancedSearchOpen] = useState(false);
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false);
  const [shortcutText, setShortcutText] = useState('Ctrl+K');

  useEffect(() => {
    // Set keyboard shortcut text based on platform
    if (typeof navigator !== 'undefined' && navigator.platform) {
      setShortcutText(navigator.platform.toLowerCase().includes('mac') ? '⌘K' : 'Ctrl+K');
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      // "/" to focus search
      if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey) {
        const target = event.target as HTMLElement;
        if (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA') {
          event.preventDefault();
          const searchInput = document.querySelector('input[type="search"]') as HTMLInputElement;
          searchInput?.focus();
        }
      }
      // Cmd+K (Mac) or Ctrl+K (Windows/Linux) to open command palette
      if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
        event.preventDefault();
        setIsCommandPaletteOpen(true);
      }
      // Cmd+Shift+K (Mac) or Ctrl+Shift+K (Windows/Linux) to open advanced search
      if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key === 'k') {
        event.preventDefault();
        setIsAdvancedSearchOpen(true);
      }
      // "?" to open help/about
      if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
        const target = event.target as HTMLElement;
        if (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA') {
          event.preventDefault();
          setIsAboutModalOpen(true);
        }
      }
      // ESC to close all dialogs
      if (event.key === 'Escape') {
        setIsCommandPaletteOpen(false);
        setIsAdvancedSearchOpen(false);
        setIsAboutModalOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleNoteSelect = useCallback((noteId: string) => {
    onNodeSelect(noteId);
    setIsCommandPaletteOpen(false);
    setIsAdvancedSearchOpen(false);
  }, [onNodeSelect]);

  const handleSearch = useCallback((query: string) => {
    onSearch?.(query);
  }, [onSearch]);

  const handleSearchBarFocus = useCallback(() => {
    // Optional: Could open command palette or suggestions
  }, []);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 max-w-screen-2xl items-center px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between w-full gap-4 md:gap-6">
          {/* Brand */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-sm">
              <svg className="h-4 w-4 sm:h-6 sm:w-6 text-primary-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
              </svg>
            </div>
            <div className="hidden sm:block">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight">音楽知識グラフ</h1>
              <p className="text-xs text-muted-foreground">ツェッテルカステン</p>
            </div>
          </div>

          {/* Search Controls */}
          <div className="flex-1 max-w-sm sm:max-w-md lg:max-w-2xl flex gap-2">
            <div className="flex-1">
              <SearchBar
                onSearch={handleSearch}
                onFocus={handleSearchBarFocus}
                placeholder="音楽ノート、アーティスト、ジャンルを検索..."
              />
            </div>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setIsCommandPaletteOpen(true)}
                    className="h-10 w-10 border-border hover:border-primary/50"
                  >
                    <Search className="h-4 w-4" />
                    <span className="sr-only">コマンドパレット</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>コマンドパレット ({shortcutText})</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setIsAdvancedSearchOpen(true)}
                    className="h-10 w-10 border-border hover:border-primary/50"
                  >
                    <Filter className="h-4 w-4" />
                    <span className="sr-only">高度な検索</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>高度な検索 (⌘⇧K)</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1 sm:gap-2">
            <ThemeToggle />
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-9 w-9"
                    onClick={() => setIsAboutModalOpen(true)}
                  >
                    <HelpCircle className="h-4 w-4" />
                    <span className="sr-only">ヘルプ・About</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>ヘルプ・About (?)</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>
      </div>

      {/* Command Palette */}
      <CommandPalette
        notes={notes}
        onNoteSelect={handleNoteSelect}
        isOpen={isCommandPaletteOpen}
        onOpenChange={setIsCommandPaletteOpen}
      />

      {/* Advanced Search */}
      <AdvancedSearch
        isOpen={isAdvancedSearchOpen}
        onOpenChange={setIsAdvancedSearchOpen}
        onNoteSelect={handleNoteSelect}
        allNotes={notes}
      />

      {/* About Modal */}
      <AboutModal
        isOpen={isAboutModalOpen}
        onOpenChange={setIsAboutModalOpen}
      />
    </header>
  );
};