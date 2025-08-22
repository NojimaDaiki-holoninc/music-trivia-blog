"use client";

import React, { useState, useMemo } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import type { ZettelNote } from '@/lib/types/ZettelNote';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ExternalLink, Hash } from 'lucide-react';

export interface NoteViewerProps {
  note: ZettelNote | null;
  notes?: ZettelNote[];
}

type Tab = 'content' | 'metadata' | 'backlinks' | 'sources';

export default function NoteViewer({ note, notes = [] }: NoteViewerProps) {
  const [activeTab, setActiveTab] = useState<Tab>('content');

  const backlinks = useMemo(() => {
    if (!note || !notes) return [];
    return notes.filter(n => n.links.includes(note.id));
  }, [note, notes]);

  const tableOfContents = useMemo(() => {
    if (!note) return [];
    const headings: { level: number; text: string; id: string }[] = [];
    const lines = note.content.split('\n');
    
    lines.forEach(line => {
      const match = line.match(/^(#{1,6})\s+(.+)$/);
      if (match) {
        const level = match[1].length;
        const text = match[2];
        const id = text.toLowerCase().replace(/[^\w\s]/g, '').replace(/\s+/g, '-');
        headings.push({ level, text, id });
      }
    });
    
    return headings;
  }, [note]);

  if (!note) {
    return (
      <div className="h-full flex items-center justify-center p-6 bg-gradient-to-br from-muted/20 to-muted/10">
        <div className="text-center max-w-sm">
          <div className="w-16 h-16 mx-auto mb-6 p-3 rounded-2xl bg-muted/50 text-muted-foreground">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} className="w-full h-full">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold mb-3">Select a Note</h3>
          <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
            Click on any node in the graph to view its content, connections, and metadata. Or use the search to find specific notes.
          </p>
          <Card className="inline-flex items-center gap-2 px-4 py-2 bg-muted/30 border-dashed">
            <svg className="w-4 h-4 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
            </svg>
            <span className="text-xs text-muted-foreground">Click to explore</span>
          </Card>
        </div>
      </div>
    );
  }

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: 'content', label: 'Content' },
    { id: 'metadata', label: 'Metadata' },
    { id: 'backlinks', label: 'Backlinks', count: backlinks.length },
    ...(note.sources ? [{ id: 'sources' as Tab, label: 'Sources', count: note.sources.length }] : []),
  ];

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex-shrink-0 p-6 border-b border-border">
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0 space-y-2">
              <h1 className="text-xl font-bold leading-tight">{note.title}</h1>
              {note.title_en && note.title_en !== note.title && (
                <p className="text-sm text-muted-foreground">{note.title_en}</p>
              )}
            </div>
            <Badge variant="secondary" className={`badge-${note.category} flex-shrink-0`}>
              {note.category}
            </Badge>
          </div>
          
          {/* Tags */}
          {note.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {note.tags.map((tag) => (
                <Badge
                  key={tag}
                  variant="outline"
                  className="text-xs cursor-pointer hover:bg-accent transition-colors"
                >
                  <Hash className="w-3 h-3 mr-1" />
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Tabs Content */}
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as Tab)} className="flex-1 flex flex-col">
        <TabsList className="px-6 h-auto p-0 bg-transparent border-b border-border rounded-none justify-start">
          {tabs.map((tab) => (
            <TabsTrigger
              key={tab.id}
              value={tab.id}
              className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none border-b-2 border-transparent py-3 px-4 text-sm font-medium data-[state=active]:text-primary text-muted-foreground hover:text-foreground transition-colors duration-200"
            >
              {tab.label}
              {tab.count !== undefined && (
                <Badge variant="secondary" className="ml-2 h-5 px-2 text-xs bg-muted/60">
                  {tab.count}
                </Badge>
              )}
            </TabsTrigger>
          ))}
        </TabsList>

        <ScrollArea className="flex-1">
          <TabsContent value="content" className="m-0">
            <div className="px-6 py-6 space-y-6">
              {/* Table of Contents */}
              {tableOfContents.length > 0 && (
                <Card className="p-4 bg-muted/30">
                  <h3 className="text-sm font-semibold mb-3 text-foreground">Table of Contents</h3>
                  <ul className="space-y-2 text-sm">
                    {tableOfContents.map((heading, index) => (
                      <li
                        key={index}
                        style={{ paddingLeft: `${(heading.level - 1) * 16}px` }}
                      >
                        <a
                          href={`#${heading.id}`}
                          className="text-muted-foreground hover:text-primary transition-colors duration-200 block py-1"
                        >
                          {heading.text}
                        </a>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
              
              {/* Markdown Content */}
              <article className="prose prose-slate prose-invert prose-lg max-w-none dark:prose-invert">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    code: (props => {
                      const { inline, className, children } = props as unknown as {
                        inline?: boolean;
                        className?: string;
                        children?: React.ReactNode;
                      };
                      const match = /language-(\w+)/.exec(className || '');
                      return !inline && match ? (
                        <SyntaxHighlighter
                          style={oneDark}
                          language={match[1]}
                          PreTag="div"
                          customStyle={{ 
                            margin: '1.5em 0',
                            borderRadius: '12px',
                            fontSize: '0.95rem',
                            lineHeight: '1.6'
                          }}
                        >
                          {String(children ?? '').replace(/\n$/, '')}
                        </SyntaxHighlighter>
                      ) : (
                        <code className={`${className} bg-muted/60 px-2 py-1 rounded-md text-[0.9em] font-medium`}>
                          {children}
                        </code>
                      );
                    }) as Components['code'],
                    h1: ({ children }) => <h1 className="text-3xl font-bold leading-tight tracking-tight mt-8 mb-6 pb-3 border-b border-border" id={String(children).toLowerCase().replace(/[^\w\s]/g, '').replace(/\s+/g, '-')}>{children}</h1>,
                    h2: ({ children }) => <h2 className="text-2xl font-semibold leading-tight mt-12 mb-4" id={String(children).toLowerCase().replace(/[^\w\s]/g, '').replace(/\s+/g, '-')}>{children}</h2>,
                    h3: ({ children }) => <h3 className="text-xl font-semibold mt-10 mb-3" id={String(children).toLowerCase().replace(/[^\w\s]/g, '').replace(/\s+/g, '-')}>{children}</h3>,
                    h4: ({ children }) => <h4 className="text-lg font-medium mt-8 mb-3" id={String(children).toLowerCase().replace(/[^\w\s]/g, '').replace(/\s+/g, '-')}>{children}</h4>,
                    p: ({ children }) => <p className="mb-4 leading-relaxed text-base">{children}</p>,
                    ul: ({ children }) => <ul className="space-y-2 my-4 ml-6">{children}</ul>,
                    ol: ({ children }) => <ol className="space-y-2 my-4 ml-6">{children}</ol>,
                    li: ({ children }) => <li className="leading-relaxed">{children}</li>,
                    blockquote: ({ children }) => (
                      <blockquote className="border-l-4 border-primary/50 pl-6 my-6 italic text-muted-foreground bg-muted/30 py-4 rounded-r-lg">
                        {children}
                      </blockquote>
                    ),
                    a: ({ href, children }) => (
                      <a 
                        href={href} 
                        target={href?.startsWith('http') ? '_blank' : undefined}
                        rel={href?.startsWith('http') ? 'noopener noreferrer' : undefined}
                        className="text-primary hover:text-primary/80 transition-colors duration-200 underline underline-offset-2 decoration-primary/40 hover:decoration-primary/80"
                      >
                        {children}
                      </a>
                    ),
                  }}
                >
                  {note.content}
                </ReactMarkdown>
              </article>
            </div>
          </TabsContent>

          <TabsContent value="metadata" className="m-0">
            <div className="p-6 space-y-6">
              {/* Basic Information */}
              <div>
                <h3 className="text-base font-semibold mb-4 text-foreground">Basic Information</h3>
                <Card className="p-4 bg-muted/30">
                  <div className="grid grid-cols-1 gap-4 text-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground font-medium">ID:</span>
                      <code className="text-foreground bg-muted/50 px-3 py-1.5 rounded-md font-mono text-sm border border-border">
                        {note.id}
                      </code>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground font-medium">Category:</span>
                      <Badge variant="secondary" className={`badge-${note.category}`}>
                        {note.category}
                      </Badge>
                    </div>
                    {note.metadata.year && (
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground font-medium">Year:</span>
                        <span className="text-foreground font-medium">
                          {typeof note.metadata.year === 'number' 
                            ? note.metadata.year 
                            : `${note.metadata.year.start}-${note.metadata.year.end}`
                          }
                        </span>
                      </div>
                    )}
                  </div>
                </Card>
              </div>

              {/* Artist Information */}
              {note.metadata.artists && note.metadata.artists.length > 0 && (
                <div>
                  <h3 className="text-base font-semibold mb-4 text-foreground">Artists</h3>
                  <Card className="p-4 bg-muted/30">
                    <div className="flex flex-wrap gap-2">
                      {note.metadata.artists.map((artist) => (
                        <Badge key={artist} variant="secondary" className="text-sm px-3 py-1">
                          {artist}
                        </Badge>
                      ))}
                    </div>
                  </Card>
                </div>
              )}

              {/* Genres */}
              {note.metadata.genre && note.metadata.genre.length > 0 && (
                <div>
                  <h3 className="text-base font-semibold mb-4 text-foreground">Genres</h3>
                  <Card className="p-4 bg-muted/30">
                    <div className="flex flex-wrap gap-2">
                      {note.metadata.genre.map((genre) => (
                        <Badge key={genre} variant="secondary" className="badge-genre text-sm px-3 py-1">
                          {genre}
                        </Badge>
                      ))}
                    </div>
                  </Card>
                </div>
              )}

              {/* Location */}
              {note.metadata.location && (
                <div>
                  <h3 className="text-base font-semibold mb-4 text-foreground">Location</h3>
                  <Card className="p-4 bg-muted/30">
                    <p className="text-sm text-foreground">{note.metadata.location}</p>
                  </Card>
                </div>
              )}

              {/* Reliability */}
              <div>
                <h3 className="text-base font-semibold mb-4 text-foreground">Reliability</h3>
                <Card className="p-4 bg-muted/30">
                  <div className="space-y-4">
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-muted-foreground font-medium min-w-0 flex-shrink-0">Confidence:</span>
                      <div className="flex-1 bg-muted/50 rounded-full h-3 border border-border">
                        <div
                          className="h-full bg-gradient-to-r from-primary/80 to-primary rounded-full transition-all duration-500"
                          style={{ width: `${note.metadata.confidence * 100}%` }}
                        />
                      </div>
                      <span className="text-sm text-foreground font-semibold min-w-0 flex-shrink-0">
                        {Math.round(note.metadata.confidence * 100)}%
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground font-medium">Source Quality:</span>
                      <Badge className={`
                        text-sm px-3 py-1
                        ${note.metadata.source_quality === 'high' ? 'bg-green-500/20 text-green-400 border-green-500/40' :
                          note.metadata.source_quality === 'medium' ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/40' :
                          'bg-red-500/20 text-red-400 border-red-500/40'
                        }
                      `} variant="outline">
                        {note.metadata.source_quality}
                      </Badge>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="backlinks" className="m-0">
            <div className="p-6">
              {backlinks.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 mx-auto mb-4 p-3 rounded-2xl bg-muted/30 text-muted-foreground">
                    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} className="w-full h-full">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-medium mb-2">No Backlinks</h3>
                  <p className="text-sm text-muted-foreground">This note is not referenced by other notes yet.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <h3 className="text-base font-semibold mb-4 text-foreground">
                    Referenced by {backlinks.length} note{backlinks.length === 1 ? '' : 's'}
                  </h3>
                  {backlinks.map((backlink) => (
                    <Card
                      key={backlink.id}
                      className="p-4 bg-muted/30 hover:bg-muted/40 transition-all duration-200 cursor-pointer hover:border-primary/50"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-semibold mb-1">{backlink.title}</h4>
                          {backlink.title_en && backlink.title_en !== backlink.title && (
                            <p className="text-xs text-muted-foreground mb-2">{backlink.title_en}</p>
                          )}
                          {/* Context snippet */}
                          <div className="text-sm text-muted-foreground leading-relaxed">
                            {backlink.content.substring(0, 150)}...
                          </div>
                        </div>
                        <Badge variant="secondary" className={`badge-${backlink.category} text-xs flex-shrink-0`}>
                          {backlink.category}
                        </Badge>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {note.sources && (
            <TabsContent value="sources" className="m-0">
              <div className="p-6 space-y-4">
                <h3 className="text-base font-semibold mb-4 text-foreground">
                  {note.sources.length} Source{note.sources.length === 1 ? '' : 's'}
                </h3>
                {note.sources.map((source, index) => (
                  <Card key={index} className="p-4 bg-muted/30 hover:bg-muted/40 transition-colors duration-200">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <h4 className="text-sm font-semibold flex-1">{source.title}</h4>
                      <Badge className={`
                        text-xs px-2 py-1
                        ${source.credibility === 'high' ? 'bg-green-500/20 text-green-400 border-green-500/40' :
                          source.credibility === 'medium' ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/40' :
                          'bg-red-500/20 text-red-400 border-red-500/40'
                        }
                      `} variant="outline">
                        {source.credibility}
                      </Badge>
                    </div>
                    {source.author && (
                      <p className="text-sm text-muted-foreground mb-2">by {source.author}</p>
                    )}
                    {source.date && (
                      <p className="text-sm text-muted-foreground mb-3">{source.date}</p>
                    )}
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-primary hover:text-primary/80 transition-colors duration-200 inline-flex items-center gap-2 underline underline-offset-2 decoration-primary/40 hover:decoration-primary/80"
                    >
                      View Source
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </Card>
                ))}
              </div>
            </TabsContent>
          )}
        </ScrollArea>
      </Tabs>
    </div>
  );
}