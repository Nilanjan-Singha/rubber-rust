import type { FolderColor, FolderType } from '../types/rubber';

export interface FolderColorPalette {
  id: FolderColor;
  label: string;
  swatch: string;
  backTop: string;
  backBottom: string;
  frontTop: string;
  frontBottom: string;
  rim: string;
  badgeBg: string;
  badgeText: string;
  glyph: string;
}

export const FOLDER_COLORS: FolderColorPalette[] = [
  {
    id: 'lavender',
    label: 'Lavender',
    swatch: '#a78bfa',
    backTop: '#8b74a8',
    backBottom: '#4b4059',
    frontTop: '#c9b8df',
    frontBottom: '#6f6285',
    rim: 'rgba(255,255,255,0.55)',
    badgeBg: 'rgba(46,35,66,0.42)',
    badgeText: '#f5f3ff',
    glyph: '#a78bfa',
  },
  {
    id: 'blue',
    label: 'Blue',
    swatch: '#3b82f6',
    backTop: '#4f9cf9',
    backBottom: '#2563eb',
    frontTop: '#8fc5ff',
    frontBottom: '#3b82f6',
    rim: 'rgba(255,255,255,0.65)',
    badgeBg: 'rgba(255,255,255,0.28)',
    badgeText: '#eff6ff',
    glyph: '#3b82f6',
  },
  {
    id: 'amber',
    label: 'Amber',
    swatch: '#f5b82e',
    backTop: '#facc15',
    backBottom: '#d99a0e',
    frontTop: '#fde047',
    frontBottom: '#f5b82e',
    rim: 'rgba(255,255,255,0.65)',
    badgeBg: 'rgba(120,53,15,0.18)',
    badgeText: '#78350f',
    glyph: '#eab308',
  },
  {
    id: 'emerald',
    label: 'Emerald',
    swatch: '#10b981',
    backTop: '#34d399',
    backBottom: '#059669',
    frontTop: '#6ee7b7',
    frontBottom: '#10b981',
    rim: 'rgba(255,255,255,0.55)',
    badgeBg: 'rgba(6,78,59,0.28)',
    badgeText: '#ecfdf5',
    glyph: '#10b981',
  },
  {
    id: 'rose',
    label: 'Rose',
    swatch: '#f43f5e',
    backTop: '#fb7185',
    backBottom: '#be123c',
    frontTop: '#fda4af',
    frontBottom: '#f43f5e',
    rim: 'rgba(255,255,255,0.55)',
    badgeBg: 'rgba(136,19,55,0.28)',
    badgeText: '#fff1f2',
    glyph: '#f43f5e',
  },
  {
    id: 'orange',
    label: 'Orange',
    swatch: '#f97316',
    backTop: '#fb923c',
    backBottom: '#c2410c',
    frontTop: '#fdba74',
    frontBottom: '#f97316',
    rim: 'rgba(255,255,255,0.55)',
    badgeBg: 'rgba(124,45,18,0.28)',
    badgeText: '#fff7ed',
    glyph: '#f97316',
  },
  {
    id: 'slate',
    label: 'Slate',
    swatch: '#64748b',
    backTop: '#64748b',
    backBottom: '#334155',
    frontTop: '#cbd5e1',
    frontBottom: '#64748b',
    rim: 'rgba(255,255,255,0.55)',
    badgeBg: 'rgba(15,23,42,0.34)',
    badgeText: '#f8fafc',
    glyph: '#64748b',
  },
];

export const FOLDER_TYPES: { id: FolderType; label: string; subtitle: string }[] = [
  { id: 'general', label: 'General', subtitle: 'Mixed docs & canvases' },
  { id: 'documents', label: 'Documents', subtitle: 'Specs & PDFs' },
  { id: 'design', label: 'Design', subtitle: 'Fonts, UI & colors' },
  { id: 'architecture', label: 'Architecture', subtitle: 'Systems & diagrams' },
  { id: 'code', label: 'Code', subtitle: 'APIs & snippets' },
  { id: 'media', label: 'Media', subtitle: 'Images & assets' },
];

export function getFolderPalette(color?: FolderColor): FolderColorPalette {
  return FOLDER_COLORS.find((c) => c.id === color) || FOLDER_COLORS[1];
}
