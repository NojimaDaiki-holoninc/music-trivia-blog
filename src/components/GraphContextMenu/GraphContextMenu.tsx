'use client';

import React from 'react';
import { ZettelNote } from '@/lib/types/ZettelNote';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from '@/components/ui/context-menu';
import {
  Eye,
  ExternalLink,
  Share2,
  Copy,
  MapPin,
  Network,
  Filter,
  BookOpen,
  Search,
  Heart
} from 'lucide-react';

interface GraphContextMenuProps {
  note?: ZettelNote;
  position?: { x: number; y: number };
  onViewNote?: (noteId: string) => void;
  onFocusNode?: (noteId: string) => void;
  onShowConnections?: (noteId: string) => void;
  onFilterByCategory?: (category: string) => void;
  onFilterByTag?: (tag: string) => void;
  onCopyLink?: (noteId: string) => void;
  onBookmark?: (noteId: string) => void;
  children: React.ReactNode;
}

export const GraphContextMenu: React.FC<GraphContextMenuProps> = ({
  note,
  onViewNote,
  onFocusNode,
  onShowConnections,
  onFilterByCategory,
  onFilterByTag,
  onCopyLink,
  onBookmark,
  children
}) => {
  if (!note) {
    return <>{children}</>;
  }

  const handleViewNote = () => {
    if (onViewNote) onViewNote(note.id);
  };

  const handleFocusNode = () => {
    if (onFocusNode) onFocusNode(note.id);
  };

  const handleShowConnections = () => {
    if (onShowConnections) onShowConnections(note.id);
  };

  const handleFilterByCategory = () => {
    if (onFilterByCategory) onFilterByCategory(note.category);
  };

  const handleFilterByTag = (tag: string) => {
    if (onFilterByTag) onFilterByTag(tag);
  };

  const handleCopyLink = async () => {
    if (onCopyLink) {
      onCopyLink(note.id);
    } else {
      // Fallback to copying the note ID
      await navigator.clipboard.writeText(note.id);
    }
  };

  const handleCopyTitle = async () => {
    await navigator.clipboard.writeText(note.title);
  };

  const handleBookmark = () => {
    if (onBookmark) onBookmark(note.id);
  };

  const getConnectionCount = () => {
    return note.links.length + (note.backlinks?.length ?? 0);
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        {children}
      </ContextMenuTrigger>
      <ContextMenuContent className="w-56 bg-background/95 backdrop-blur-sm border-border">
        {/* Primary Actions */}
        <ContextMenuItem onClick={handleViewNote} className="command-item">
          <Eye className="mr-2 h-4 w-4" />
          View Details
          <span className="ml-auto text-xs text-muted-foreground">Enter</span>
        </ContextMenuItem>
        
        <ContextMenuItem onClick={handleFocusNode} className="command-item">
          <MapPin className="mr-2 h-4 w-4" />
          Focus on Node
          <span className="ml-auto text-xs text-muted-foreground">F</span>
        </ContextMenuItem>

        <ContextMenuItem onClick={handleShowConnections} className="command-item">
          <Network className="mr-2 h-4 w-4" />
          Show Connections
          <span className="ml-auto text-xs text-muted-foreground">
            {getConnectionCount()}
          </span>
        </ContextMenuItem>

        <ContextMenuSeparator />

        {/* Filter Actions */}
        <ContextMenuSub>
          <ContextMenuSubTrigger className="command-item">
            <Filter className="mr-2 h-4 w-4" />
            Filter By
          </ContextMenuSubTrigger>
          <ContextMenuSubContent className="w-48 bg-background/95 backdrop-blur-sm border-border">
            <ContextMenuItem onClick={handleFilterByCategory} className="command-item">
              <BookOpen className="mr-2 h-4 w-4" />
              Category: {note.category}
            </ContextMenuItem>
            {note.tags.slice(0, 5).map((tag) => (
              <ContextMenuItem 
                key={tag} 
                onClick={() => handleFilterByTag(tag)}
                className="command-item"
              >
                <Search className="mr-2 h-4 w-4" />
                Tag: #{tag}
              </ContextMenuItem>
            ))}
            {note.tags.length > 5 && (
              <ContextMenuItem disabled className="text-xs text-muted-foreground text-center">
                +{note.tags.length - 5} more tags
              </ContextMenuItem>
            )}
            {note.metadata?.year && (
              <ContextMenuItem className="command-item">
                <Search className="mr-2 h-4 w-4" />
                Year: {typeof note.metadata.year === 'number' ? note.metadata.year : `${note.metadata.year.start}-${note.metadata.year.end}`}
              </ContextMenuItem>
            )}
          </ContextMenuSubContent>
        </ContextMenuSub>

        <ContextMenuSeparator />

        {/* Copy Actions */}
        <ContextMenuSub>
          <ContextMenuSubTrigger className="command-item">
            <Copy className="mr-2 h-4 w-4" />
            Copy
          </ContextMenuSubTrigger>
          <ContextMenuSubContent className="w-48 bg-background/95 backdrop-blur-sm border-border">
            <ContextMenuItem onClick={handleCopyTitle} className="command-item">
              <Copy className="mr-2 h-4 w-4" />
              Copy Title
            </ContextMenuItem>
            <ContextMenuItem onClick={handleCopyLink} className="command-item">
              <ExternalLink className="mr-2 h-4 w-4" />
              Copy Link
            </ContextMenuItem>
            <ContextMenuItem 
              onClick={async () => await navigator.clipboard.writeText(note.id)}
              className="command-item"
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy ID
            </ContextMenuItem>
          </ContextMenuSubContent>
        </ContextMenuSub>

        <ContextMenuSeparator />

        {/* Additional Actions */}
        <ContextMenuItem onClick={handleBookmark} className="command-item">
          <Heart className="mr-2 h-4 w-4" />
          Add to Favorites
        </ContextMenuItem>

        <ContextMenuItem className="command-item">
          <Share2 className="mr-2 h-4 w-4" />
          Share Note
        </ContextMenuItem>

        {/* Note Info */}
        <ContextMenuSeparator />
        <div className="px-2 py-1.5 text-xs text-muted-foreground">
          <div className="font-medium truncate mb-1">{note.title}</div>
          {note.title_en && note.title_en !== note.title && (
            <div className="truncate mb-1">{note.title_en}</div>
          )}
          <div className="flex items-center gap-2 text-xs">
            <span className={`badge-${note.category} px-1.5 py-0.5 rounded text-xs`}>
              {note.category}
            </span>
            {note.metadata?.confidence !== undefined && (
              <span className="text-muted-foreground">
                {Math.round(note.metadata.confidence * 100)}% confidence
              </span>
            )}
          </div>
        </div>
      </ContextMenuContent>
    </ContextMenu>
  );
};