'use client';

import React, { useState, useCallback, useEffect } from 'react';
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from '@/components/ui/resizable';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { 
  ChevronLeft, 
  ChevronRight, 
  BarChart3,
  Filter,
  BookOpen,
  Target,
  Clock,
  TrendingUp
} from 'lucide-react';

interface ResizableLayoutProps {
  leftPanel: React.ReactNode;
  centerPanel: React.ReactNode;
  rightPanel: React.ReactNode;
  showLeftPanel?: boolean;
  onToggleLeftPanel?: () => void;
  onCategoryFilter?: (category: string) => void;
  categoryFilter?: string | null;
  stats?: {
    totalNotes: number;
    totalLinks: number;
    categories: Record<string, number>;
    selectedNote?: { title: string; title_en?: string };
  };
}

const CATEGORY_COLORS = {
  artist: 'bg-blue-500/10 text-blue-700 dark:text-blue-400',
  genre: 'bg-green-500/10 text-green-700 dark:text-green-400',
  technology: 'bg-purple-500/10 text-purple-700 dark:text-purple-400',
  history: 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400',
  theory: 'bg-pink-500/10 text-pink-700 dark:text-pink-400',
} as const;

export const ResizableLayout: React.FC<ResizableLayoutProps> = ({
  leftPanel,
  centerPanel,
  rightPanel,
  showLeftPanel = true,
  onToggleLeftPanel,
  onCategoryFilter,
  categoryFilter,
  stats,
}) => {
  const [leftPanelSize, setLeftPanelSize] = useState(280);
  const [rightPanelSize, setRightPanelSize] = useState(400);
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Check if mobile on mount
  useEffect(() => {
    const checkMobile = () => {
      const isMobile = window.innerWidth < 768;
      if (isMobile && !localStorage.getItem('layout.leftPanelCollapsed')) {
        setIsCollapsed(true);
      }
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Persist panel sizes
  useEffect(() => {
    const savedLeftSize = localStorage.getItem('layout.leftPanelSize');
    const savedRightSize = localStorage.getItem('layout.rightPanelSize');
    const savedCollapsed = localStorage.getItem('layout.leftPanelCollapsed');
    
    if (savedLeftSize) setLeftPanelSize(Number(savedLeftSize));
    if (savedRightSize) setRightPanelSize(Number(savedRightSize));
    if (savedCollapsed) setIsCollapsed(JSON.parse(savedCollapsed));
  }, []);

  const handleLeftPanelResize = useCallback((sizes: number[]) => {
    if (sizes[0]) {
      setLeftPanelSize(sizes[0]);
      localStorage.setItem('layout.leftPanelSize', sizes[0].toString());
    }
  }, []);

  const handleRightPanelResize = useCallback((sizes: number[]) => {
    if (sizes[2]) {
      setRightPanelSize(sizes[2]);
      localStorage.setItem('layout.rightPanelSize', sizes[2].toString());
    }
  }, []);

  const toggleLeftPanel = useCallback(() => {
    const newCollapsed = !isCollapsed;
    setIsCollapsed(newCollapsed);
    localStorage.setItem('layout.leftPanelCollapsed', JSON.stringify(newCollapsed));
    onToggleLeftPanel?.();
  }, [isCollapsed, onToggleLeftPanel]);

  const defaultSizes = showLeftPanel 
    ? isCollapsed 
      ? [4, 70, 26] // Collapsed left panel
      : [25, 50, 25] // Normal three-panel
    : [0, 75, 25]; // Two-panel (no left panel)

  return (
    <div className="flex h-full">
      <ResizablePanelGroup
        direction="horizontal"
        onLayout={handleLeftPanelResize}
        className="h-full"
      >
        {/* Left Panel - Collapsible Sidebar */}
        {showLeftPanel && (
          <>
            <ResizablePanel
              defaultSize={defaultSizes[0]}
              minSize={isCollapsed ? 4 : 20}
              maxSize={40}
              collapsible={true}
              className={`transition-all duration-200 ${isCollapsed ? 'min-w-16' : 'min-w-64'}`}
            >
              <div className="h-full bg-background border-r border-border flex flex-col">
                {/* Panel Header */}
                <div className="flex items-center justify-between p-4 border-b border-border/50 bg-muted/20">
                  {!isCollapsed && (
                    <div className="flex items-center gap-2">
                      <BarChart3 className="h-5 w-5 text-primary" />
                      <h2 className="font-semibold text-sm">Overview</h2>
                    </div>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={toggleLeftPanel}
                    className="h-8 w-8 p-0"
                  >
                    {isCollapsed ? (
                      <ChevronRight className="h-4 w-4" />
                    ) : (
                      <ChevronLeft className="h-4 w-4" />
                    )}
                    <span className="sr-only">
                      {isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                    </span>
                  </Button>
                </div>

                {/* Panel Content */}
                <div className="flex-1 overflow-auto">
                  {isCollapsed ? (
                    // Collapsed view - icons only
                    <div className="p-2 space-y-3">
                      <div className="flex flex-col items-center gap-2 p-2 rounded-lg bg-accent/30">
                        <BookOpen className="h-5 w-5 text-primary" />
                        <span className="text-xs font-medium">{stats?.totalNotes || 0}</span>
                      </div>
                      <div className="flex flex-col items-center gap-2 p-2 rounded-lg bg-accent/30">
                        <Target className="h-5 w-5 text-primary" />
                        <span className="text-xs font-medium">{stats?.totalLinks || 0}</span>
                      </div>
                      {stats?.selectedNote && (
                        <div className="flex flex-col items-center gap-2 p-2 rounded-lg bg-primary/10">
                          <Clock className="h-4 w-4 text-primary" />
                        </div>
                      )}
                    </div>
                  ) : (
                    // Expanded view - full content
                    <div className="p-6 space-y-6">
                      {/* Quick Stats */}
                      {stats && (
                        <div className="space-y-4">
                          <div>
                            <h3 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                              <TrendingUp className="h-4 w-4" />
                              Knowledge Base
                            </h3>
                            <div className="grid grid-cols-2 gap-3">
                              <Card className="p-3 text-center bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
                                <div className="text-xl font-bold text-primary">{stats.totalNotes}</div>
                                <div className="text-xs text-muted-foreground mt-1">Notes</div>
                              </Card>
                              <Card className="p-3 text-center bg-gradient-to-br from-blue-500/5 to-blue-500/10 border-blue-500/20">
                                <div className="text-xl font-bold text-blue-600 dark:text-blue-400">{stats.totalLinks}</div>
                                <div className="text-xs text-muted-foreground mt-1">Links</div>
                              </Card>
                            </div>
                          </div>

                          {/* Categories */}
                          <div>
                            <h3 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                              <Filter className="h-4 w-4" />
                              Categories
                            </h3>
                            <div className="space-y-2">
                              {Object.entries(stats.categories || {}).map(([category, count]) => (
                                <div 
                                  key={category}
                                  onClick={() => onCategoryFilter?.(category)}
                                  className="flex items-center justify-between p-3 rounded-lg hover:bg-accent/50 transition-all duration-200 cursor-pointer group"
                                >
                                  <div className="flex items-center gap-3">
                                    <Badge 
                                      variant="secondary" 
                                      className={`${CATEGORY_COLORS[category as keyof typeof CATEGORY_COLORS] || 'bg-muted'} border-0`}
                                    >
                                      {category === 'artist' ? 'アーティスト' : 
                                       category === 'genre' ? 'ジャンル' :
                                       category === 'technology' ? 'テクノロジー' :
                                       category === 'history' ? '歴史' :
                                       category === 'theory' ? '理論' : category}
                                    </Badge>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm font-medium">{count}</span>
                                    <div className="w-8 h-1 bg-muted rounded-full overflow-hidden">
                                      <div 
                                        className="h-full bg-primary/60 transition-all duration-300"
                                        style={{ width: `${Math.min(100, (count / stats.totalNotes) * 100)}%` }}
                                      />
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Currently Selected */}
                          {stats.selectedNote && (
                            <div>
                              <h3 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                                <Clock className="h-4 w-4" />
                                Currently Viewing
                              </h3>
                              <Card className="p-4 bg-gradient-to-br from-accent/50 to-accent/30 border-accent">
                                <div className="text-sm font-medium mb-1 line-clamp-2">
                                  {stats.selectedNote.title}
                                </div>
                                {stats.selectedNote.title_en && stats.selectedNote.title_en !== stats.selectedNote.title && (
                                  <div className="text-xs text-muted-foreground line-clamp-1 mt-1">
                                    {stats.selectedNote.title_en}
                                  </div>
                                )}
                              </Card>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Custom left panel content */}
                      <div className="space-y-4">
                        {leftPanel}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </ResizablePanel>
            <ResizableHandle withHandle className="w-1 hover:w-2 transition-all bg-border hover:bg-accent" />
          </>
        )}

        {/* Center Panel - Main Content */}
        <ResizablePanel defaultSize={defaultSizes[1]} minSize={30}>
          <div className="h-full bg-background relative">
            {/* Lightweight header bar */}
            <div className="absolute top-0 left-0 right-0 z-10 bg-background/80 backdrop-blur-sm border-b border-border/20 px-4 py-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <div className="h-1.5 w-1.5 rounded-full bg-green-500" />
                  <span>ナレッジグラフ</span>
                  {categoryFilter && (
                    <>
                      <div className="w-px h-3 bg-border" />
                      <Badge variant="outline" className="text-xs">
                        フィルタ: {categoryFilter === 'artist' ? 'アーティスト' : 
                                  categoryFilter === 'genre' ? 'ジャンル' :
                                  categoryFilter === 'technology' ? 'テクノロジー' :
                                  categoryFilter === 'history' ? '歴史' :
                                  categoryFilter === 'theory' ? '理論' : categoryFilter}
                      </Badge>
                    </>
                  )}
                </div>
                <div className="hidden md:flex items-center gap-3 text-xs text-muted-foreground">
                  <span>ドラッグで移動</span>
                  <div className="w-px h-3 bg-border" />
                  <span>クリックで選択</span>
                </div>
              </div>
            </div>

            {/* Main content area */}
            <div className="h-full pt-10">
              {centerPanel}
            </div>
          </div>
        </ResizablePanel>

        <ResizableHandle withHandle className="w-1 hover:w-2 transition-all bg-border hover:bg-accent" />

        {/* Right Panel - Details */}
        <ResizablePanel
          defaultSize={defaultSizes[2]}
          minSize={20}
          maxSize={50}
          onResize={handleRightPanelResize}
        >
          <div className="h-full bg-muted/20 border-l border-border">
            {/* Right panel header */}
            <div className="bg-background/95 backdrop-blur-sm border-b border-border/50 p-4">
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-primary" />
                <h2 className="font-semibold text-sm">Note Details</h2>
                <Badge variant="outline" className="text-xs">
                  {stats?.selectedNote ? 'Selected' : 'None'}
                </Badge>
              </div>
            </div>

            {/* Right panel content */}
            <div className="h-full pt-0 overflow-auto">
              {rightPanel}
            </div>
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
};