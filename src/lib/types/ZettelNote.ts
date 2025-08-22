export type ZettelCategory = 'artist' | 'album' | 'track' | 'movement' | 'era' | 'event' | 'genre' | 'technology' | 'theory' | 'history';
export type NoteKind = 'permanent' | 'literature' | 'fleeting' | 'structure' | 'misc';

export interface ZettelSource {
  url: string;
  title: string;
  author?: string;
  date?: string;
  credibility: string;
}

export interface ZettelNote {
  // 基本情報
  id: string; // Format: YYYYMMDDNNNN-slug
  title: string; // 日本語タイトル
  title_en: string; // 英語タイトル
  content: string; // Markdown形式の本文

  // 分類情報
  tags: string[];
  category: ZettelCategory;
  kind?: NoteKind; // Zettelkasten ノート種別（任意）

  // 関連情報
  links: string[]; // 他ノートへのリンクID（本文とfrontmatterから抽出）
  backlinks?: string[]; // 被リンク（自動生成）

  // メタデータ
  metadata: {
    artists?: string[];
    year?: number | { start: number; end: number };
    genre?: string[];
    location?: string;
    movements?: string[];
    instruments?: string[];
    labels?: string[];
    confidence: number; // 0-1
    source_quality: 'high' | 'medium' | 'low';
  };

  // 出典情報
  sources?: ZettelSource[];

  // システム情報
  created: Date;
  updated: Date;
}

export type GraphNodeType =
  | 'artist'
  | 'album'
  | 'track'
  | 'movement'
  | 'technology'
  | 'theory'
  | 'era'
  | 'event'
  | 'generic';

export interface GraphNode {
  id: string;
  title: string;
  category?: ZettelCategory;
  type?: GraphNodeType;
  size: number;
  tags?: string[];
  year?: number;
}

export type EdgeKind = 'reference' | 'influence' | 'chronology' | 'genre';

export interface GraphEdge {
  source: string;
  target: string;
  kind: EdgeKind;
  weight?: number;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

