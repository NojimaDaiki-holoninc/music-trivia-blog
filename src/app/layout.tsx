import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Bebas_Neue } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

const bebasNeue = Bebas_Neue({
  variable: "--font-bebas-neue",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: '音楽知識グラフ | ツェッテルカステン',
  description: '相互に繋がった音楽の知識を探索するグラフベースのノートシステム。アーティスト、ジャンル、楽曲の関係性を視覚的に発見できます。',
  keywords: ['音楽', 'ツェッテルカステン', 'ナレッジグラフ', 'アーティスト', 'ジャンル', 'DMX', 'ヒップホップ'],
  authors: [{ name: '音楽知識グラフ' }],
  creator: '音楽知識グラフ',
  publisher: '音楽知識グラフ',
  openGraph: {
    title: '音楽知識グラフ | ツェッテルカステン',
    description: '相互に繋がった音楽の知識を探索するグラフベースのノートシステム',
    type: 'website',
    locale: 'ja_JP',
    siteName: '音楽知識グラフ',
  },
  twitter: {
    card: 'summary_large_image',
    title: '音楽知識グラフ | ツェッテルカステン',
    description: '相互に繋がった音楽の知識を探索するグラフベースのノートシステム',
    creator: '@music_knowledge',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} ${bebasNeue.variable} antialiased`}
      >
        <ThemeProvider
          defaultTheme="system"
          storageKey="ui-theme"
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
