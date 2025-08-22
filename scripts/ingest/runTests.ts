#!/usr/bin/env tsx
import fs from 'fs/promises';
import path from 'path';
import { setCallModelOverride, processFile } from './generateNotes';

const ROOT = process.cwd();
const INGEST_DIR = path.join(ROOT, 'scripts', 'ingest');
const INPUT_DIR = path.join(INGEST_DIR, 'input');
const NOTES_DIR = path.join(ROOT, 'content', 'notes');

function synthSourceA() {
  return `DMXの90年代後半の代表曲を振り返る。1998年のシングル「How's It Goin' Down」は『It's Dark and Hell Is Hot』からのカットで、ストリート寄りの語り口とメロディアスなフックで知られる。一方、「Prayer II / Ready to Meet Him」は1998年末のアルバムからで、祈りと自己省察をテーマ化したトラックとしてしばしば言及される。
- 年: 1998
- レーベル: Def Jam, Ruff Ryders
- 出身: New York
引用: 「彼の祈りの曲は、ハードコアとスピリチュアリティの両立を象徴した。」`;
}

function synthSourceB() {
  return `DMXのDef Jam時代（1998–2003）は、東海岸ヒップホップの商業的躍進期と重なる。Ruff Rydersとの連携が象徴的で、複数作が全米チャート上位に入った。
期間: 1998–2003
レーベル: Def Jam, Ruff Ryders
ムーブメント: East Coast hip hop`;
}

function synthSourceC() {
  return `Please translate the lyrics of DMX “Prayer II / Ready to Meet Him” into Japanese.

[Intro]
Father, I speak with a humble heart.

[Verse 1]
I walk through shadows, searching for a sign.

[Chorus]
Guide me when I'm lost.

[Verse 2]
My trials weigh heavy, but faith lifts me.

[Outro]
Ready to meet you when the time comes.`;
}

function planOutputFor(source: string): string {
  // Deterministic PLAN per sample based on the test design
  if (source.includes('代表曲を振り返る')) {
    return JSON.stringify({
      songs: [
        { title: "How's It Goin' Down", year: 1998 },
        { title: 'Prayer II / Ready to Meet Him', year: 1998 }
      ],
      themes: [
        '祈りと自己省察',
        'ストリートの語り口とメロディアスなフック',
        '1998年のリリース',
        'Def JamとRuff Ryders所属',
        'ニューヨーク出身'
      ],
      periods: [ { start: 1998, end: 1998, label: '1998 releases' } ],
      entities: [ 'DMX', 'Def Jam', 'Ruff Ryders', 'New York' ],
      must_cover: [ "How's It Goin' Down", 'Prayer II / Ready to Meet Him' ],
      notes: 'Focus on two 1998 tracks by DMX; capture labels, location, and quoted claim.'
    });
  }
  if (source.includes('Def Jam時代（1998–2003）')) {
    return JSON.stringify({
      songs: [],
      themes: [ 'Def Jam時代', 'Ruff Rydersとの連携', '東海岸ヒップホップの商業的躍進', '1998–2003の期間' ],
      periods: [ { start: 1998, end: 2003, label: 'Def Jam era' } ],
      entities: [ 'DMX', 'Def Jam', 'Ruff Ryders', 'East Coast hip hop' ],
      must_cover: [ 'Def Jam時代（1998–2003）' ],
      notes: 'Focus on the Def Jam era periodization, labels, and movement.'
    });
  }
  if (source.includes('Please translate the lyrics')) {
    return JSON.stringify({
      songs: [ { title: 'Prayer II / Ready to Meet Him', year: 0 } ],
      themes: [ '祈り', '自己省察', '導きと信仰' ],
      periods: [],
      entities: [ 'DMX' ],
      must_cover: [ 'Prayer II / Ready to Meet Him', 'Translation mode with Full Translation structure' ],
      notes: 'Translation request for specific song; must produce Full Translation with sections preserved.'
    });
  }
  return JSON.stringify({ songs: [], themes: [], periods: [], entities: [], must_cover: [], notes: '' });
}

