"use client";

import { useEffect, useRef, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';

export interface SearchBarProps {
  onSearch: (query: string) => void;
  onFocus?: () => void;
  placeholder?: string;
}

export default function SearchBar({ onSearch, onFocus, placeholder = "Search notes, tags, and content..." }: SearchBarProps) {
  const [text, setText] = useState('');
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => onSearch(text.trim()), 250);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [text, onSearch]);

  return (
    <div className="relative group">
      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors">
        <Search className="h-4 w-4" />
      </div>
      <Input
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onFocus={onFocus}
        placeholder={placeholder}
        className="pl-10 pr-14 bg-background/50 backdrop-blur-sm border-white/10 focus:border-primary/50"
        autoComplete="off"
        spellCheck="false"
      />
      <div className="absolute right-4 top-1/2 -translate-y-1/2">
        <kbd className="hidden sm:inline-flex items-center px-2 py-1 text-xs font-mono text-muted-foreground bg-muted border border-border rounded">
          /
        </kbd>
      </div>
    </div>
  );
}

