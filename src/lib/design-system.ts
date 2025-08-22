export const colors = {
  // メインカラーパレット - 音楽的な深みのある色彩
  primary: {
    50: '#fdf4ff',
    100: '#fae8ff',
    200: '#f5d0fe',
    300: '#f0abfc',
    400: '#e879f9',
    500: '#d946ef',
    600: '#c026d3',
    700: '#a21caf',
    800: '#86198f',
    900: '#701a75',
    950: '#4a0452',
  },
  
  // アクセントカラー - ビニールレコードをイメージ
  accent: {
    vinyl: '#1a1a1a',
    gold: '#FFD700',
    silver: '#C0C0C0',
    copper: '#B87333',
  },
  
  // カテゴリーカラー（グラデーション対応）
  categories: {
    artist: {
      base: '#e879f9',
      gradient: 'linear-gradient(135deg, #e879f9 0%, #d946ef 100%)',
      shadow: '0 4px 20px rgba(232, 121, 249, 0.4)',
    },
    genre: {
      base: '#60a5fa',
      gradient: 'linear-gradient(135deg, #60a5fa 0%, #3b82f6 100%)',
      shadow: '0 4px 20px rgba(96, 165, 250, 0.4)',
    },
    technology: {
      base: '#34d399',
      gradient: 'linear-gradient(135deg, #34d399 0%, #10b981 100%)',
      shadow: '0 4px 20px rgba(52, 211, 153, 0.4)',
    },
    history: {
      base: '#fbbf24',
      gradient: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
      shadow: '0 4px 20px rgba(251, 191, 36, 0.4)',
    },
    theory: {
      base: '#f87171',
      gradient: 'linear-gradient(135deg, #f87171 0%, #ef4444 100%)',
      shadow: '0 4px 20px rgba(248, 113, 113, 0.4)',
    },
  },
  
  // ダークテーマ用背景
  background: {
    primary: '#0a0a0a',
    secondary: '#141414',
    tertiary: '#1a1a1a',
    overlay: 'rgba(0, 0, 0, 0.8)',
  },
  
  // テキストカラー
  text: {
    primary: '#ffffff',
    secondary: '#a1a1aa',
    tertiary: '#71717a',
    accent: '#e879f9',
  },
};

export const typography = {
  fonts: {
    display: '"Bebas Neue", sans-serif',
    heading: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
    body: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
    mono: '"JetBrains Mono", "Fira Code", monospace',
  },
  
  sizes: {
    xs: '0.75rem',
    sm: '0.875rem',
    base: '1rem',
    lg: '1.125rem',
    xl: '1.25rem',
    '2xl': '1.5rem',
    '3xl': '1.875rem',
    '4xl': '2.25rem',
    '5xl': '3rem',
    '6xl': '3.75rem',
  },
  
  weights: {
    light: 300,
    regular: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
    black: 900,
  },
};

export const spacing = {
  xs: '0.25rem',
  sm: '0.5rem',
  md: '1rem',
  lg: '1.5rem',
  xl: '2rem',
  '2xl': '3rem',
  '3xl': '4rem',
  '4xl': '6rem',
};

export const animations = {
  // トランジション
  transition: {
    fast: '150ms ease',
    base: '250ms ease',
    slow: '350ms ease',
    smooth: 'cubic-bezier(0.4, 0, 0.2, 1)',
  },
  
  // キーフレーム
  keyframes: {
    fadeIn: {
      from: { opacity: 0 },
      to: { opacity: 1 },
    },
    slideIn: {
      from: { transform: 'translateY(20px)', opacity: 0 },
      to: { transform: 'translateY(0)', opacity: 1 },
    },
    pulse: {
      '0%, 100%': { opacity: 1 },
      '50%': { opacity: 0.5 },
    },
    spin: {
      from: { transform: 'rotate(0deg)' },
      to: { transform: 'rotate(360deg)' },
    },
    glow: {
      '0%, 100%': { boxShadow: '0 0 20px rgba(217, 70, 239, 0.5)' },
      '50%': { boxShadow: '0 0 40px rgba(217, 70, 239, 0.8)' },
    },
  },
};

export const effects = {
  // ガラスモーフィズム
  glass: {
    background: 'rgba(255, 255, 255, 0.05)',
    backdropFilter: 'blur(10px)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
  },
  
  // ネオモーフィズム
  neumorphism: {
    light: {
      boxShadow: '20px 20px 60px #bebebe, -20px -20px 60px #ffffff',
    },
    dark: {
      boxShadow: '20px 20px 60px #0a0a0a, -20px -20px 60px #1a1a1a',
    },
  },
  
  // グロー効果
  glow: {
    sm: '0 0 10px rgba(217, 70, 239, 0.5)',
    md: '0 0 20px rgba(217, 70, 239, 0.5)',
    lg: '0 0 30px rgba(217, 70, 239, 0.5)',
  },
  
  // 影
  shadow: {
    sm: '0 1px 3px rgba(0, 0, 0, 0.12), 0 1px 2px rgba(0, 0, 0, 0.24)',
    md: '0 4px 6px rgba(0, 0, 0, 0.16), 0 2px 4px rgba(0, 0, 0, 0.12)',
    lg: '0 10px 20px rgba(0, 0, 0, 0.19), 0 6px 6px rgba(0, 0, 0, 0.23)',
    xl: '0 14px 28px rgba(0, 0, 0, 0.25), 0 10px 10px rgba(0, 0, 0, 0.22)',
  },
};

export const breakpoints = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px',
};