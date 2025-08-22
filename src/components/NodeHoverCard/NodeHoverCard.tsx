'use client';

import React from 'react';
import { ZettelNote } from '@/lib/types/ZettelNote';
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { 
  Calendar, 
  Hash, 
  Link2, 
  MapPin, 
  Star,
  User,
  Music,
  Disc,
  Clock,
  Lightbulb
} from 'lucide-react';

interface NodeHoverCardProps {
  note: ZettelNote;
  children: React.ReactNode;
  connectionCount?: number;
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

export const NodeHoverCard: React.FC<NodeHoverCardProps> = ({ 
  note, 
  children, 
  connectionCount = 0 
}) => {
  const IconComponent = CATEGORY_ICONS[note.category as keyof typeof CATEGORY_ICONS] || Music;
  const iconColor = CATEGORY_COLORS[note.category as keyof typeof CATEGORY_COLORS] || 'text-muted-foreground';

  const getPreviewText = (content: string, maxLength: number = 150) => {
    // Remove markdown syntax for preview
    const cleanText = content
      .replace(/^#+\s+/gm, '') // Remove headings
      .replace(/\*\*(.*?)\*\*/g, '$1') // Remove bold
      .replace(/\*(.*?)\*/g, '$1') // Remove italic
      .replace(/\[\[(.*?)\]\]/g, '$1') // Remove wiki links
      .replace(/```[\s\S]*?```/g, '[Code block]') // Replace code blocks
      .replace(/`(.*?)`/g, '$1') // Remove inline code
      .trim();
    
    if (cleanText.length <= maxLength) return cleanText;
    
    const truncated = cleanText.substring(0, maxLength);
    const lastSpace = truncated.lastIndexOf(' ');
    return lastSpace > 0 ? truncated.substring(0, lastSpace) + '...' : truncated + '...';
  };

  const formatYear = (year: number | { start: number; end: number }) => {
    if (typeof year === 'number') return year.toString();
    return `${year.start}-${year.end}`;
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-400';
    if (confidence >= 0.6) return 'text-yellow-400';
    return 'text-red-400';
  };

  return (
    <HoverCard openDelay={300} closeDelay={100}>
      <HoverCardTrigger asChild>
        {children}
      </HoverCardTrigger>
      <HoverCardContent 
        side="top" 
        className="w-80 p-0 bg-background/95 backdrop-blur-md border-white/10 shadow-xl"
        sideOffset={5}
      >
        <div className="p-4">
          {/* Header */}
          <div className="flex items-start gap-3 mb-3">
            <div className={`p-2 rounded-lg bg-white/5 ${iconColor}`}>
              <IconComponent className="h-4 w-4" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-sm leading-tight mb-1">
                {note.title}
              </h3>
              {note.title_en && note.title_en !== note.title && (
                <p className="text-xs text-muted-foreground mb-2">
                  {note.title_en}
                </p>
              )}
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className={`badge-${note.category} text-xs`}>
                  {note.category}
                </Badge>
                {note.metadata?.year && (
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Calendar className="h-3 w-3" />
                    {formatYear(note.metadata.year)}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Preview Content */}
          <div className="mb-3">
            <p className="text-xs text-muted-foreground leading-relaxed">
              {getPreviewText(note.content)}
            </p>
          </div>

          <Separator className="mb-3" />

          {/* Metadata */}
          <div className="space-y-2">
            {/* Tags */}
            {note.tags.length > 0 && (
              <div className="flex items-start gap-2">
                <Hash className="h-3 w-3 text-muted-foreground mt-0.5" />
                <div className="flex flex-wrap gap-1 min-w-0">
                  {note.tags.slice(0, 4).map((tag) => (
                    <span
                      key={tag}
                      className="inline-block px-2 py-0.5 text-xs bg-white/5 text-muted-foreground rounded border border-white/10"
                    >
                      {tag}
                    </span>
                  ))}
                  {note.tags.length > 4 && (
                    <span className="text-xs text-muted-foreground px-1">
                      +{note.tags.length - 4} more
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Artists */}
            {note.metadata?.artists && note.metadata.artists.length > 0 && (
              <div className="flex items-center gap-2">
                <User className="h-3 w-3 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">
                  {note.metadata.artists.slice(0, 2).join(', ')}
                  {note.metadata.artists.length > 2 && ` +${note.metadata.artists.length - 2}`}
                </span>
              </div>
            )}

            {/* Location */}
            {note.metadata?.location && (
              <div className="flex items-center gap-2">
                <MapPin className="h-3 w-3 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">
                  {note.metadata.location}
                </span>
              </div>
            )}

            {/* Connections */}
            {connectionCount > 0 && (
              <div className="flex items-center gap-2">
                <Link2 className="h-3 w-3 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">
                  {connectionCount} connection{connectionCount !== 1 ? 's' : ''}
                </span>
              </div>
            )}
          </div>

          {/* Reliability */}
          {note.metadata?.confidence !== undefined && (
            <>
              <Separator className="my-3" />
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Star className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">Confidence</span>
                  </div>
                  <span className={`text-xs font-medium ${getConfidenceColor(note.metadata.confidence)}`}>
                    {Math.round(note.metadata.confidence * 100)}%
                  </span>
                </div>
                <Progress 
                  value={note.metadata.confidence * 100} 
                  className="h-1"
                />
                {note.metadata.source_quality && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Source Quality</span>
                    <Badge 
                      variant={
                        note.metadata.source_quality === 'high' ? 'default' :
                        note.metadata.source_quality === 'medium' ? 'secondary' : 
                        'destructive'
                      }
                      className="text-xs h-5"
                    >
                      {note.metadata.source_quality}
                    </Badge>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </HoverCardContent>
    </HoverCard>
  );
};