function notesOutputFor(source: string): string {
  if (source.includes('代表曲を振り返る')) {
    return JSON.stringify({
      notes: [
        {
          title: "DMX「How's It Goin' Down」（1998）の位置づけ",
          title_en: "DMX - How's It Goin' Down (1998)",
          category: 'history',
          kind: 'permanent',
          tags: ['DMX', '1998', 'single', 'New York', 'Def Jam', 'Ruff Ryders'],
          links: [],
          body: '1998年に発表されたDMXの楽曲「How\'s It Goin\' Down」に関する要点を整理。\n\n## 概要\n- **アーティスト**: DMX\n- **年**: 1998\n- **レーベル**: Def Jam, Ruff Ryders\n- **出身地文脈**: New York\n\n## 特徴\n- 語り口はストリート志向\n- フックはメロディアス\n\n## Excerpts\n> 「1998年のシングル『How\'s It Goin\' Down』は…ストリート寄りの語り口とメロディアスなフックで知られる。」\n',
          artists: ['DMX'],
          year: 1998,
          genre: ['hip hop'],
          location: 'New York, USA',
          movements: ['East Coast hip hop', 'Ruff Ryders'],
          instruments: [],
          labels: ['Def Jam', 'Ruff Ryders'],
          confidence: 0.78,
          source_quality: 'medium',
          sources: [ { url: 'https://example.com/dmx-1998-feature', title: 'DMXの90年代後半の代表曲を振り返る', credibility: 'secondary feature; unclear editorial standards' } ]
        },
        {
          title: 'DMX「Prayer II / Ready to Meet Him」（1998）—祈りと自己省察',
          title_en: 'DMX - Prayer II / Ready to Meet Him (1998)',
          category: 'history',
          kind: 'permanent',
          tags: ['DMX', 'prayer', 'introspection', '1998', 'Def Jam', 'Ruff Ryders'],
          links: [],
          body: '祈りと自己省察を中核テーマに据えたDMXのトラック。\n\n## 概要\n- **アーティスト**: DMX\n- **年**: 1998\n- **レーベル**: Def Jam, Ruff Ryders\n\n## テーマ\n- 祈り\n- 自己省察\n\n## Excerpts\n> 「『Prayer II / Ready to Meet Him』は…祈りと自己省察をテーマ化したトラックとしてしばしば言及される。」\n> 「彼の祈りの曲は、ハードコアとスピリチュアリティの両立を象徴した。」\n',
          artists: ['DMX'],
          year: 1998,
          genre: ['hip hop'],
          location: 'New York, USA',
          movements: ['East Coast hip hop', 'Ruff Ryders'],
          instruments: [],
          labels: ['Def Jam', 'Ruff Ryders'],
          confidence: 0.78,
          source_quality: 'medium',
          sources: [ { url: 'https://example.com/dmx-1998-feature', title: 'DMXの90年代後半の代表曲を振り返る', credibility: 'secondary feature; unclear editorial standards' } ]
        }
      ]
    });
  }
  if (source.includes('Def Jam時代（1998–2003）')) {
    return JSON.stringify({
      notes: [
        {
          title: 'DMXのDef Jam時代（1998–2003）',
          title_en: 'DMX Def Jam Era (1998–2003)',
          category: 'history',
          kind: 'permanent',
          tags: ['DMX', 'Def Jam', 'Ruff Ryders', 'East Coast hip hop', '1998-2003'],
          links: [],
          body: '1998–2003年のDMXの活動期を整理。\n\n## 期間\n- 1998–2003（Def Jam時代）\n\n## レーベルと連携\n- Def Jam\n- Ruff Ryders（連携が象徴的）\n\n## 文脈\n- 東海岸ヒップホップの商業的躍進期と重なる\n- 複数作が全米チャート上位に到達\n\n## Excerpts\n> 「DMXのDef Jam時代（1998–2003）は…東海岸ヒップホップの商業的躍進期と重なる。」\n> 「Ruff Rydersとの連携が象徴的で、複数作が全米チャート上位に入った。」\n',
          artists: ['DMX'],
          year: { start: 1998, end: 2003 } as any,
          genre: ['hip hop'],
          location: 'New York, USA',
          movements: ['East Coast hip hop', 'Ruff Ryders'],
          instruments: [],
          labels: ['Def Jam', 'Ruff Ryders'],
          confidence: 0.75,
          source_quality: 'low',
          sources: [ { url: 'https://example.com/dmx-def-jam-era', title: 'DMXのDef Jam時代（1998–2003）概観', credibility: 'summary; minimal citations' } ]
        }
      ]
    });
  }
  if (source.includes('Please translate the lyrics')) {
    return JSON.stringify({
      notes: [
        {
          title: 'DMX「Prayer II / Ready to Meet Him」歌詞 全文訳（構成付き）',
          title_en: 'DMX - Prayer II / Ready to Meet Him (Full Translation)',
          category: 'history',
          kind: 'literature',
          tags: ['translation', 'DMX', 'prayer', 'faith'],
          links: [],
          body: '## Full Translation\n\n### Intro\n謙虚な心で、父よ、私は語りかける。\n\n### Verse 1\n影の中を歩き、しるしを探している。\n\n### Chorus\n迷うとき、私を導いてほしい。\n\n### Verse 2\n試練は重いが、信仰が私を持ち上げる。\n\n### Outro\n時が来たなら、あなたに会う準備はできている。\n\n## Themes and Motifs\n- 祈りと謙虚さ\n- 試練と導き\n- 信仰による救済\n',
          artists: ['DMX'],
          year: 1998,
          genre: ['hip hop'],
          location: 'New York, USA',
          movements: ['East Coast hip hop'],
          instruments: [],
          labels: [],
          confidence: 0.7,
          source_quality: 'low',
          sources: [ { url: 'https://example.com/request-prayer-ii-translation', title: "Translation request for DMX 'Prayer II / Ready to Meet Him'", credibility: 'user-provided request; no authoritative text' } ]
        }
      ]
    });
  }
  return JSON.stringify({ notes: [] });
}

