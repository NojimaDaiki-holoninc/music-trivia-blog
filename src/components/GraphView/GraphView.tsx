"use client";

import * as d3 from 'd3';
import type { SimulationLinkDatum, SimulationNodeDatum } from 'd3-force';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GraphData, GraphEdge, GraphNode } from '@/lib/types/ZettelNote';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ZoomIn, ZoomOut, Maximize, Map as MapIcon, X } from 'lucide-react';
export interface GraphViewProps {
  graph: GraphData;
  notes?: unknown[];
  width?: number;
  height?: number;
  onSelectNode?: (node: GraphNode | null) => void;
  onViewNote?: (noteId: string) => void;
  selectedNodeId?: string | null;
}

function getLinkStroke(edge: GraphEdge): string {
  // 要件定義に従ったエッジタイプ別の色分け
  switch (edge.kind) {
    case 'influence':
      return '#ef4444'; // 影響関係 - 赤系
    case 'chronology':
      return '#3b82f6'; // 時系列 - 青系
    case 'genre':
      return '#8b5cf6'; // ジャンル関係 - 紫系
    case 'reference':
      return '#6b7280'; // 引用/参照 - グレー系
    default:
      return '#94a3b8'; // デフォルト
  }
}

function getLinkStyle(edge: GraphEdge): { strokeDasharray: string; strokeWidth: number; marker?: string } {
  // 要件定義に従ったエッジスタイル
  switch (edge.kind) {
    case 'influence':
      return { 
        strokeDasharray: '', // 実線
        strokeWidth: Math.max(2, (edge.weight ?? 1) * 2), // 太さは影響度に比例
        marker: 'url(#arrowhead)' // 矢印
      };
    case 'chronology':
      return { 
        strokeDasharray: '4 4', // 点線
        strokeWidth: 1.5,
        marker: 'url(#arrowhead-dotted)'
      };
    case 'genre':
      return { 
        strokeDasharray: '', // 二重線風の表現
        strokeWidth: 3,
      };
    case 'reference':
      return { 
        strokeDasharray: '', // 細線
        strokeWidth: 1,
      };
    default:
      return { 
        strokeDasharray: '',
        strokeWidth: 1.5,
      };
  }
}

function getNodeColor(node: GraphNode): string {
  // 要件定義に従った色分け
  switch (node.category || node.type) {
    case 'artist':
      return '#3b82f6'; // 青系
    case 'album':
    case 'track':
      return '#10b981'; // 緑系  
    case 'movement':
      return '#8b5cf6'; // 紫系
    case 'technology':
    case 'theory':
      return '#f97316'; // オレンジ系
    case 'era':
    case 'event':
    case 'history':
      return '#ef4444'; // 赤系
    case 'genre':
      return '#06b6d4'; // シアン系
    default:
      return '#64748b'; // グレー系
  }
}

function getNodeShape(node: GraphNode): string {
  // 要件定義に従った形状分け
  switch (node.category || node.type) {
    case 'artist':
      return 'circle'; // 円形
    case 'album':
    case 'track':
      return 'rect'; // 四角形
    case 'movement':
      return 'hexagon'; // 六角形
    case 'technology':
    case 'theory':
      return 'triangle'; // 三角形
    case 'era':
    case 'event':
    case 'history':
      return 'diamond'; // ダイヤモンド形
    case 'genre':
      return 'circle'; // 円形（デフォルト）
    default:
      return 'circle';
  }
}

function getNodeSize(node: GraphNode, links: GraphEdge[]): number {
  // 被参照数に基づくサイズ計算
  const backlinkCount = links.filter(link => {
    const target = typeof link.target === 'string' ? link.target : String(link.target);
    return target === node.id;
  }).length;
  
  // 関連ノード数も考慮
  const relatedCount = links.filter(link => {
    const source = typeof link.source === 'string' ? link.source : String(link.source);
    const target = typeof link.target === 'string' ? link.target : String(link.target);
    return source === node.id || target === node.id;
  }).length;
  
  // ベースサイズ + 被参照数による加算
  const baseSize = 6;
  const sizeMultiplier = Math.max(1, Math.sqrt(backlinkCount + relatedCount + 1));
  
  switch (node.category || node.type) {
    case 'movement':
    case 'era':
    case 'event':
      return baseSize * sizeMultiplier * 1.2; // ムーブメント・時代は大きめ
    case 'artist':
      return baseSize * sizeMultiplier; // アーティストは被参照数に比例
    default:
      return baseSize * 0.8; // その他は固定サイズ
  }
}

type D3Node = GraphNode & SimulationNodeDatum;
type D3Link = GraphEdge & SimulationLinkDatum<D3Node>;

