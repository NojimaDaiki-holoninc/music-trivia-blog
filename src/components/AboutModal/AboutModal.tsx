'use client';

import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Music,
  Network,
  Search,
  Filter,
  Keyboard,
  ExternalLink,
  Heart,
  Code
} from 'lucide-react';

interface AboutModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({
  isOpen,
  onOpenChange,
}) => {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Music className="h-6 w-6 text-primary" />
            音楽知識グラフについて
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Overview */}
          <section>
            <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
              <Network className="h-5 w-5" />
              概要
            </h3>
            <p className="text-muted-foreground leading-relaxed">
              音楽知識グラフは、音楽に関する知識を<strong>ツェッテルカステン（Zettelkasten）</strong>
              方式で整理・探索できるシステムです。アーティスト、ジャンル、楽曲、音楽理論などの
              情報を相互に関連づけ、視覚的なグラフとして表現することで、
              新しい発見と深い理解を促します。
            </p>
          </section>

          {/* Features */}
          <section>
            <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
              <Search className="h-5 w-5" />
              主な機能
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <Network className="h-4 w-4 mt-1 text-blue-600" />
                  <div>
                    <h4 className="font-medium">インタラクティブグラフ</h4>
                    <p className="text-sm text-muted-foreground">
                      ノード間の関係性を視覚的に探索
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Search className="h-4 w-4 mt-1 text-green-600" />
                  <div>
                    <h4 className="font-medium">全文検索</h4>
                    <p className="text-sm text-muted-foreground">
                      タイトル、内容、タグを横断検索
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Filter className="h-4 w-4 mt-1 text-purple-600" />
                  <div>
                    <h4 className="font-medium">高度なフィルタ</h4>
                    <p className="text-sm text-muted-foreground">
                      カテゴリ、年代、信頼度で絞り込み
                    </p>
                  </div>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <Music className="h-4 w-4 mt-1 text-yellow-600" />
                  <div>
                    <h4 className="font-medium">音楽専門</h4>
                    <p className="text-sm text-muted-foreground">
                      アーティスト、ジャンル、楽曲情報
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Code className="h-4 w-4 mt-1 text-indigo-600" />
                  <div>
                    <h4 className="font-medium">マークダウン対応</h4>
                    <p className="text-sm text-muted-foreground">
                      構造化されたノート記述
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Heart className="h-4 w-4 mt-1 text-red-600" />
                  <div>
                    <h4 className="font-medium">オープンソース</h4>
                    <p className="text-sm text-muted-foreground">
                      自由に利用・改変可能
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Keyboard Shortcuts */}
          <section>
            <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
              <Keyboard className="h-5 w-5" />
              キーボードショートカット
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="flex items-center justify-between p-2 rounded bg-muted/30">
                <span className="text-sm">検索フォーカス</span>
                <kbd className="px-2 py-1 bg-background border rounded text-xs">/</kbd>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-muted/30">
                <span className="text-sm">コマンドパレット</span>
                <kbd className="px-2 py-1 bg-background border rounded text-xs">⌘K</kbd>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-muted/30">
                <span className="text-sm">高度な検索</span>
                <kbd className="px-2 py-1 bg-background border rounded text-xs">⌘⇧K</kbd>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-muted/30">
                <span className="text-sm">ヘルプ</span>
                <kbd className="px-2 py-1 bg-background border rounded text-xs">?</kbd>
              </div>
            </div>
          </section>

          {/* Categories */}
          <section>
            <h3 className="text-lg font-semibold mb-3">カテゴリー</h3>
            <div className="flex flex-wrap gap-2">
              <Badge className="badge-artist">アーティスト</Badge>
              <Badge className="badge-genre">ジャンル</Badge>
              <Badge className="badge-technology">テクノロジー</Badge>
              <Badge className="badge-history">歴史</Badge>
              <Badge className="badge-theory">理論</Badge>
              <Badge className="badge-movement">ムーブメント</Badge>
            </div>
          </section>

          {/* Usage Tips */}
          <section>
            <h3 className="text-lg font-semibold mb-3">使い方のヒント</h3>
            <div className="space-y-3 text-sm text-muted-foreground">
              <div className="flex items-start gap-2">
                <span className="font-medium text-primary">1.</span>
                <span>検索バーまたは「/」キーで即座にノートを検索できます</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="font-medium text-primary">2.</span>
                <span>グラフのノードをクリックして詳細を表示、ドラッグして配置を調整</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="font-medium text-primary">3.</span>
                <span>左パネルの統計をクリックしてカテゴリ別にフィルタリング</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="font-medium text-primary">4.</span>
                <span>Reader Modeで集中してノートを読むことができます</span>
              </div>
            </div>
          </section>

          {/* Technology */}
          <section>
            <h3 className="text-lg font-semibold mb-3">技術スタック</h3>
            <div className="flex flex-wrap gap-2 text-sm">
              <Badge variant="secondary">Next.js 15</Badge>
              <Badge variant="secondary">React 19</Badge>
              <Badge variant="secondary">TypeScript</Badge>
              <Badge variant="secondary">D3.js</Badge>
              <Badge variant="secondary">Tailwind CSS</Badge>
              <Badge variant="secondary">Radix UI</Badge>
            </div>
          </section>

          {/* Footer */}
          <div className="flex items-center justify-between pt-6 border-t">
            <p className="text-xs text-muted-foreground">
              © 2025 音楽知識グラフ - オープンソースプロジェクト
            </p>
            <Button variant="ghost" size="sm" asChild>
              <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2">
                <ExternalLink className="h-3 w-3" />
                GitHub
              </a>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};