async function writeInputFile(name: string, content: string) {
  await fs.mkdir(INPUT_DIR, { recursive: true });
  const filePath = path.join(INPUT_DIR, name);
  await fs.writeFile(filePath, content, 'utf8');
  return filePath;
}

async function cleanOutputNotesByPrefix(prefix: string) {
  const entries = await fs.readdir(NOTES_DIR).catch(() => []);
  for (const e of entries) {
    if (e.startsWith(prefix)) {
      await fs.rm(path.join(NOTES_DIR, e), { force: true });
    }
  }
  for (const kind of ['permanent', 'literature', 'fleeting', 'structure', 'misc']) {
    const dir = path.join(NOTES_DIR, kind);
    const items = await fs.readdir(dir).catch(() => []);
    for (const it of items) {
      if (it.startsWith(prefix)) await fs.rm(path.join(dir, it), { force: true });
    }
  }
}

async function main() {
  // Override model calls to deterministic outputs for test docs
  setCallModelOverride(async (prompt: string) => {
    const srcIdx = prompt.indexOf('SOURCE DOCUMENT:');
    const source = srcIdx >= 0 ? prompt.slice(srcIdx).replace(/^SOURCE DOCUMENT:\n\n/, '').trim() : prompt;
    // If we're in PLAN mode template (plan_prompt.md), we return the plan JSON
    if (/Extract a structured PLAN/.test(prompt)) {
      return planOutputFor(source);
    }
    // If we're in JSON notes mode template, return notes JSON
    if (/transforms a SOURCE DOCUMENT into Zettelkasten-ready notes/.test(prompt)) {
      return notesOutputFor(source);
    }
    // Otherwise return a minimal MD with frontmatter as a fallback
    return `---\nid: test-fallback\ntitle: Fallback\ntitle_en: Fallback\ncategory: history\nkind: permanent\ntags: []\nlinks: []\nconfidence: 0.7\nsource_quality: medium\n---\n\nBody.`;
  });

  await fs.mkdir(INPUT_DIR, { recursive: true });

  const a = await writeInputFile('testA.txt', synthSourceA());
  const b = await writeInputFile('testB.txt', synthSourceB());
  const c = await writeInputFile('testC.txt', synthSourceC());

  // Clean previous outputs starting with today date prefix (not necessary with generated IDs)
  // Run pipeline
  await processFile(a);
  await processFile(b);
  await processFile(c);

  // Validate that outputs written under proper kind folders
  const permaDir = path.join(NOTES_DIR, 'permanent');
  const litDir = path.join(NOTES_DIR, 'literature');
  const permaFiles = await fs.readdir(permaDir).catch(() => []);
  const litFiles = await fs.readdir(litDir).catch(() => []);

  const hasPermanent = permaFiles.some((f) => f.endsWith('.md'));
  const hasLiterature = litFiles.some((f) => f.endsWith('.md'));
  if (!hasPermanent) throw new Error('No permanent notes produced by tests');
  if (!hasLiterature) throw new Error('No literature (translation) notes produced by tests');

  console.log('Test generation complete. Permanent:', permaFiles.length, 'Literature:', litFiles.length);
}

main().catch((e) => { console.error(e); process.exit(1); });