export default function GraphView({ graph, width = 900, height = 600, onSelectNode, selectedNodeId }: GraphViewProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  // Persist current zoom transform across renders
  const transformRef = useRef<d3.ZoomTransform>(d3.zoomIdentity);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const [canvasSize, setCanvasSize] = useState<{ width: number; height: number }>({ width, height });
  const [showMinimap, setShowMinimap] = useState(true);
  const [focusDepth, setFocusDepth] = useState(1);
  const [keyboardFocusNodeId, setKeyboardFocusNodeId] = useState<string | null>(null);

  // Keep keyboard focus aligned with external selection when it changes
  useEffect(() => {
    if (selectedNodeId) setKeyboardFocusNodeId(selectedNodeId);
  }, [selectedNodeId]);

  const nodes = useMemo<D3Node[]>(() => graph.nodes.map((d) => ({ ...d } as D3Node)), [graph.nodes]);
  const links = useMemo<D3Link[]>(() => graph.edges.map((d) => ({ ...d } as D3Link)), [graph.edges]);
  
  const focusedNodes = useMemo(() => {
    if (!selectedNodeId) return new Set<string>();
    
    const focused = new Set<string>();
    focused.add(selectedNodeId);
    
    // Add connected nodes based on depth
    for (let depth = 0; depth < focusDepth; depth++) {
      const currentNodes = Array.from(focused);
      currentNodes.forEach(nodeId => {
        links.forEach(link => {
          const source = typeof link.source === 'string' ? link.source : String(link.source);
          const target = typeof link.target === 'string' ? link.target : String(link.target);
          
          if (source === nodeId) focused.add(target);
          if (target === nodeId) focused.add(source);
        });
      });
    }
    
    return focused;
  }, [selectedNodeId, focusDepth, links]);

  // Build adjacency map and degrees for ARIA labels/navigation
  const neighborMap = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const n of nodes) map.set(n.id, new Set());
    for (const l of links) {
      const s = typeof l.source === 'string' ? l.source : String(l.source);
      const t = typeof l.target === 'string' ? l.target : String(l.target);
      if (!map.has(s)) map.set(s, new Set());
      if (!map.has(t)) map.set(t, new Set());
      map.get(s)!.add(t);
      map.get(t)!.add(s);
    }
    return map;
  }, [nodes, links]);

  const degreeMap = useMemo(() => {
    const deg = new Map<string, number>();
    neighborMap.forEach((set, id) => deg.set(id, set.size));
    return deg;
  }, [neighborMap]);

  // Observe container size for responsive sizing
  useEffect(() => {
    if (!containerRef.current) return;
    const el = containerRef.current;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      const nextWidth = Math.max(0, Math.floor(rect.width));
      const nextHeight = Math.max(0, Math.floor(rect.height));
      setCanvasSize({ width: nextWidth || width, height: nextHeight || height });
    };

    measure();
    const ro = new ResizeObserver(() => measure());
    ro.observe(el);
    return () => ro.disconnect();
  }, [containerRef, width, height]);

  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const zoomLayer = svg.append('g');

    // マーカーを定義（矢印用）
    const defs = zoomLayer.append('defs');
    
    // 影響関係用の矢印
    defs.append('marker')
      .attr('id', 'arrowhead')
      .attr('viewBox', '-0 -5 10 10')
      .attr('refX', 8)
      .attr('refY', 0)
      .attr('orient', 'auto')
      .attr('markerWidth', 8)
      .attr('markerHeight', 8)
      .attr('xoverflow', 'visible')
      .append('svg:path')
      .attr('d', 'M 0,-5 L 10 ,0 L 0,5')
      .attr('fill', '#ef4444')
      .style('stroke', 'none');
      
    // 時系列用の点線矢印
    defs.append('marker')
      .attr('id', 'arrowhead-dotted')
      .attr('viewBox', '-0 -5 10 10')
      .attr('refX', 8)
      .attr('refY', 0)
      .attr('orient', 'auto')
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('xoverflow', 'visible')
      .append('svg:path')
      .attr('d', 'M 0,-4 L 8 ,0 L 0,4')
      .attr('fill', '#3b82f6')
      .style('stroke', 'none');

    const linkGroup = zoomLayer.append('g').attr('class', 'links');
    
    // ジャンル関係用の二重線を先に描画
    const genreLinks = linkGroup
      .selectAll<SVGLineElement, GraphEdge>('line.genre-bg')
      .data(links.filter(d => d.kind === 'genre'))
      .join('line')
      .attr('class', 'genre-bg')
      .attr('stroke', '#8b5cf6')
      .attr('stroke-width', (d) => {
        const source = typeof d.source === 'string' ? d.source : String(d.source);
        const target = typeof d.target === 'string' ? d.target : String(d.target);
        
        if (selectedNodeId && focusedNodes.has(source) && focusedNodes.has(target)) {
          return 5; // 選択時は太く
        }
        return 3.5;
      })
      .attr('opacity', (d) => {
        const source = typeof d.source === 'string' ? d.source : String(d.source);
        const target = typeof d.target === 'string' ? d.target : String(d.target);
        
        if (selectedNodeId && (!focusedNodes.has(source) || !focusedNodes.has(target))) {
          return 0.1;
        }
        return 0.3;
      });
    
    const genreLinksInner = linkGroup
      .selectAll<SVGLineElement, GraphEdge>('line.genre-inner')
      .data(links.filter(d => d.kind === 'genre'))
      .join('line')
      .attr('class', 'genre-inner')
      .attr('stroke', '#ffffff')
      .attr('stroke-width', (d) => {
        const source = typeof d.source === 'string' ? d.source : String(d.source);
        const target = typeof d.target === 'string' ? d.target : String(d.target);
        
        if (selectedNodeId && focusedNodes.has(source) && focusedNodes.has(target)) {
          return 2;
        }
        return 1.5;
      })
      .attr('opacity', (d) => {
        const source = typeof d.source === 'string' ? d.source : String(d.source);
        const target = typeof d.target === 'string' ? d.target : String(d.target);
        
        if (selectedNodeId && (!focusedNodes.has(source) || !focusedNodes.has(target))) {
          return 0.1;
        }
        return 0.8;
      });
    
    // その他のリンク
    const otherLinks = linkGroup
      .selectAll<SVGLineElement, GraphEdge>('line.other')
      .data(links.filter(d => d.kind !== 'genre'))
      .join('line')
      .attr('class', 'other')
      .attr('stroke-width', (d) => {
        const style = getLinkStyle(d);
        const source = typeof d.source === 'string' ? d.source : String(d.source);
        const target = typeof d.target === 'string' ? d.target : String(d.target);
        
        if (selectedNodeId && focusedNodes.has(source) && focusedNodes.has(target)) {
          return style.strokeWidth * 1.5;
        }
        return style.strokeWidth;
      })
      .attr('stroke', (d) => {
        const source = typeof d.source === 'string' ? d.source : String(d.source);
        const target = typeof d.target === 'string' ? d.target : String(d.target);
        
        if (selectedNodeId && (!focusedNodes.has(source) || !focusedNodes.has(target))) {
          return '#374151';
        }
        return getLinkStroke(d);
      })
      .attr('stroke-dasharray', (d) => getLinkStyle(d).strokeDasharray)
      .attr('marker-end', (d) => {
        const style = getLinkStyle(d);
        return style.marker || '';
      })
      .attr('opacity', (d) => {
        const source = typeof d.source === 'string' ? d.source : String(d.source);
        const target = typeof d.target === 'string' ? d.target : String(d.target);
        
        if (selectedNodeId && (!focusedNodes.has(source) || !focusedNodes.has(target))) {
          return 0.2;
        }
        return 0.8;
      });
    
    // すべてのリンクをまとめて管理
    const allLinks = {
      genre: { bg: genreLinks, inner: genreLinksInner },
      others: otherLinks
    };

    // ノードグループを作成
    const nodeGroup = zoomLayer.append('g').attr('class', 'nodes');
    
    // 各ノードに対してSVG要素を作成
    const node = nodeGroup
      .selectAll<SVGGElement, D3Node>('g')
      .data(nodes)
      .join('g')
      .attr('class', 'node-group');
    
    // ノードの形状とサイズを設定
    node.each(function(d) {
      const group = d3.select(this);
      const shape = getNodeShape(d);
      const dynamicSize = getNodeSize(d, links);
      const radius = d.id === selectedNodeId ? dynamicSize * 1.5 : 
                    (selectedNodeId && focusedNodes.has(d.id) ? dynamicSize * 1.2 : dynamicSize);
      
      // 既存の要素をクリア
      group.selectAll('*').remove();
      
      const strokeWidth = d.id === selectedNodeId ? 3 : (d.id === keyboardFocusNodeId ? 2 : 1.5);
      const strokeColor = d.id === selectedNodeId ? '#e879f9' : (d.id === keyboardFocusNodeId ? '#fff' : '#000');
      const opacity = !selectedNodeId || focusedNodes.has(d.id) ? 1 : 0.15;
      
      // 形状に応じてSVG要素を作成
      switch (shape) {
        case 'circle':
          group.append('circle')
            .attr('r', radius)
            .attr('fill', getNodeColor(d))
            .attr('stroke', strokeColor)
            .attr('stroke-width', strokeWidth)
            .attr('opacity', opacity);
          break;
          
        case 'rect':
          const rectSize = radius * 1.4;
          group.append('rect')
            .attr('x', -rectSize/2)
            .attr('y', -rectSize/2)
            .attr('width', rectSize)
            .attr('height', rectSize)
            .attr('rx', 2)
            .attr('fill', getNodeColor(d))
            .attr('stroke', strokeColor)
            .attr('stroke-width', strokeWidth)
            .attr('opacity', opacity);
          break;
          
        case 'hexagon':
          const hexRadius = radius * 1.2;
          const hexPoints = Array.from({length: 6}, (_, i) => {
            const angle = (i * Math.PI * 2) / 6;
            return [hexRadius * Math.cos(angle), hexRadius * Math.sin(angle)];
          });
          group.append('polygon')
            .attr('points', hexPoints.map(p => p.join(',')).join(' '))
            .attr('fill', getNodeColor(d))
            .attr('stroke', strokeColor)
            .attr('stroke-width', strokeWidth)
            .attr('opacity', opacity);
          break;
          
        case 'triangle':
          const triRadius = radius * 1.3;
          const triPoints = [
            [0, -triRadius],
            [triRadius * 0.866, triRadius * 0.5],
            [-triRadius * 0.866, triRadius * 0.5]
          ];
          group.append('polygon')
            .attr('points', triPoints.map(p => p.join(',')).join(' '))
            .attr('fill', getNodeColor(d))
            .attr('stroke', strokeColor)
            .attr('stroke-width', strokeWidth)
            .attr('opacity', opacity);
          break;
          
        case 'diamond':
          const diaRadius = radius * 1.2;
          const diaPoints = [
            [0, -diaRadius],
            [diaRadius, 0],
            [0, diaRadius],
            [-diaRadius, 0]
          ];
          group.append('polygon')
            .attr('points', diaPoints.map(p => p.join(',')).join(' '))
            .attr('fill', getNodeColor(d))
            .attr('stroke', strokeColor)
            .attr('stroke-width', strokeWidth)
            .attr('opacity', opacity);
          break;
          
        default:
          group.append('circle')
            .attr('r', radius)
            .attr('fill', getNodeColor(d))
            .attr('stroke', strokeColor)
            .attr('stroke-width', strokeWidth)
            .attr('opacity', opacity);
      }
      
      // 影の効果を追加
      group.append('defs')
        .append('filter')
        .attr('id', `shadow-${d.id}`)
        .append('feDropShadow')
        .attr('dx', 0.5)
        .attr('dy', 0.5)
        .attr('stdDeviation', 1)
        .attr('flood-opacity', 0.3);
        
      group.select('circle, rect, polygon')
        .attr('filter', `url(#shadow-${d.id})`);
    })
    
    // インタラクションを追加
    .attr('role', 'button')
    .attr('tabindex', -1)
    .attr('aria-selected', (d) => String(d.id === selectedNodeId))
    .attr('aria-label', (d) => {
      const deg = degreeMap.get(d.id) ?? 0;
      const cat = d.category || d.type || 'node';
      return `${d.title}, ${cat}, ${deg} connections`;
    })
      .attr('fill', (d) => getNodeColor(d))
      .attr('opacity', (d) => {
        if (!selectedNodeId || focusedNodes.has(d.id)) return 1;
        return 0.15;
      })
      .attr('stroke-width', (d) => (d.id === selectedNodeId ? 3 : d.id === keyboardFocusNodeId ? 2 : 1.5))
      .attr('stroke', (d) => (d.id === selectedNodeId ? '#e879f9' : d.id === keyboardFocusNodeId ? '#fff' : '#000'))
      .attr('role', 'button')
      .attr('tabindex', -1)
      .attr('aria-selected', (d) => String(d.id === selectedNodeId))
      .attr('aria-label', (d) => {
        const deg = degreeMap.get(d.id) ?? 0;
        const cat = d.category || d.type || 'node';
        return `${d.title}, ${cat}, ${deg} connections`;
      })
      .call(
        d3
          .drag<SVGGElement, GraphNode>()
          .on('start', (event, d) => {
            if (!event.active) simulation.alphaTarget(0.3).restart();
            // @ts-expect-error d3 typings
            d.fx = d.x;
            // @ts-expect-error d3 typings
            d.fy = d.y;
          })
          .on('drag', (event, d) => {
            // @ts-expect-error d3 typings
            d.fx = event.x;
            // @ts-expect-error d3 typings
            d.fy = event.y;
          })
          .on('end', (event) => {
            if (!event.active) simulation.alphaTarget(0);
            // leave fixed positions to keep manual layout adjustments
          })
      )
      .on('pointerdown', (event: PointerEvent) => {
        // Prevent initiating pan when interacting with a node
        event.stopPropagation();
      })
      .on('click', (event: MouseEvent, d: GraphNode) => {
        // Ensure click selects even if drag slightly occurred
        event.stopPropagation();
        onSelectNode?.(d);
      })
      .on('mouseenter', (event: MouseEvent, d: GraphNode) => {
        setHoveredNode(d.id);
        const self = d3.select<SVGGElement, D3Node>(event.currentTarget as SVGGElement);
        if (d.id !== selectedNodeId) {
          self.select('circle, rect, polygon').attr('stroke', '#fff').attr('stroke-width', 2);
        }
        // Freeze node to prevent it from escaping under the cursor
        // @ts-expect-error d3 simulation augments nodes
        d.fx = d.x;
        // @ts-expect-error d3 simulation augments nodes
        d.fy = d.y;
      })
      .on('mouseleave', (event: MouseEvent, d: GraphNode) => {
        setHoveredNode(null);
        const self = d3.select<SVGGElement, D3Node>(event.currentTarget as SVGGElement);
        if (d.id !== selectedNodeId) {
          const strokeColor = d.id === keyboardFocusNodeId ? '#fff' : '#000';
          const strokeWidth = d.id === keyboardFocusNodeId ? 2 : 1.5;
          self.select('circle, rect, polygon').attr('stroke', strokeColor).attr('stroke-width', strokeWidth);
        }
        // Keep fixed for stability; we can release in future if needed
      });

    const text = zoomLayer
      .append('g')
      .selectAll<SVGTextElement, D3Node>('text')
      .data(nodes)
      .join('text')
      .text((d) => d.title)
      .attr('font-size', (d) => {
        if (d.id === selectedNodeId) return 12;
        if (selectedNodeId && focusedNodes.has(d.id)) return 11;
        return 10;
      })
      .attr('dx', 10)
      .attr('dy', 4)
      .attr('fill', (d) => {
        if (!selectedNodeId || focusedNodes.has(d.id)) return '#e2e8f0';
        return '#64748b';
      })
      .attr('font-weight', (d) => d.id === selectedNodeId ? 'bold' : 'normal')
      .style('pointer-events', 'none');

    const simulation = d3
      .forceSimulation<D3Node>(nodes)
      .force(
        'link',
        d3
          .forceLink<D3Node, D3Link>(links)
          .id((d) => d.id)
          .distance(60)
          .strength(0.08)
      )
      .force('charge', d3.forceManyBody().strength(-120))
      .force('center', d3.forceCenter(canvasSize.width / 2, canvasSize.height / 2))
      .force('collision', d3.forceCollide<D3Node>().radius((d) => Math.max(10, getNodeSize(d, links) + 6)));

    let tickCount = 0;
    simulation.on('tick', () => {
      // ジャンルリンクの更新
      allLinks.genre.bg
        .attr('x1', (d) => ((d.source as D3Node).x ?? 0))
        .attr('y1', (d) => ((d.source as D3Node).y ?? 0))
        .attr('x2', (d) => ((d.target as D3Node).x ?? 0))
        .attr('y2', (d) => ((d.target as D3Node).y ?? 0));
        
      allLinks.genre.inner
        .attr('x1', (d) => ((d.source as D3Node).x ?? 0))
        .attr('y1', (d) => ((d.source as D3Node).y ?? 0))
        .attr('x2', (d) => ((d.target as D3Node).x ?? 0))
        .attr('y2', (d) => ((d.target as D3Node).y ?? 0));
        
      // その他のリンクの更新
      allLinks.others
        .attr('x1', (d) => ((d.source as D3Node).x ?? 0))
        .attr('y1', (d) => ((d.source as D3Node).y ?? 0))
        .attr('x2', (d) => ((d.target as D3Node).x ?? 0))
        .attr('y2', (d) => ((d.target as D3Node).y ?? 0));

      node
        .attr('transform', (d) => `translate(${d.x ?? 0}, ${d.y ?? 0})`);
      text
        .attr('x', (d) => (d.x ?? 0))
        .attr('y', (d) => (d.y ?? 0));

      tickCount += 1;
      if (simulation.alpha() < 0.03 || tickCount > 300) {
        simulation.stop();
      }
    });

    const zoomBehavior = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.25, 4])
      .on('zoom', (event) => {
        transformRef.current = event.transform;
        zoomLayer.attr('transform', event.transform.toString());
      });
    zoomBehaviorRef.current = zoomBehavior;

    svg.call(zoomBehavior as unknown as (selection: d3.Selection<SVGSVGElement, unknown, null, undefined>) => void);
    // Restore previous transform
    svg.call(zoomBehavior.transform, transformRef.current);

    return () => {
      simulation.stop();
    };
  }, [links, nodes, canvasSize.width, canvasSize.height, onSelectNode, selectedNodeId, focusedNodes, keyboardFocusNodeId, degreeMap]);
  
  // ツールチップ
  const tooltip = useMemo(() => {
    if (!hoveredNode) return null;
    const node = nodes.find(n => n.id === hoveredNode);
    if (!node) return null;
    
    const connectedCount = links.filter(l => {
      const source = typeof l.source === 'string' ? l.source : String(l.source);
      const target = typeof l.target === 'string' ? l.target : String(l.target);
      return source === node.id || target === node.id;
    }).length;
    
    return {
      ...node,
      connections: connectedCount
    };
  }, [hoveredNode, nodes, links]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full relative outline-none"
      tabIndex={0}
      role="application"
      aria-label="音楽知識グラフ"
      onKeyDown={(e) => {
        const currentId = keyboardFocusNodeId || selectedNodeId || (nodes[0]?.id ?? null);
        if (!currentId) return;
        const setNext = (nextId: string | null) => {
          if (!nextId) return;
          setKeyboardFocusNodeId(nextId);
        };

        if (e.key === 'Enter' || e.key === ' ') {
          const node = nodes.find(n => n.id === currentId);
          if (node) onSelectNode?.(node);
          e.preventDefault();
          return;
        }
        if (e.key === 'Escape') {
          onSelectNode?.(null);
          e.preventDefault();
          return;
        }
        if (e.key === '1' || e.key === '2' || e.key === '3') {
          setFocusDepth(Number(e.key));
          e.preventDefault();
          return;
        }
        if ((e.key === 'z' || e.key === 'Z') && svgRef.current && zoomBehaviorRef.current) {
          const svg = d3.select(svgRef.current);
          svg.transition().duration(120).call(zoomBehaviorRef.current.scaleBy, 1.2);
          e.preventDefault();
          return;
        }
        if ((e.key === 'x' || e.key === 'X') && svgRef.current && zoomBehaviorRef.current) {
          const svg = d3.select(svgRef.current);
          svg.transition().duration(120).call(zoomBehaviorRef.current.scaleBy, 0.83);
          e.preventDefault();
          return;
        }

        const neighbors = Array.from(neighborMap.get(currentId) ?? []);
        if (neighbors.length === 0) {
          const ids = nodes.map(n => n.id);
          const idx = ids.indexOf(currentId);
          const nextIdx = (idx + 1) % ids.length;
          setNext(ids[nextIdx]);
          e.preventDefault();
          return;
        }
        // For simplicity, use arrow keys to cycle neighbors
        const next = neighbors[0];
        setNext(next);
        e.preventDefault();
      }}
    >
      <svg
        ref={svgRef}
        width={canvasSize.width}
        height={canvasSize.height}
        className="w-full h-full rounded-lg"
        data-testid="graph-view"
        role="img"
        aria-label="音楽知識グラフ"
        style={{ backgroundColor: 'var(--bg-primary)'}}
      />
      
      {/* Enhanced Controls */}
      <div className="absolute top-4 right-4 flex flex-col gap-3">
        {/* Focus Depth */}
        {selectedNodeId && (
          <Card className="bg-background/95 backdrop-blur-sm border-border p-4 animate-in slide-in-from-right">
            <label className="text-xs font-medium text-muted-foreground mb-3 block">Focus Depth</label>
            <div className="flex items-center gap-2">
              {[1, 2, 3].map(depth => (
                <Button
                  key={depth}
                  variant={focusDepth === depth ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFocusDepth(depth)}
                  className="w-8 h-8 p-0 text-xs"
                  aria-label={`Focus depth ${depth}`}
                >
                  {depth}
                </Button>
              ))}
            </div>
          </Card>
        )}
        
        {/* Zoom Controls */}
        <Card className="bg-background/95 backdrop-blur-sm border-border p-2">
          <div className="flex flex-col gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (svgRef.current && zoomBehaviorRef.current) {
                  const svg = d3.select(svgRef.current);
                  svg.transition().duration(150).call(zoomBehaviorRef.current.scaleBy, 1.5);
                }
              }}
              className="p-2"
              aria-label="ズームイン"
            >
              <ZoomIn className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (svgRef.current && zoomBehaviorRef.current) {
                  const svg = d3.select(svgRef.current);
                  svg.transition().duration(150).call(zoomBehaviorRef.current.scaleBy, 0.67);
                }
              }}
              className="p-2"
              aria-label="ズームアウト"
            >
              <ZoomOut className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (svgRef.current && zoomBehaviorRef.current) {
                  const svg = d3.select(svgRef.current);
                  svg.transition().duration(150).call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
                  transformRef.current = d3.zoomIdentity;
                }
              }}
              className="p-2"
              aria-label="リセット"
            >
              <Maximize className="w-4 h-4" />
            </Button>
            <Button
              variant={showMinimap ? "default" : "ghost"}
              size="sm"
              onClick={() => setShowMinimap(!showMinimap)}
              className="p-2"
              aria-label="ミニマップ切替"
            >
              <MapIcon className="w-4 h-4" />
            </Button>
          </div>
        </Card>
      </div>
      
      {/* Graph Minimap */}
      {showMinimap && (
        <Card className="absolute top-20 left-4 bg-background/95 backdrop-blur-sm border-border p-3 w-48 h-32 animate-in slide-in-from-left">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-medium text-muted-foreground">ミニマップ</h4>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowMinimap(false)}
              className="h-5 w-5 p-0"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
          <div 
            className="relative w-full h-20 border border-border rounded overflow-hidden cursor-pointer"
            onClick={(e) => {
              if (!svgRef.current || !zoomBehaviorRef.current) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const x = (e.clientX - rect.left) / rect.width * canvasSize.width;
              const y = (e.clientY - rect.top) / rect.height * canvasSize.height;
              
              // Pan to clicked position
              const svg = d3.select(svgRef.current);
              const newTransform = d3.zoomIdentity
                .translate(-x * transformRef.current.k + canvasSize.width / 2, -y * transformRef.current.k + canvasSize.height / 2)
                .scale(transformRef.current.k);
              svg.transition().duration(300).call(zoomBehaviorRef.current.transform, newTransform);
            }}
          >
            <svg
              width="100%"
              height="100%"
              viewBox={`0 0 ${canvasSize.width} ${canvasSize.height}`}
              className="bg-muted/20"
            >
              {/* Minimap Links */}
              {links.map((link, i) => {
                const source = typeof link.source === 'object' ? link.source : nodes.find(n => n.id === link.source);
                const target = typeof link.target === 'object' ? link.target : nodes.find(n => n.id === link.target);
                if (!source || !target) return null;
                return (
                  <line
                    key={i}
                    x1={source.x ?? 0}
                    y1={source.y ?? 0}
                    x2={target.x ?? 0}
                    y2={target.y ?? 0}
                    stroke="#374151"
                    strokeWidth="0.5"
                    opacity="0.3"
                  />
                );
              })}
              {/* Minimap Nodes */}
              {nodes.map(node => {
                const shape = getNodeShape(node);
                const size = node.id === selectedNodeId ? 3 : 2;
                const fill = getNodeColor(node);
                const opacity = node.id === selectedNodeId ? 1 : 0.6;
                const stroke = node.id === selectedNodeId ? '#e879f9' : 'none';
                const strokeWidth = node.id === selectedNodeId ? 1 : 0;
                
                const handleClick = (e: React.MouseEvent) => {
                  e.stopPropagation();
                  onSelectNode?.(node);
                  
                  // Center the main graph on this node
                  if (svgRef.current && zoomBehaviorRef.current && node.x !== undefined && node.y !== undefined) {
                    const svg = d3.select(svgRef.current);
                    const newTransform = d3.zoomIdentity
                      .translate(-node.x * transformRef.current.k + canvasSize.width / 2, -node.y * transformRef.current.k + canvasSize.height / 2)
                      .scale(transformRef.current.k);
                    svg.transition().duration(400).call(zoomBehaviorRef.current.transform, newTransform);
                  }
                };
                
                const commonProps = {
                  fill,
                  opacity,
                  stroke,
                  strokeWidth,
                  className: "cursor-pointer",
                  onClick: handleClick
                };
                
                switch (shape) {
                  case 'rect':
                    return (
                      <rect
                        key={node.id}
                        {...commonProps}
                        x={(node.x ?? 0) - size}
                        y={(node.y ?? 0) - size}
                        width={size * 2}
                        height={size * 2}
                        rx={0.5}
                      />
                    );
                  case 'hexagon':
                    const hexPoints = Array.from({length: 6}, (_, i) => {
                      const angle = (i * Math.PI * 2) / 6;
                      return [(node.x ?? 0) + size * Math.cos(angle), (node.y ?? 0) + size * Math.sin(angle)];
                    });
                    return (
                      <polygon
                        key={node.id}
                        {...commonProps}
                        points={hexPoints.map(p => p.join(',')).join(' ')}
                      />
                    );
                  case 'triangle':
                    const triPoints = [
                      [(node.x ?? 0), (node.y ?? 0) - size],
                      [(node.x ?? 0) + size * 0.866, (node.y ?? 0) + size * 0.5],
                      [(node.x ?? 0) - size * 0.866, (node.y ?? 0) + size * 0.5]
                    ];
                    return (
                      <polygon
                        key={node.id}
                        {...commonProps}
                        points={triPoints.map(p => p.join(',')).join(' ')}
                      />
                    );
                  case 'diamond':
                    const diaPoints = [
                      [(node.x ?? 0), (node.y ?? 0) - size],
                      [(node.x ?? 0) + size, (node.y ?? 0)],
                      [(node.x ?? 0), (node.y ?? 0) + size],
                      [(node.x ?? 0) - size, (node.y ?? 0)]
                    ];
                    return (
                      <polygon
                        key={node.id}
                        {...commonProps}
                        points={diaPoints.map(p => p.join(',')).join(' ')}
                      />
                    );
                  default:
                    return (
                      <circle
                        key={node.id}
                        {...commonProps}
                        cx={node.x ?? 0}
                        cy={node.y ?? 0}
                        r={size}
                      />
                    );
                }
              })}
              {/* Viewport Indicator */}
              <rect
                x={Math.max(0, -transformRef.current.x / transformRef.current.k)}
                y={Math.max(0, -transformRef.current.y / transformRef.current.k)}
                width={canvasSize.width / transformRef.current.k}
                height={canvasSize.height / transformRef.current.k}
                fill="none"
                stroke="#e879f9"
                strokeWidth="2"
                opacity="0.8"
                rx="2"
              />
            </svg>
            {/* Minimap instructions */}
            <div className="absolute bottom-1 left-1 right-1">
              <div className="text-xs text-muted-foreground/70 text-center">
                クリックで移動
              </div>
            </div>
          </div>
        </Card>
      )}
      
      {/* Enhanced Node Tooltip */}
      {tooltip && (
        <Card className="absolute bottom-6 left-6 bg-background/95 backdrop-blur-sm border-border p-5 max-w-xs animate-in fade-in slide-in-from-bottom" role="status" aria-live="polite">
          <div className="flex items-start justify-between gap-3 mb-2">
            <h3 className="font-semibold text-sm flex-1 min-w-0">{tooltip.title}</h3>
            <Badge variant="secondary" className={`badge-${tooltip.category || tooltip.type} flex-shrink-0`}>
              {tooltip.category || tooltip.type}
            </Badge>
          </div>
          <div className="flex items-center gap-4 text-xs text-muted-foreground mb-2">
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-primary" />
              {tooltip.connections} connections
            </div>
          </div>
          {tooltip.tags && tooltip.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {tooltip.tags.slice(0, 4).map(tag => (
                <Badge key={tag} variant="outline" className="text-xs">
                  {tag}
                </Badge>
              ))}
              {tooltip.tags.length > 4 && (
                <Badge variant="outline" className="text-xs">
                  +{tooltip.tags.length - 4}
                </Badge>
              )}
            </div>
          )}
        </Card>
      )}
      
      {/* Enhanced Legend */}
      <Card className="absolute bottom-6 right-6 bg-background/95 backdrop-blur-sm border-border p-4 max-w-xs">
        {/* Node Categories */}
        <h4 className="text-xs font-semibold mb-3 text-muted-foreground">Node Types</h4>
        <div className="space-y-1.5 mb-4">
          {[
            { name: 'artist', color: '#3b82f6', shape: '●' },
            { name: 'album/track', color: '#10b981', shape: '■' },
            { name: 'movement', color: '#8b5cf6', shape: '⬢' },
            { name: 'technology', color: '#f97316', shape: '▲' },
            { name: 'history/era', color: '#ef4444', shape: '♦' },
            { name: 'genre', color: '#06b6d4', shape: '●' }
          ].map(category => (
            <div key={category.name} className="flex items-center gap-2">
              <div 
                className="w-3 h-3 flex items-center justify-center text-xs font-bold flex-shrink-0" 
                style={{ color: category.color }}
              >
                {category.shape}
              </div>
              <span className="text-xs capitalize text-foreground font-medium text-left">
                {category.name}
              </span>
            </div>
          ))}
        </div>
        
        {/* Edge Types */}
        <h4 className="text-xs font-semibold mb-3 text-muted-foreground border-t border-border pt-3">Edge Types</h4>
        <div className="space-y-1.5">
          {[
            { name: 'influence', color: '#ef4444', style: '→', desc: 'solid arrow' },
            { name: 'chronology', color: '#3b82f6', style: '⇢', desc: 'dotted arrow' },
            { name: 'genre', color: '#8b5cf6', style: '═', desc: 'double line' },
            { name: 'reference', color: '#6b7280', style: '─', desc: 'thin line' }
          ].map(edge => (
            <div key={edge.name} className="flex items-center gap-2">
              <div 
                className="w-3 h-3 flex items-center justify-center text-xs font-bold flex-shrink-0" 
                style={{ color: edge.color }}
              >
                {edge.style}
              </div>
              <span className="text-xs capitalize text-foreground font-medium">
                {edge.name}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

