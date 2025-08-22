'use client';

import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { Card } from '@/components/ui/card';
import { Loader2, Database, FileText, Network } from 'lucide-react';

interface LoadingStateProps {
  type?: 'graph' | 'notes' | 'search' | 'content';
  message?: string;
  progress?: number;
  showProgress?: boolean;
}

export const LoadingState: React.FC<LoadingStateProps> = ({ 
  type = 'content', 
  message,
  progress,
  showProgress = false 
}) => {
  const getLoadingContent = () => {
    switch (type) {
      case 'graph':
        return (
          <div className="flex flex-col items-center justify-center h-full p-8">
            <div className="relative">
              <Network className="h-16 w-16 text-primary/60 animate-pulse" />
              <div className="absolute inset-0 animate-spin">
                <div className="h-16 w-16 border-2 border-primary/20 border-t-primary/60 rounded-full" />
              </div>
            </div>
            <h3 className="mt-6 text-lg font-semibold">Building Knowledge Graph</h3>
            <p className="mt-2 text-sm text-muted-foreground text-center max-w-sm">
              {message || 'Analyzing connections between notes and creating the interactive visualization...'}
            </p>
            {showProgress && progress !== undefined && (
              <div className="mt-4 w-64">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-muted-foreground">Progress</span>
                  <span className="text-xs text-muted-foreground">{Math.round(progress)}%</span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>
            )}
          </div>
        );

      case 'notes':
        return (
          <div className="flex flex-col items-center justify-center h-full p-8">
            <div className="relative">
              <Database className="h-16 w-16 text-primary/60 animate-pulse" />
              <Loader2 className="h-4 w-4 text-primary absolute top-6 right-2 animate-spin" />
            </div>
            <h3 className="mt-6 text-lg font-semibold">Loading Notes</h3>
            <p className="mt-2 text-sm text-muted-foreground text-center max-w-sm">
              {message || 'Fetching and processing your music knowledge base...'}
            </p>
            {showProgress && progress !== undefined && (
              <div className="mt-4 w-64">
                <Progress value={progress} className="h-2" />
              </div>
            )}
          </div>
        );

      case 'search':
        return (
          <div className="flex items-center justify-center p-4">
            <div className="flex items-center gap-3">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              <span className="text-sm text-muted-foreground">
                {message || 'Searching through your notes...'}
              </span>
            </div>
          </div>
        );

      case 'content':
      default:
        return (
          <div className="p-6 space-y-4">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-primary/60 animate-pulse" />
              <Skeleton className="h-5 w-32" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-4/6" />
            </div>
            <div className="flex gap-2 mt-4">
              <Skeleton className="h-6 w-16 rounded-full" />
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-6 w-14 rounded-full" />
            </div>
          </div>
        );
    }
  };

  if (type === 'search') {
    return <div className="w-full">{getLoadingContent()}</div>;
  }

  return (
    <Card className="bg-background/50 backdrop-blur-sm border-white/10">
      {getLoadingContent()}
    </Card>
  );
};

// Skeleton components for specific use cases
export const GraphSkeleton: React.FC = () => (
  <div className="w-full h-full bg-background/20 backdrop-blur-sm rounded-lg border border-white/10 flex items-center justify-center">
    <div className="text-center">
      <div className="relative mx-auto mb-4">
        <div className="w-20 h-20 border-4 border-white/10 border-t-primary/60 rounded-full animate-spin" />
        <Network className="absolute inset-0 w-8 h-8 m-auto text-primary/40 animate-pulse" />
      </div>
      <p className="text-sm text-muted-foreground">Loading graph visualization...</p>
    </div>
  </div>
);

export const NoteViewerSkeleton: React.FC = () => (
  <div className="h-full flex flex-col">
    {/* Header skeleton */}
    <div className="px-6 pt-6 pb-4 border-b border-white/10">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="flex-1 min-w-0 space-y-2">
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>
      <div className="flex gap-2 mb-4">
        <Skeleton className="h-6 w-16 rounded-full" />
        <Skeleton className="h-6 w-20 rounded-full" />
        <Skeleton className="h-6 w-14 rounded-full" />
      </div>
      {/* Tabs skeleton */}
      <div className="flex gap-4">
        <Skeleton className="h-8 w-16" />
        <Skeleton className="h-8 w-20" />
        <Skeleton className="h-8 w-18" />
      </div>
    </div>
    
    {/* Content skeleton */}
    <div className="flex-1 p-6 space-y-4">
      <div className="space-y-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-4/6" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>
      <Skeleton className="h-32 w-full rounded-lg" />
    </div>
  </div>
);

export const FilterPanelSkeleton: React.FC = () => (
  <Card className="w-64 h-full bg-background/95 backdrop-blur-sm border-border p-4">
    <Skeleton className="h-6 w-20 mb-4" />
    
    {/* Categories section */}
    <div className="mb-6">
      <Skeleton className="h-5 w-24 mb-3" />
      <div className="space-y-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-center gap-2">
            <Skeleton className="h-4 w-4" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
        ))}
      </div>
    </div>
    
    {/* Tags section */}
    <div className="mb-6">
      <Skeleton className="h-5 w-16 mb-3" />
      <div className="flex flex-wrap gap-2">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <Skeleton key={i} className="h-6 w-12 rounded-full" />
        ))}
      </div>
    </div>
  </Card>
);