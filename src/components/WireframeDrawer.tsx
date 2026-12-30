import { useState } from 'react';
import {
  AlertTriangle,
  AlignLeft,
  ArrowLeft,
  ArrowUpDown,
  BarChart3,
  BellRing,
  BookOpen,
  Bot,
  Calendar,
  CheckSquare,
  ChevronDown,
  ChevronsRight,
  CircleDot,
  Code2,
  Columns2,
  Compass,
  CreditCard,
  Eraser,
  Expand,
  FileCode,
  FileQuestion,
  Frame,
  Globe,
  Heading,
  HelpCircle,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  LayoutGrid,
  LayoutPanelLeft,
  Layers,
  Link2,
  List,
  ListOrdered,
  Magnet,
  Mail,
  Megaphone,
  Menu,
  MessageSquare,
  MessageSquarePlus,
  Navigation,
  PanelBottom,
  PanelBottomClose,
  PanelTop,
  Pencil,
  PlayCircle,
  Plug,
  PlusCircle,
  QrCode,
  Quote,
  Rows3,
  Scale,
  Search,
  Send,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Square,
  Star,
  StickyNote,
  Store,
  Table2,
  Tablet,
  Tag,
  TextCursorInput,
  ToggleRight,
  Trash2,
  TrendingUp,
  Upload,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { useRubberStore } from '../store/useRubberStore';
import type { CanvasElement, ToolType } from '../types/rubber';
import { LayoutPreview } from './LayoutPreview';

interface KitTile {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  tool?: ToolType;
  build?: (cx: number, cy: number, z: number, isDark: boolean) => CanvasElement;
}

const makeEl = (
  prefix: string,
  partial: Omit<CanvasElement, 'id' | 'zIndex'>,
  z: number
): CanvasElement => ({
  id: `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
  zIndex: z,
  ...partial,
});

const FRAMES: KitTile[] = [
  {
    id: 'frame',
    label: 'Frame',
    icon: Frame,
    build: (cx, cy, z, isDark) =>
      makeEl(
        'fig',
        {
          type: 'figure',
          title: 'Frame',
          x: cx - 220,
          y: cy - 150,
          width: 440,
          height: 300,
          stroke: isDark ? '#52525b' : '#94a3b8',
          fill: isDark ? 'rgba(24,24,27,0.55)' : 'rgba(255,255,255,0.78)',
          strokeWidth: 1.5,
          dashed: true,
        },
        z
      ),
  },
  {
    id: 'phone',
    label: 'Mobile Phone',
    icon: Smartphone,
    build: (cx, cy, z, isDark) =>
      makeEl(
        'dev',
        {
          type: 'device',
          deviceKind: 'phone',
          title: 'Mobile Screen',
          x: cx - 140,
          y: cy - 280,
          width: 280,
          height: 560,
          stroke: isDark ? '#52525b' : '#94a3b8',
          fill: isDark ? '#18181b' : '#ffffff',
          strokeWidth: 2,
          borderRadius: 30,
        },
        z
      ),
  },
  {
    id: 'tablet',
    label: 'Tablet',
    icon: Tablet,
    build: (cx, cy, z, isDark) =>
      makeEl(
        'dev',
        {
          type: 'device',
          deviceKind: 'tablet',
          title: 'Tablet Screen',
          x: cx - 240,
          y: cy - 180,
          width: 480,
          height: 360,
          stroke: isDark ? '#52525b' : '#94a3b8',
          fill: isDark ? '#18181b' : '#ffffff',
          strokeWidth: 2,
          borderRadius: 20,
        },
        z
      ),
  },
  {
    id: 'browser',
    label: 'Browser Window',
    icon: Globe,
    build: (cx, cy, z, isDark) =>
      makeEl(
        'dev',
        {
          type: 'device',
          deviceKind: 'browser',
          title: 'Browser',
          x: cx - 320,
          y: cy - 200,
          width: 640,
          height: 400,
          stroke: isDark ? 'rgba(228,228,231,0.42)' : 'rgba(30,30,30,0.55)',
          fill: isDark ? '#18181b' : '#ffffff',
          strokeWidth: 1.5,
          borderRadius: 8,
        },
        z
      ),
  },
  {
    id: 'desktop',
    label: 'Desktop Window',
    icon: PanelTop,
    build: (cx, cy, z, isDark) =>
      makeEl(
        'dev',
        {
          type: 'device',
          deviceKind: 'browser',
          title: 'Desktop App',
          x: cx - 360,
          y: cy - 220,
          width: 720,
          height: 440,
          stroke: isDark ? '#3f3f46' : '#cbd5e1',
          fill: isDark ? '#141416' : '#ffffff',
          strokeWidth: 1.5,
          borderRadius: 8,
        },
        z
      ),
  },
  {
    id: 'split-h',
    label: 'Horizontal Split',
    icon: Rows3,
    build: (cx, cy, z, isDark) =>
      makeEl(
        'crd',
        {
          type: 'ui-card',
          text: 'Split Panel',
          x: cx - 180,
          y: cy - 110,
          width: 360,
          height: 220,
          stroke: isDark ? '#3f3f46' : '#cbd5e1',
          fill: isDark ? '#18181b' : '#ffffff',
          strokeWidth: 1.5,
          borderRadius: 10,
        },
        z
      ),
  },
  {
    id: 'split-v',
    label: 'Vertical Split',
    icon: Columns2,
    build: (cx, cy, z, isDark) =>
      makeEl(
        'crd',
        {
          type: 'rect',
          text: 'Left | Right',
          x: cx - 220,
          y: cy - 130,
          width: 440,
          height: 260,
          stroke: isDark ? '#52525b' : '#cbd5e1',
          fill: isDark ? 'rgba(24,24,27,0.5)' : 'rgba(248,250,252,0.9)',
          strokeWidth: 1.5,
          borderRadius: 10,
        },
        z
      ),
  },
  {
    id: 'section',
    label: 'Dotted Artboard',
    icon: Square,
    build: (cx, cy, z, isDark) =>
      makeEl(
        'fig',
        {
          type: 'figure',
          title: 'Section',
          x: cx - 260,
          y: cy - 180,
          width: 520,
          height: 360,
          stroke: isDark ? '#3f3f46' : '#cbd5e1',
          fill: 'transparent',
          strokeWidth: 1.5,
          dashed: true,
        },
        z
      ),
  },
];

const TOOLS: KitTile[] = [
  {
    id: 'comment',
    label: 'Comment',
    icon: MessageSquarePlus,
    build: (cx, cy, z) =>
      makeEl(
        'st',
        {
          type: 'sticky',
          text: 'Comment...',
          x: cx - 80,
          y: cy - 45,
          width: 160,
          height: 90,
          stroke: '#3b82f6',
          fill: '#dbeafe',
          strokeWidth: 1.5,
          borderRadius: 12,
          fontSize: 12,
        },
        z
      ),
  },
  { id: 'select-tool', label: 'Select', icon: Compass, tool: 'select' },
  {
    id: 'eraser-note',
    label: 'Whiteout Rect',
    icon: Eraser,
    build: (cx, cy, z, isDark) =>
      makeEl(
        'el',
        {
          type: 'rect',
          x: cx - 60,
          y: cy - 30,
          width: 120,
          height: 60,
          stroke: 'transparent',
          fill: isDark ? '#141416' : '#f8fafc',
          strokeWidth: 0,
          borderRadius: 6,
        },
        z
      ),
  },
  { id: 'draw-tool', label: 'Sketch / Draw', icon: Pencil, tool: 'freedraw' },
  {
    id: 'sticky',
    label: 'Sticky Note',
    icon: StickyNote,
    build: (cx, cy, z) =>
      makeEl(
        'st',
        {
          type: 'sticky',
          text: 'Idea or note...',
          x: cx - 85,
          y: cy - 75,
          width: 170,
          height: 150,
          stroke: '#f59e0b',
          fill: '#fef08a',
          strokeWidth: 1,
          borderRadius: 6,
          fontSize: 13,
        },
        z
      ),
  },
];

const WIREFRAMES: KitTile[] = [
  {
    id: 'box',
    label: 'Container',
    icon: Square,
    build: (cx, cy, z, isDark) =>
      makeEl('el', { type: 'rect', x: cx - 80, y: cy - 50, width: 160, height: 100, stroke: isDark ? '#52525b' : '#94a3b8', fill: 'transparent', strokeWidth: 1.5, borderRadius: 8 }, z),
  },
  {
    id: 'search',
    label: 'Search Bar',
    icon: Search,
    build: (cx, cy, z, isDark) =>
      makeEl('inp', { type: 'ui-input', text: 'Search...', x: cx - 120, y: cy - 19, width: 240, height: 38, stroke: isDark ? '#3f3f46' : '#cbd5e1', fill: isDark ? '#18181b' : '#ffffff', strokeWidth: 1.5, borderRadius: 19, fontSize: 12 }, z),
  },
  {
    id: 'checkbox',
    label: 'Checkbox',
    icon: CheckSquare,
    build: (cx, cy, z, isDark) =>
      makeEl('el', { type: 'rect', text: '☑ Option', x: cx - 65, y: cy - 18, width: 130, height: 36, stroke: 'transparent', fill: 'transparent', strokeWidth: 0, fontSize: 13, borderRadius: 6 }, z) &&
      makeEl('el', { type: 'text', text: '☑  Check option', x: cx - 60, y: cy - 10, width: 140, height: 24, stroke: isDark ? '#e4e4e7' : '#0f172a', fill: 'transparent', strokeWidth: 0, fontSize: 13 }, z),
  },
  {
    id: 'slider',
    label: 'Slider',
    icon: SlidersHorizontal,
    build: (cx, cy, z) =>
      makeEl('el', { type: 'line', points: [{ x: 0, y: 0 }, { x: 180, y: 0 }], x: cx - 90, y: cy, width: 180, height: 4, stroke: '#3b82f6', fill: 'transparent', strokeWidth: 4 }, z),
  },
  {
    id: 'card',
    label: 'Card',
    icon: LayoutPanelLeft,
    build: (cx, cy, z, isDark) =>
      makeEl('crd', { type: 'ui-card', text: 'Card Title', x: cx - 125, y: cy - 85, width: 250, height: 170, stroke: isDark ? '#3f3f46' : '#cbd5e1', fill: isDark ? '#1c1c21' : '#ffffff', strokeWidth: 1.5, borderRadius: 12, fontSize: 14 }, z),
  },
  {
    id: 'tabs',
    label: 'Tabs',
    icon: PanelTop,
    build: (cx, cy, z, isDark) =>
      makeEl('inp', { type: 'ui-input', text: 'Overview   Specs   API', x: cx - 120, y: cy - 18, width: 240, height: 36, stroke: isDark ? '#3f3f46' : '#cbd5e1', fill: isDark ? '#18181b' : '#f1f5f9', strokeWidth: 1, borderRadius: 8, fontSize: 12 }, z),
  },
  {
    id: 'image',
    label: 'Image Placeholder',
    icon: ImageIcon,
    build: (cx, cy, z, isDark) =>
      makeEl('el', { type: 'rect', text: 'Image', x: cx - 100, y: cy - 65, width: 200, height: 130, stroke: isDark ? '#52525b' : '#94a3b8', fill: isDark ? 'rgba(63,63,70,0.35)' : '#e2e8f0', strokeWidth: 1.5, borderRadius: 8, fontSize: 12 }, z),
  },
  {
    id: 'avatar',
    label: 'Avatar',
    icon: UserCircle,
    build: (cx, cy, z, isDark) =>
      makeEl('el', { type: 'ellipse', text: 'AB', x: cx - 28, y: cy - 28, width: 56, height: 56, stroke: isDark ? '#71717a' : '#94a3b8', fill: isDark ? '#27272a' : '#e2e8f0', strokeWidth: 1.5, fontSize: 14 }, z),
  },
  {
    id: 'heading',
    label: 'Heading',
    icon: Heading,
    build: (cx, cy, z, isDark) =>
      makeEl('el', { type: 'text', text: 'Section Heading', x: cx - 90, y: cy - 14, width: 200, height: 30, stroke: isDark ? '#f4f4f5' : '#0f172a', fill: 'transparent', strokeWidth: 0, fontSize: 22, fontWeight: 'bold' }, z),
  },
  {
    id: 'paragraph',
    label: 'Paragraph',
    icon: AlignLeft,
    build: (cx, cy, z, isDark) =>
      makeEl('el', { type: 'text', text: 'Body copy goes here.\nDouble-click to edit.', x: cx - 90, y: cy - 18, width: 200, height: 42, stroke: isDark ? '#a1a1aa' : '#475569', fill: 'transparent', strokeWidth: 0, fontSize: 13 }, z),
  },
  {
    id: 'sort',
    label: 'Sort / Stepper',
    icon: ArrowUpDown,
    build: (cx, cy, z, isDark) =>
      makeEl('inp', { type: 'ui-input', text: 'Sort by: Recent  ⇅', x: cx - 80, y: cy - 18, width: 160, height: 36, stroke: isDark ? '#3f3f46' : '#cbd5e1', fill: isDark ? '#18181b' : '#ffffff', strokeWidth: 1, borderRadius: 8, fontSize: 12 }, z),
  },
  {
    id: 'link',
    label: 'Link',
    icon: Link2,
    build: (cx, cy, z) =>
      makeEl('el', { type: 'text', text: 'Learn more →', x: cx - 50, y: cy - 10, width: 120, height: 22, stroke: '#60a5fa', fill: 'transparent', strokeWidth: 0, fontSize: 13 }, z),
  },
  {
    id: 'list',
    label: 'List Items',
    icon: List,
    build: (cx, cy, z, isDark) =>
      makeEl('el', { type: 'text', text: '• Item one\n• Item two\n• Item three', x: cx - 60, y: cy - 28, width: 150, height: 60, stroke: isDark ? '#d4d4d8' : '#334155', fill: 'transparent', strokeWidth: 0, fontSize: 13 }, z),
  },
  {
    id: 'breadcrumb',
    label: 'Breadcrumb',
    icon: ChevronsRight,
    build: (cx, cy, z, isDark) =>
      makeEl('el', { type: 'text', text: 'Home  »  Docs  »  API', x: cx - 80, y: cy - 10, width: 180, height: 22, stroke: isDark ? '#a1a1aa' : '#64748b', fill: 'transparent', strokeWidth: 0, fontSize: 12 }, z),
  },
  {
    id: 'code-chip',
    label: 'Code Snippet',
    icon: Code2,
    build: (cx, cy, z, isDark) =>
      makeEl('el', { type: 'text', text: 'npm run dev', x: cx - 55, y: cy - 10, width: 130, height: 22, stroke: isDark ? '#93c5fd' : '#2563eb', fill: 'transparent', strokeWidth: 0, fontSize: 12, fontFamily: 'mono' }, z),
  },
  {
    id: 'rating',
    label: 'Star Rating',
    icon: Star,
    build: (cx, cy, z) =>
      makeEl('el', { type: 'text', text: '★★★★☆', x: cx - 44, y: cy - 12, width: 100, height: 24, stroke: '#fbbf24', fill: 'transparent', strokeWidth: 0, fontSize: 18 }, z),
  },
  {
    id: 'stack',
    label: 'Stack / Layer',
    icon: Layers,
    build: (cx, cy, z, isDark) =>
      makeEl('crd', { type: 'ui-card', text: 'Stacked Cards', x: cx - 110, y: cy - 70, width: 220, height: 140, stroke: isDark ? '#52525b' : '#cbd5e1', fill: isDark ? '#1c1c21' : '#ffffff', strokeWidth: 1.5, borderRadius: 12, fontSize: 13 }, z),
  },
  {
    id: 'hamburger',
    label: 'Menu Bar',
    icon: Menu,
    build: (cx, cy, z, isDark) =>
      makeEl('inp', { type: 'ui-input', text: '☰   Logo        Home  Docs', x: cx - 140, y: cy - 20, width: 280, height: 40, stroke: isDark ? '#3f3f46' : '#cbd5e1', fill: isDark ? '#18181b' : '#ffffff', strokeWidth: 1.5, borderRadius: 8, fontSize: 12 }, z),
  },
  {
    id: 'expand',
    label: 'Modal Box',
    icon: Expand,
    build: (cx, cy, z, isDark) =>
      makeEl('crd', { type: 'ui-card', text: 'Modal Dialog', x: cx - 150, y: cy - 100, width: 300, height: 200, stroke: isDark ? '#52525b' : '#94a3b8', fill: isDark ? '#18181b' : '#ffffff', strokeWidth: 1.5, borderRadius: 12, fontSize: 14 }, z),
  },
  {
    id: 'chat',
    label: 'Chat Bubble',
    icon: MessageSquare,
    build: (cx, cy, z, isDark) =>
      makeEl('el', { type: 'rect', text: 'Hey! Thoughts?', x: cx - 90, y: cy - 22, width: 180, height: 44, stroke: isDark ? '#3f3f46' : '#cbd5e1', fill: isDark ? '#1e293b' : '#e0f2fe', strokeWidth: 1, borderRadius: 16, fontSize: 12 }, z),
  },
  {
    id: 'calendar',
    label: 'Date Picker',
    icon: Calendar,
    build: (cx, cy, z, isDark) =>
      makeEl('inp', { type: 'ui-input', text: 'Dec 27, 2026       📅', x: cx - 100, y: cy - 20, width: 200, height: 40, stroke: isDark ? '#3f3f46' : '#cbd5e1', fill: isDark ? '#18181b' : '#ffffff', strokeWidth: 1.5, borderRadius: 8, fontSize: 12 }, z),
  },
  {
    id: 'chart',
    label: 'Chart Card',
    icon: BarChart3,
    build: (cx, cy, z, isDark) =>
      makeEl('crd', { type: 'ui-card', text: 'Analytics', x: cx - 130, y: cy - 85, width: 260, height: 170, stroke: isDark ? '#3f3f46' : '#cbd5e1', fill: isDark ? '#1c1c21' : '#ffffff', strokeWidth: 1.5, borderRadius: 12, fontSize: 13 }, z),
  },
  {
    id: 'fab',
    label: 'Add Button',
    icon: PlusCircle,
    build: (cx, cy, z) =>
      makeEl('el', { type: 'ellipse', text: '+', x: cx - 22, y: cy - 22, width: 44, height: 44, stroke: '#2563eb', fill: '#2563eb', strokeWidth: 1, fontSize: 20, fontWeight: 'bold' }, z),
  },
  {
    id: 'snippet',
    label: 'Code Box',
    icon: FileCode,
    build: (cx, cy, z, isDark) =>
      makeEl('el', { type: 'rect', text: 'const ok = true;', x: cx - 100, y: cy - 32, width: 200, height: 64, stroke: isDark ? '#3f3f46' : '#cbd5e1', fill: isDark ? '#09090b' : '#f1f5f9', strokeWidth: 1.5, borderRadius: 8, fontSize: 12, fontFamily: 'mono' }, z),
  },
];

const BLOCKS: KitTile[] = [
  {
    id: 'kit-hero',
    label: 'Hero',
    icon: Sparkles,
    build: (cx, cy, z) =>
      makeEl(
        'hero',
        {
          type: 'ui-hero',
          x: cx - 360,
          y: cy - 260,
          width: 720,
          height: 520,
          stroke: '#71717a',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 16,
        },
        z
      ),
  },
  {
    id: 'kit-bento',
    label: 'Features',
    icon: LayoutGrid,
    build: (cx, cy, z) =>
      makeEl(
        'bento',
        {
          type: 'ui-bento',
          uiVariant: 'bento-2x2',
          x: cx - 360,
          y: cy - 260,
          width: 720,
          height: 520,
          stroke: '#71717a',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 16,
        },
        z
      ),
  },
  {
    id: 'kit-pricing',
    label: 'Pricing',
    icon: CreditCard,
    build: (cx, cy, z) =>
      makeEl(
        'price',
        {
          type: 'ui-pricing',
          uiVariant: 'pricing-contrast',
          x: cx - 380,
          y: cy - 260,
          width: 760,
          height: 520,
          stroke: '#6366f1',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 16,
        },
        z
      ),
  },
  {
    id: 'kit-navbar',
    label: 'Navbar',
    icon: Navigation,
    build: (cx, cy, z) =>
      makeEl(
        'nav',
        {
          type: 'ui-navbar',
          uiVariant: 'classic',
          uiChecked: true,
          x: cx - 360,
          y: cy - 30,
          width: 720,
          height: 60,
          stroke: '#6366f1',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 12,
        },
        z
      ),
  },
  {
    id: 'kit-auth',
    label: 'Auth',
    icon: KeyRound,
    build: (cx, cy, z) =>
      makeEl(
        'auth',
        {
          type: 'ui-auth',
          uiVariant: 'centered',
          uiChecked: true,
          x: cx - 360,
          y: cy - 250,
          width: 720,
          height: 500,
          stroke: '#2563eb',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 16,
        },
        z
      ),
  },
  {
    id: 'kit-footer',
    label: 'Footer',
    icon: PanelBottomClose,
    build: (cx, cy, z) =>
      makeEl(
        'ftr',
        {
          type: 'ui-footer',
          uiVariant: 'centered',
          x: cx - 360,
          y: cy - 120,
          width: 720,
          height: 240,
          stroke: '#71717a',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 14,
        },
        z
      ),
  },
  {
    id: 'kit-sidebar',
    label: 'Sidebar',
    icon: LayoutPanelLeft,
    build: (cx, cy, z) =>
      makeEl(
        'sbar',
        {
          type: 'ui-sidebar',
          uiVariant: 'workspace',
          uiChecked: true,
          x: cx - 125,
          y: cy - 260,
          width: 250,
          height: 520,
          stroke: '#6366f1',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 14,
        },
        z
      ),
  },
  {
    id: 'kit-faq',
    label: 'FAQ',
    icon: HelpCircle,
    build: (cx, cy, z) =>
      makeEl(
        'faq',
        {
          type: 'ui-faq',
          uiVariant: 'accordion',
          uiSelectedIndex: 0,
          x: cx - 360,
          y: cy - 220,
          width: 720,
          height: 440,
          stroke: '#71717a',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 16,
        },
        z
      ),
  },
  {
    id: 'kit-logos',
    label: 'Logo Cloud',
    icon: Star,
    build: (cx, cy, z) =>
      makeEl(
        'logo',
        {
          type: 'ui-logos',
          uiVariant: 'grid',
          x: cx - 360,
          y: cy - 170,
          width: 720,
          height: 340,
          stroke: '#71717a',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 16,
        },
        z
      ),
  },
  {
    id: 'kit-cta',
    label: 'CTA',
    icon: Megaphone,
    build: (cx, cy, z) =>
      makeEl(
        'cta',
        {
          type: 'ui-cta',
          uiVariant: 'split-media',
          textAlign: 'right',
          x: cx - 360,
          y: cy - 165,
          width: 720,
          height: 330,
          stroke: '#6366f1',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 18,
        },
        z
      ),
  },
  {
    id: 'kit-testimonials',
    label: 'Testimonials',
    icon: Quote,
    build: (cx, cy, z) =>
      makeEl(
        'test',
        {
          type: 'ui-testimonials',
          uiVariant: 'cards',
          x: cx - 380,
          y: cy - 205,
          width: 760,
          height: 410,
          stroke: '#6366f1',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 16,
        },
        z
      ),
  },
  {
    id: 'kit-contact',
    label: 'Contact',
    icon: Mail,
    build: (cx, cy, z) =>
      makeEl(
        'cnt',
        {
          type: 'ui-contact',
          uiVariant: 'split',
          x: cx - 360,
          y: cy - 190,
          width: 720,
          height: 380,
          stroke: '#6366f1',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 16,
        },
        z
      ),
  },
  {
    id: 'kit-waitlist',
    label: 'Waitlist',
    icon: Send,
    build: (cx, cy, z) =>
      makeEl(
        'wait',
        {
          type: 'ui-waitlist',
          uiVariant: 'centered',
          x: cx - 340,
          y: cy - 125,
          width: 680,
          height: 250,
          stroke: '#6366f1',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 16,
        },
        z
      ),
  },
  {
    id: 'kit-stats',
    label: 'Stats',
    icon: TrendingUp,
    build: (cx, cy, z) =>
      makeEl(
        'stat',
        {
          type: 'ui-stats',
          uiVariant: 'bento',
          x: cx - 360,
          y: cy - 170,
          width: 720,
          height: 340,
          stroke: '#10b981',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 16,
        },
        z
      ),
  },
  {
    id: 'kit-team',
    label: 'Team',
    icon: Users,
    build: (cx, cy, z) =>
      makeEl(
        'team',
        {
          type: 'ui-team',
          uiVariant: 'grid',
          x: cx - 360,
          y: cy - 140,
          width: 720,
          height: 280,
          stroke: '#6366f1',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 16,
        },
        z
      ),
  },
  {
    id: 'kit-blog',
    label: 'Blog',
    icon: BookOpen,
    build: (cx, cy, z) =>
      makeEl(
        'blog',
        {
          type: 'ui-blog',
          uiVariant: 'featured',
          x: cx - 360,
          y: cy - 220,
          width: 720,
          height: 440,
          stroke: '#6366f1',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 16,
        },
        z
      ),
  },
  {
    id: 'kit-integrations',
    label: 'Integrations',
    icon: Plug,
    build: (cx, cy, z) =>
      makeEl(
        'int',
        {
          type: 'ui-integrations',
          uiVariant: 'grid',
          x: cx - 360,
          y: cy - 170,
          width: 720,
          height: 340,
          stroke: '#6366f1',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 16,
        },
        z
      ),
  },
  {
    id: 'kit-compare',
    label: 'Comparison',
    icon: Scale,
    build: (cx, cy, z) =>
      makeEl(
        'cmp',
        {
          type: 'ui-compare',
          uiVariant: 'pricing',
          x: cx - 360,
          y: cy - 180,
          width: 720,
          height: 360,
          stroke: '#6366f1',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 16,
        },
        z
      ),
  },
  {
    id: 'kit-announcement',
    label: 'Announcement',
    icon: BellRing,
    build: (cx, cy, z) =>
      makeEl(
        'ann',
        {
          type: 'ui-announcement',
          uiVariant: 'banner',
          x: cx - 340,
          y: cy - 24,
          width: 680,
          height: 48,
          stroke: '#6366f1',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 10,
        },
        z
      ),
  },
  {
    id: 'kit-settings',
    label: 'Settings',
    icon: Settings,
    build: (cx, cy, z) =>
      makeEl(
        'set',
        {
          type: 'ui-settings',
          uiVariant: 'sidebar',
          uiSelectedIndex: 0,
          x: cx - 360,
          y: cy - 210,
          width: 720,
          height: 420,
          stroke: '#6366f1',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 16,
        },
        z
      ),
  },
  {
    id: 'kit-chatbot',
    label: 'AI Chatbot',
    icon: Bot,
    build: (cx, cy, z) =>
      makeEl(
        'bot',
        {
          type: 'ui-chatbot',
          uiVariant: 'welcome',
          x: cx - 370,
          y: cy - 230,
          width: 740,
          height: 460,
          stroke: '#8b5cf6',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 16,
        },
        z
      ),
  },
  {
    id: 'kit-steps',
    label: 'Steps',
    icon: ListOrdered,
    build: (cx, cy, z) =>
      makeEl(
        'stp',
        {
          type: 'ui-steps',
          uiVariant: 'horizontal',
          x: cx - 360,
          y: cy - 150,
          width: 720,
          height: 300,
          stroke: '#6366f1',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 16,
        },
        z
      ),
  },
  {
    id: 'kit-dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    build: (cx, cy, z) =>
      makeEl(
        'dash',
        {
          type: 'ui-dashboard',
          uiVariant: 'analytics',
          x: cx - 370,
          y: cy - 220,
          width: 740,
          height: 440,
          stroke: '#6366f1',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 16,
        },
        z
      ),
  },
  {
    id: 'kit-empty',
    label: 'Empty / 404',
    icon: FileQuestion,
    build: (cx, cy, z) =>
      makeEl(
        'emp',
        {
          type: 'ui-empty',
          uiVariant: '404',
          x: cx - 320,
          y: cy - 165,
          width: 640,
          height: 330,
          stroke: '#6366f1',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 16,
        },
        z
      ),
  },
];

const UI_KIT: KitTile[] = [
  {
    id: 'kit-dropdown',
    label: 'Dropdown',
    icon: ChevronDown,
    build: (cx, cy, z, isDark) =>
      makeEl('dd', { type: 'ui-dropdown', text: 'Account', x: cx - 72, y: cy - 20, width: 144, height: 40, stroke: isDark ? '#3f3f46' : '#d4d4d8', fill: 'transparent', strokeWidth: 1.25, borderRadius: 8, fontSize: 13 }, z),
  },
  {
    id: 'kit-input',
    label: 'Input (Label + Hint)',
    icon: TextCursorInput,
    build: (cx, cy, z, isDark) =>
      makeEl('inp', { type: 'ui-input', uiLabel: 'Email', uiRequired: true, uiHint: 'This is a hint text to help user.', text: 'olivia@untitledui.com', x: cx - 135, y: cy - 40, width: 270, height: 80, stroke: isDark ? '#3f3f46' : '#d4d4d8', fill: isDark ? '#18181b' : '#ffffff', strokeWidth: 1.25, borderRadius: 8, fontSize: 12 }, z),
  },
  {
    id: 'kit-badge',
    label: 'Badge',
    icon: Tag,
    build: (cx, cy, z) =>
      makeEl('bdg', { type: 'ui-badge', uiVariant: 'pill', text: 'Label', x: cx - 44, y: cy - 13, width: 88, height: 26, stroke: '#7c3aed', fill: 'transparent', strokeWidth: 1.25, fontSize: 12 }, z),
  },
  {
    id: 'kit-badge-group',
    label: 'Badge Group',
    icon: ChevronsRight,
    build: (cx, cy, z, isDark) =>
      makeEl('bdgg', { type: 'ui-badge-group', uiBadgeText: 'New feature', text: "We've just released a new feature →", x: cx - 165, y: cy - 17, width: 330, height: 34, stroke: isDark ? '#3f3f46' : '#d4d4d8', fill: 'transparent', strokeWidth: 1.25 }, z),
  },
  {
    id: 'kit-btn-primary',
    label: 'Primary Button',
    icon: PanelBottom,
    build: (cx, cy, z) =>
      makeEl('btn', { type: 'ui-button', uiVariant: 'primary', text: 'Publish now', x: cx - 72, y: cy - 20, width: 144, height: 40, stroke: '#6d28d9', fill: '#7c3aed', strokeWidth: 1, borderRadius: 8, fontSize: 13 }, z),
  },
  {
    id: 'kit-btn-secondary',
    label: 'Secondary Button',
    icon: Square,
    build: (cx, cy, z, isDark) =>
      makeEl('btn', { type: 'ui-button', uiVariant: 'secondary', text: 'Stage for publish', x: cx - 76, y: cy - 20, width: 152, height: 40, stroke: isDark ? '#3f3f46' : '#d4d4d8', fill: isDark ? '#18181b' : '#ffffff', strokeWidth: 1, borderRadius: 8, fontSize: 13 }, z),
  },
  {
    id: 'kit-btn-delete',
    label: 'Delete Button',
    icon: Trash2,
    build: (cx, cy, z) =>
      makeEl('btn', { type: 'ui-button', uiVariant: 'delete', text: 'Delete project', x: cx - 72, y: cy - 20, width: 144, height: 40, stroke: '#b91c1c', fill: '#dc2626', strokeWidth: 1, borderRadius: 8, fontSize: 13 }, z),
  },
  {
    id: 'kit-store',
    label: 'Store Badge',
    icon: Store,
    build: (cx, cy, z) =>
      makeEl('str', { type: 'ui-store', uiStore: 'app-store', x: cx - 80, y: cy - 24, width: 160, height: 48, stroke: '#27272a', fill: '#09090b', strokeWidth: 1, borderRadius: 8 }, z),
  },
  {
    id: 'kit-progress',
    label: 'Progress Indicator',
    icon: SlidersHorizontal,
    build: (cx, cy, z) =>
      makeEl('prg', { type: 'ui-progress', uiProgress: 65, x: cx - 120, y: cy - 12, width: 240, height: 24, stroke: '#7c3aed', fill: 'transparent', strokeWidth: 1 }, z),
  },
  {
    id: 'kit-qr',
    label: 'QR Code',
    icon: QrCode,
    build: (cx, cy, z) =>
      makeEl('qr', { type: 'ui-qr', text: 'https://rubber.app', x: cx - 70, y: cy - 70, width: 140, height: 140, stroke: '#7c3aed', fill: '#ffffff', strokeWidth: 1 }, z),
  },
  {
    id: 'kit-radio',
    label: 'Radio Group',
    icon: CircleDot,
    build: (cx, cy, z) =>
      makeEl('rad', {
        type: 'ui-radio',
        uiSelectedIndex: 0,
        uiOptions: [
          { label: 'Basic plan', description: 'Up to 10 users and 20 GB data.' },
          { label: 'Business plan', description: 'Up to 20 users and 40 GB data.' },
          { label: 'Enterprise plan', description: 'Unlimited users and unlimited data.' },
        ],
        x: cx - 130,
        y: cy - 72,
        width: 260,
        height: 144,
        stroke: '#7c3aed',
        fill: 'transparent',
        strokeWidth: 1,
      }, z),
  },
  {
    id: 'kit-social',
    label: 'Social Button',
    icon: Users,
    build: (cx, cy, z) =>
      makeEl('soc', { type: 'ui-social', uiSocial: 'google', x: cx - 125, y: cy - 22, width: 250, height: 44, stroke: '#7c3aed', fill: 'transparent', strokeWidth: 1.25, borderRadius: 8 }, z),
  },
  {
    id: 'kit-editor',
    label: 'Rich Text Editor',
    icon: FileCode,
    build: (cx, cy, z) =>
      makeEl('edt', { type: 'ui-editor', text: '', x: cx - 165, y: cy - 75, width: 330, height: 150, stroke: '#7c3aed', fill: 'transparent', strokeWidth: 1.25, borderRadius: 8 }, z),
  },
  {
    id: 'kit-textarea',
    label: 'Textarea',
    icon: AlignLeft,
    build: (cx, cy, z) =>
      makeEl('txa', { type: 'ui-textarea', uiLabel: 'Description', uiRequired: true, uiHint: 'This is a hint text to help user.', text: 'This is a placeholder.', x: cx - 150, y: cy - 70, width: 300, height: 140, stroke: '#7c3aed', fill: 'transparent', strokeWidth: 1.25, borderRadius: 8 }, z),
  },
  {
    id: 'kit-toggle',
    label: 'Toggle Switch',
    icon: ToggleRight,
    build: (cx, cy, z) =>
      makeEl('tgl', { type: 'ui-toggle', uiChecked: true, uiLabel: 'Remember me', uiHint: 'Save my login details for next time.', x: cx - 135, y: cy - 22, width: 270, height: 44, stroke: '#7c3aed', fill: 'transparent', strokeWidth: 1 }, z),
  },
  {
    id: 'kit-otp',
    label: 'Verification Code (OTP)',
    icon: ShieldCheck,
    build: (cx, cy, z) =>
      makeEl('otp', { type: 'ui-otp', uiLabel: 'Secure code', uiCodeDigits: 6, uiHint: 'This is a hint text to help user.', text: '', x: cx - 165, y: cy - 52, width: 330, height: 104, stroke: '#7c3aed', fill: 'transparent', strokeWidth: 1.25 }, z),
  },
  {
    id: 'kit-video',
    label: 'Video Player',
    icon: PlayCircle,
    build: (cx, cy, z) =>
      makeEl('vid', { type: 'ui-video', x: cx - 160, y: cy - 95, width: 320, height: 190, stroke: '#7c3aed', fill: 'transparent', strokeWidth: 1, borderRadius: 12 }, z),
  },
  {
    id: 'kit-alert-simple',
    label: 'Alert (Simple)',
    icon: AlertTriangle,
    build: (cx, cy, z) =>
      makeEl('alt', { type: 'ui-alert', uiVariant: 'simple', text: "We've just released a new feature", x: cx - 180, y: cy - 28, width: 360, height: 56, stroke: '#7c3aed', fill: 'transparent', strokeWidth: 1.25, borderRadius: 10 }, z),
  },
  {
    id: 'kit-alert-detailed',
    label: 'Alert (Detailed)',
    icon: MessageSquare,
    build: (cx, cy, z) =>
      makeEl('alt', { type: 'ui-alert', uiVariant: 'detailed', text: "We've just released a new feature", body: 'Lorem ipsum dolor sit amet consectetur adipisicing elit.', uiSecondaryAction: 'Dismiss', buttonText: 'View changes', x: cx - 200, y: cy - 52, width: 400, height: 104, stroke: '#7c3aed', fill: 'transparent', strokeWidth: 1.25, borderRadius: 10 }, z),
  },
  {
    id: 'kit-table',
    label: 'Data Table',
    icon: Table2,
    build: (cx, cy, z) =>
      makeEl('tbl', { type: 'ui-table', uiLabel: 'Name,Role,Status,Updated', body: 'Alex Rivera,Designer,Active,2m ago\nSam Chen,Engineer,Review,1h ago\nMaya Patel,PM,Active,3h ago\nJordan Lee,Lead,Paused,1d ago', x: cx - 240, y: cy - 110, width: 480, height: 220, stroke: '#3b82f6', fill: 'transparent', strokeWidth: 1, borderRadius: 8 }, z),
  },
  {
    id: 'kit-breadcrumbs',
    label: 'Breadcrumbs',
    icon: ChevronsRight,
    build: (cx, cy, z) =>
      makeEl('brc', { type: 'ui-breadcrumbs', uiVariant: 'chevron', text: 'Home,Projects,Rubber,Settings', x: cx - 140, y: cy - 16, width: 280, height: 32, stroke: '#3b82f6', fill: 'transparent', strokeWidth: 1 }, z),
  },
  {
    id: 'kit-pagination',
    label: 'Pagination',
    icon: ListOrdered,
    build: (cx, cy, z) =>
      makeEl('pgn', { type: 'ui-pagination', uiCodeDigits: 5, uiSelectedIndex: 1, x: cx - 150, y: cy - 22, width: 300, height: 44, stroke: '#3b82f6', fill: 'transparent', strokeWidth: 1, borderRadius: 8 }, z),
  },
  {
    id: 'kit-tabs',
    label: 'Tabs',
    icon: Rows3,
    build: (cx, cy, z) =>
      makeEl('tab', { type: 'ui-tabs', uiVariant: 'underline', text: 'Overview,Analytics,Members,Billing', uiSelectedIndex: 0, x: cx - 190, y: cy - 22, width: 380, height: 44, stroke: '#3b82f6', fill: 'transparent', strokeWidth: 1, borderRadius: 8 }, z),
  },
  {
    id: 'kit-toast',
    label: 'Toast Notification',
    icon: BellRing,
    build: (cx, cy, z) =>
      makeEl('tst', { type: 'ui-toast', uiVariant: 'success', uiLabel: 'Changes saved', body: 'Your workspace has been updated.', x: cx - 165, y: cy - 34, width: 330, height: 68, stroke: '#10b981', fill: 'transparent', strokeWidth: 1, borderRadius: 10 }, z),
  },
  {
    id: 'kit-upload',
    label: 'File Upload',
    icon: Upload,
    build: (cx, cy, z) =>
      makeEl('upl', { type: 'ui-upload', uiLabel: 'Click to upload or drag & drop', uiHint: 'SVG, PNG, JPG or PDF (max. 10MB)', x: cx - 175, y: cy - 75, width: 350, height: 150, stroke: '#3b82f6', fill: 'transparent', strokeWidth: 1.5, borderRadius: 10 }, z),
  },
  {
    id: 'kit-calendar',
    label: 'Date Picker',
    icon: Calendar,
    build: (cx, cy, z) =>
      makeEl('cal', { type: 'ui-calendar', uiLabel: 'December 2026', uiSelectedIndex: 15, x: cx - 140, y: cy - 145, width: 280, height: 290, stroke: '#3b82f6', fill: 'transparent', strokeWidth: 1, borderRadius: 10 }, z),
  },
];

function BlockPreview({ id, isDark }: { id: string; isDark: boolean }) {
  const s = isDark ? '#52525b' : '#94a3b8';
  const m = isDark ? '#3f3f46' : '#cbd5e1';
  const bg = isDark ? '#27272a' : '#e4e4e7';
  const acc = '#6366f1';

  return (
    <svg viewBox="0 0 88 46" className="w-full h-11" fill="none">
      {id === 'kit-hero' && (
        <>
          <rect x="20" y="6" width="48" height="5" rx="2.5" fill={s} />
          <rect x="28" y="14" width="32" height="3" rx="1.5" fill={m} />
          <rect x="26" y="21" width="16" height="5" rx="2.5" fill={acc} />
          <rect x="46" y="21" width="16" height="5" rx="2.5" fill={bg} />
          <rect x="14" y="30" width="60" height="14" rx="2" fill={bg} stroke={m} strokeWidth="0.8" />
        </>
      )}
      {id === 'kit-bento' && (
        <>
          <rect x="8" y="6" width="42" height="16" rx="2.5" fill={bg} stroke={m} strokeWidth="0.8" />
          <rect x="54" y="6" width="26" height="16" rx="2.5" fill={bg} stroke={m} strokeWidth="0.8" />
          <rect x="8" y="25" width="26" height="16" rx="2.5" fill={bg} stroke={m} strokeWidth="0.8" />
          <rect x="38" y="25" width="42" height="16" rx="2.5" fill={bg} stroke={m} strokeWidth="0.8" />
        </>
      )}
      {id === 'kit-pricing' && (
        <>
          <rect x="8" y="8" width="21" height="32" rx="2.5" fill={bg} stroke={m} strokeWidth="0.8" />
          <rect x="33.5" y="5" width="21" height="36" rx="2.5" fill={isDark ? '#18181b' : '#18181b'} stroke={acc} strokeWidth="1" />
          <rect x="59" y="8" width="21" height="32" rx="2.5" fill={bg} stroke={m} strokeWidth="0.8" />
          <rect x="38" y="18" width="12" height="3" rx="1.5" fill={acc} />
        </>
      )}
      {id === 'kit-navbar' && (
        <>
          <rect x="6" y="16" width="76" height="14" rx="3" fill={bg} stroke={m} strokeWidth="0.8" />
          <rect x="11" y="20" width="6" height="6" rx="1.5" fill={acc} />
          <rect x="28" y="22" width="10" height="2" rx="1" fill={s} />
          <rect x="41" y="22" width="10" height="2" rx="1" fill={s} />
          <rect x="64" y="19.5" width="14" height="7" rx="2" fill={acc} />
        </>
      )}
      {id === 'kit-auth' && (
        <>
          <rect x="8" y="6" width="72" height="34" rx="3" fill={bg} stroke={m} strokeWidth="0.8" />
          <rect x="10" y="8" width="30" height="30" rx="2" fill={acc} opacity="0.85" />
          <rect x="47" y="12" width="26" height="4" rx="2" fill={s} />
          <rect x="47" y="19" width="26" height="4" rx="1.5" fill={m} />
          <rect x="47" y="26" width="26" height="6" rx="2" fill={s} />
        </>
      )}
      {id === 'kit-footer' && (
        <>
          <rect x="8" y="10" width="16" height="4" rx="1.5" fill={acc} />
          <rect x="34" y="10" width="10" height="2" rx="1" fill={s} />
          <rect x="34" y="15" width="12" height="2" rx="1" fill={m} />
          <rect x="52" y="10" width="10" height="2" rx="1" fill={s} />
          <rect x="52" y="15" width="12" height="2" rx="1" fill={m} />
          <rect x="68" y="10" width="10" height="2" rx="1" fill={s} />
          <line x1="8" y1="28" x2="80" y2="28" stroke={m} strokeWidth="0.8" />
          <rect x="8" y="33" width="22" height="3" rx="1.5" fill={m} />
        </>
      )}
      {id === 'kit-sidebar' && (
        <>
          <rect x="24" y="4" width="40" height="38" rx="3" fill={bg} stroke={m} strokeWidth="0.8" />
          <rect x="28" y="9" width="32" height="4" rx="1.5" fill={m} />
          <rect x="28" y="17" width="32" height="4" rx="1.5" fill={acc} opacity="0.7" />
          <rect x="28" y="24" width="24" height="3" rx="1.5" fill={s} />
          <rect x="28" y="30" width="28" height="3" rx="1.5" fill={s} />
        </>
      )}
      {id === 'kit-faq' && (
        <>
          <rect x="14" y="6" width="60" height="14" rx="2" fill={bg} stroke={m} strokeWidth="0.8" />
          <rect x="18" y="10" width="34" height="2.5" rx="1.2" fill={s} />
          <rect x="18" y="15" width="44" height="2" rx="1" fill={m} />
          <line x1="14" y1="27" x2="74" y2="27" stroke={m} strokeWidth="0.8" />
          <line x1="14" y1="36" x2="74" y2="36" stroke={m} strokeWidth="0.8" />
          <rect x="18" y="22" width="30" height="2" rx="1" fill={s} />
          <rect x="18" y="31" width="36" height="2" rx="1" fill={s} />
        </>
      )}
      {id === 'kit-logos' && (
        <>
          {[0, 1, 2, 3].map((c) => (
            <rect key={`a${c}`} x={10 + c * 18} y="10" width="14" height="10" rx="2" fill={bg} stroke={m} strokeWidth="0.7" />
          ))}
          {[0, 1, 2, 3].map((c) => (
            <rect key={`b${c}`} x={10 + c * 18} y="25" width="14" height="10" rx="2" fill={bg} stroke={m} strokeWidth="0.7" />
          ))}
        </>
      )}
      {id === 'kit-cta' && (
        <>
          <rect x="8" y="8" width="72" height="30" rx="3.5" fill={acc} opacity="0.22" stroke={acc} strokeWidth="0.8" />
          <rect x="15" y="15" width="30" height="4" rx="2" fill={s} />
          <rect x="15" y="22" width="22" height="3" rx="1.5" fill={m} />
          <rect x="15" y="28" width="18" height="5" rx="2.5" fill={acc} />
          <rect x="52" y="13" width="22" height="20" rx="2.5" fill={bg} />
        </>
      )}
      {id === 'kit-testimonials' && (
        <>
          {[0, 1, 2].map((c) => (
            <g key={c}>
              <rect x={8 + c * 25} y="10" width="22" height="26" rx="2.5" fill={bg} stroke={m} strokeWidth="0.8" />
              <circle cx={14 + c * 25} cy="16" r="2.5" fill={s} />
              <rect x={11 + c * 25} y="22" width="15" height="2" rx="1" fill={s} />
              <rect x={11 + c * 25} y="26" width="11" height="2" rx="1" fill={m} />
            </g>
          ))}
        </>
      )}
      {id === 'kit-contact' && (
        <>
          <rect x="10" y="12" width="24" height="3.5" rx="1.5" fill={s} />
          <rect x="10" y="20" width="18" height="2.5" rx="1" fill={m} />
          <rect x="10" y="26" width="20" height="2.5" rx="1" fill={m} />
          <rect x="42" y="8" width="36" height="30" rx="2.5" fill={bg} stroke={m} strokeWidth="0.8" />
          <rect x="46" y="13" width="28" height="4" rx="1.5" fill={m} />
          <rect x="46" y="20" width="28" height="8" rx="1.5" fill={m} />
          <rect x="46" y="31" width="28" height="4" rx="1.5" fill={acc} />
        </>
      )}
      {id === 'kit-waitlist' && (
        <>
          <rect x="24" y="10" width="40" height="4.5" rx="2" fill={s} />
          <rect x="18" y="21" width="34" height="8" rx="2" fill={bg} stroke={m} strokeWidth="0.8" />
          <rect x="55" y="21" width="16" height="8" rx="2" fill={acc} />
          <circle cx="38" cy="36" r="2.2" fill={m} />
          <circle cx="42" cy="36" r="2.2" fill={s} />
          <circle cx="46" cy="36" r="2.2" fill={m} />
        </>
      )}
      {id === 'kit-stats' && (
        <>
          <rect x="8" y="12" width="28" height="5" rx="2" fill={s} />
          <rect x="8" y="21" width="20" height="3" rx="1.5" fill={m} />
          <rect x="44" y="6" width="36" height="15" rx="2.5" fill={bg} stroke={m} strokeWidth="0.8" />
          <rect x="44" y="24" width="17" height="15" rx="2.5" fill={bg} stroke={m} strokeWidth="0.8" />
          <rect x="63" y="24" width="17" height="15" rx="2.5" fill={bg} stroke={m} strokeWidth="0.8" />
        </>
      )}
      {id === 'kit-team' && (
        <>
          {[0, 1, 2, 3].map((c) => (
            <g key={c}>
              <circle cx={17 + c * 18} cy="19" r="6" fill={s} />
              <rect x={11 + c * 18} y="28" width="12" height="2.5" rx="1.2" fill={s} />
              <rect x={13 + c * 18} y="33" width="8" height="2" rx="1" fill={m} />
            </g>
          ))}
        </>
      )}
      {id === 'kit-blog' && (
        <>
          <rect x="8" y="6" width="72" height="16" rx="2.5" fill={bg} stroke={m} strokeWidth="0.8" />
          <rect x="10" y="8" width="30" height="12" rx="1.5" fill={m} />
          {[0, 1, 2].map((c) => (
            <rect key={c} x={8 + c * 25} y="26" width="22" height="14" rx="2" fill={bg} stroke={m} strokeWidth="0.8" />
          ))}
        </>
      )}
      {id === 'kit-integrations' && (
        <>
          {[0, 1, 2].map((c) => (
            <rect key={`t${c}`} x={10 + c * 24} y="8" width="20" height="13" rx="2.5" fill={bg} stroke={m} strokeWidth="0.8" />
          ))}
          {[0, 1, 2].map((c) => (
            <rect key={`b${c}`} x={10 + c * 24} y="25" width="20" height="13" rx="2.5" fill={bg} stroke={m} strokeWidth="0.8" />
          ))}
          <circle cx="16" cy="14.5" r="2.2" fill={acc} />
          <circle cx="40" cy="14.5" r="2.2" fill="#10b981" />
          <circle cx="64" cy="31.5" r="2.2" fill="#f59e0b" />
        </>
      )}
      {id === 'kit-compare' && (
        <>
          <rect x="44" y="6" width="16" height="34" rx="2" fill={acc} opacity="0.18" stroke={acc} strokeWidth="0.8" />
          {[14, 22, 30].map((y) => (
            <line key={y} x1="10" y1={y} x2="78" y2={y} stroke={m} strokeWidth="0.8" />
          ))}
          <circle cx="52" cy="18" r="1.8" fill={acc} />
          <circle cx="52" cy="26" r="1.8" fill={acc} />
        </>
      )}
      {id === 'kit-announcement' && (
        <>
          <rect x="6" y="16" width="76" height="14" rx="3" fill={acc} opacity="0.88" />
          <rect x="22" y="21.5" width="32" height="3" rx="1.5" fill="#ffffff" opacity="0.85" />
          <circle cx="75" cy="23" r="1.6" fill="#ffffff" />
        </>
      )}
      {id === 'kit-settings' && (
        <>
          <rect x="8" y="6" width="20" height="34" rx="2" fill={bg} stroke={m} strokeWidth="0.8" />
          <rect x="34" y="10" width="24" height="3.5" rx="1.5" fill={s} />
          <rect x="34" y="18" width="42" height="6" rx="1.5" fill={bg} stroke={m} strokeWidth="0.7" />
          <rect x="34" y="28" width="42" height="6" rx="1.5" fill={bg} stroke={m} strokeWidth="0.7" />
          <rect x="66" y="29.5" width="8" height="3" rx="1.5" fill={acc} />
        </>
      )}
      {id === 'kit-chatbot' && (
        <>
          <circle cx="44" cy="13" r="5" fill={acc} opacity="0.7" />
          <rect x="28" y="21" width="32" height="3.5" rx="1.7" fill={s} />
          <rect x="14" y="28" width="60" height="12" rx="3" fill={bg} stroke={m} strokeWidth="0.8" />
          <circle cx="67" cy="34" r="3" fill={acc} />
        </>
      )}
      {id === 'kit-steps' && (
        <>
          <line x1="20" y1="16" x2="68" y2="16" stroke={m} strokeDasharray="2 2" strokeWidth="1" />
          {[0, 1, 2].map((c) => (
            <g key={c}>
              <circle cx={20 + c * 24} cy="16" r="5" fill={acc} />
              <rect x={12 + c * 24} y="25" width="16" height="3" rx="1.5" fill={s} />
              <rect x={14 + c * 24} y="31" width="12" height="2" rx="1" fill={m} />
            </g>
          ))}
        </>
      )}
      {id === 'kit-dashboard' && (
        <>
          <rect x="8" y="6" width="14" height="34" rx="2" fill={bg} stroke={m} strokeWidth="0.7" />
          {[0, 1, 2].map((c) => (
            <rect key={c} x={26 + c * 18.5} y="6" width="16" height="10" rx="2" fill={bg} stroke={m} strokeWidth="0.7" />
          ))}
          <rect x="26" y="19" width="54" height="21" rx="2" fill={bg} stroke={m} strokeWidth="0.7" />
          <path d="M30 34 L42 26 L54 31 L66 23 L76 28" stroke={acc} strokeWidth="1.4" fill="none" />
        </>
      )}
      {id === 'kit-empty' && (
        <>
          <text x="44" y="21" textAnchor="middle" fill={acc} fontSize="14" fontWeight="800">
            404
          </text>
          <rect x="26" y="26" width="36" height="3" rx="1.5" fill={m} />
          <rect x="34" y="33" width="20" height="5" rx="2.5" fill={acc} />
        </>
      )}
    </svg>
  );
}

interface BlockLayoutOption {
  variant: string;
  label: string;
  w?: number;
  h?: number;
}

const BLOCK_LAYOUTS: Record<string, BlockLayoutOption[]> = {
  'kit-hero': [
    { variant: 'centered', label: 'Centered', w: 720, h: 520 },
    { variant: 'split', label: 'Split Right', w: 720, h: 460 },
    { variant: 'split-reverse', label: 'Split Left', w: 720, h: 460 },
    { variant: 'minimal', label: 'Minimal', w: 720, h: 380 },
    { variant: 'gradient-card', label: 'Gradient Card', w: 720, h: 420 },
    { variant: 'video-hero', label: 'Video Hero', w: 720, h: 500 },
  ],
  'kit-bento': [
    { variant: 'bento-2x2', label: 'Bento 2×2', w: 720, h: 520 },
    { variant: 'grid-3x2', label: 'Grid 3×2', w: 760, h: 500 },
    { variant: 'showcase-3col', label: 'Showcase 3-Col', w: 760, h: 440 },
    { variant: 'icon-list-3x2', label: 'Icon List 3×2', w: 760, h: 260 },
  ],
  'kit-pricing': [
    { variant: 'pricing-contrast', label: 'Contrast', w: 760, h: 520 },
    { variant: 'pricing-toggle', label: 'Toggle', w: 760, h: 540 },
  ],
  'kit-navbar': [
    { variant: 'classic', label: 'Classic', w: 720, h: 60 },
    { variant: 'theme-split', label: 'Split + Theme', w: 720, h: 60 },
    { variant: 'floating-pill', label: 'Floating Pill', w: 620, h: 56 },
    { variant: 'search-bar', label: 'Search + Theme', w: 720, h: 60 },
  ],
  'kit-auth': [
    { variant: 'centered', label: 'Centered', w: 720, h: 500 },
    { variant: 'split', label: 'Split', w: 720, h: 460 },
    { variant: 'split-card', label: 'Split Card', w: 720, h: 460 },
    { variant: 'split-social', label: 'Split Social', w: 720, h: 460 },
  ],
  'kit-footer': [
    { variant: 'centered', label: 'Centered', w: 720, h: 200 },
    { variant: 'wordmark', label: 'Wordmark', w: 720, h: 320 },
    { variant: 'columns', label: 'Columns', w: 720, h: 240 },
    { variant: 'newsletter', label: 'Newsletter', w: 720, h: 240 },
  ],
  'kit-sidebar': [
    { variant: 'workspace', label: 'Workspace', w: 250, h: 520 },
    { variant: 'collapsible', label: 'Classic', w: 250, h: 480 },
    { variant: 'dual-rail', label: 'Dual Rail', w: 280, h: 480 },
    { variant: 'compact-rail', label: 'Icon Rail', w: 72, h: 460 },
  ],
  'kit-faq': [
    { variant: 'accordion', label: 'Accordion', w: 720, h: 440 },
    { variant: 'split', label: 'Split', w: 720, h: 400 },
    { variant: 'grid-2col', label: 'Grid 2-Col', w: 720, h: 340 },
    { variant: 'cards', label: 'Cards', w: 720, h: 440 },
  ],
  'kit-logos': [
    { variant: 'grid', label: 'Grid 6×3', w: 720, h: 340 },
    { variant: 'single-row', label: 'Single Row', w: 720, h: 140 },
    { variant: 'double-row', label: 'Double Row', w: 720, h: 210 },
    { variant: 'split', label: 'Split', w: 720, h: 240 },
  ],
  'kit-cta': [
    { variant: 'split-media', label: 'Split Media', w: 720, h: 330 },
    { variant: 'banner', label: 'Banner', w: 720, h: 220 },
    { variant: 'device', label: 'Device', w: 720, h: 340 },
    { variant: 'centered', label: 'Centered', w: 720, h: 280 },
  ],
  'kit-testimonials': [
    { variant: 'cards', label: 'Cards', w: 760, h: 410 },
    { variant: 'masonry', label: 'Masonry', w: 760, h: 420 },
    { variant: 'single', label: 'Pull Quote', w: 720, h: 280 },
    { variant: 'marquee', label: 'Marquee', w: 760, h: 360 },
  ],
  'kit-contact': [
    { variant: 'split', label: 'Split Info', w: 720, h: 380 },
    { variant: 'centered', label: 'Centered', w: 720, h: 400 },
    { variant: 'cards', label: 'Info Cards', w: 720, h: 420 },
    { variant: 'split-map', label: 'Form + Map', w: 720, h: 380 },
  ],
  'kit-waitlist': [
    { variant: 'centered', label: 'Centered', w: 680, h: 250 },
    { variant: 'banner', label: 'Banner', w: 720, h: 150 },
    { variant: 'split', label: 'Split', w: 720, h: 240 },
    { variant: 'minimal', label: 'Minimal', w: 720, h: 96 },
  ],
  'kit-stats': [
    { variant: 'bento', label: 'Bento KPI', w: 720, h: 340 },
    { variant: 'sparklines', label: 'Sparklines', w: 720, h: 290 },
    { variant: 'dot-matrix', label: 'Dot Matrix', w: 720, h: 340 },
    { variant: 'carded', label: 'Carded', w: 720, h: 170 },
    { variant: 'strip', label: 'KPI Strip', w: 720, h: 140 },
  ],
  'kit-team': [
    { variant: 'grid', label: 'Avatars', w: 720, h: 280 },
    { variant: 'cards', label: 'Cards', w: 720, h: 340 },
    { variant: 'split', label: 'Split', w: 720, h: 340 },
    { variant: 'list', label: 'List', w: 720, h: 350 },
  ],
  'kit-blog': [
    { variant: 'featured', label: 'Featured', w: 720, h: 440 },
    { variant: 'bento', label: 'Bento', w: 720, h: 360 },
    { variant: 'split', label: 'Split', w: 720, h: 320 },
    { variant: 'grid', label: 'Grid 3-Col', w: 720, h: 300 },
    { variant: 'list', label: 'List', w: 720, h: 340 },
    { variant: 'minimal', label: 'Minimal', w: 720, h: 280 },
  ],
  'kit-integrations': [
    { variant: 'grid', label: 'App Grid', w: 720, h: 340 },
    { variant: 'featured', label: 'Icon Tiles', w: 720, h: 320 },
    { variant: 'orbit', label: 'Orbit Hub', w: 720, h: 380 },
    { variant: 'list', label: 'List', w: 720, h: 320 },
  ],
  'kit-compare': [
    { variant: 'pricing', label: 'Matrix', w: 720, h: 360 },
    { variant: 'versus', label: 'Us vs Them', w: 720, h: 340 },
    { variant: 'checkgrid', label: 'Check Grid', w: 720, h: 320 },
    { variant: 'spec', label: 'Spec Sheet', w: 720, h: 340 },
  ],
  'kit-announcement': [
    { variant: 'banner', label: 'Banner', w: 680, h: 48 },
    { variant: 'pill', label: 'Pill', w: 520, h: 44 },
    { variant: 'minimal', label: 'Minimal', w: 640, h: 48 },
    { variant: 'countdown', label: 'Countdown', w: 720, h: 52 },
  ],
  'kit-settings': [
    { variant: 'sidebar', label: 'Sidebar', w: 720, h: 420 },
    { variant: 'tabs', label: 'Top Tabs', w: 720, h: 400 },
    { variant: 'cards', label: 'Cards', w: 680, h: 360 },
    { variant: 'minimal', label: 'Minimal', w: 680, h: 320 },
  ],
  'kit-chatbot': [
    { variant: 'welcome', label: 'Welcome', w: 740, h: 460 },
    { variant: 'thread', label: 'Thread + Code', w: 740, h: 480 },
    { variant: 'minimal', label: 'Minimal', w: 700, h: 400 },
    { variant: 'widget', label: 'Chat Widget', w: 320, h: 420 },
  ],
  'kit-steps': [
    { variant: 'horizontal', label: 'Horizontal', w: 720, h: 300 },
    { variant: 'vertical', label: 'Vertical', w: 680, h: 340 },
    { variant: 'split', label: 'Split', w: 720, h: 320 },
    { variant: 'bento', label: 'Bento', w: 720, h: 340 },
  ],
  'kit-dashboard': [
    { variant: 'analytics', label: 'Analytics', w: 740, h: 440 },
    { variant: 'executive', label: 'Executive', w: 740, h: 420 },
    { variant: 'kanban', label: 'Kanban', w: 740, h: 380 },
    { variant: 'table', label: 'Data Table', w: 720, h: 360 },
  ],
  'kit-empty': [
    { variant: '404', label: '404 Page', w: 640, h: 330 },
    { variant: 'empty', label: 'Empty', w: 600, h: 320 },
    { variant: 'maintenance', label: 'Maintenance', w: 600, h: 300 },
    { variant: 'search', label: 'No Results', w: 600, h: 300 },
  ],
};

export function WireframeDrawer() {
  const [query, setQuery] = useState('');
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const isOpen = useRubberStore((s) => s.isWireframeOpen);
  const setOpen = useRubberStore((s) => s.setWireframeOpen);
  const elements = useRubberStore((s) => s.file.elements);
  const setElements = useRubberStore((s) => s.setElements);
  const setSelectedIds = useRubberStore((s) => s.setSelectedIds);
  const setActiveTool = useRubberStore((s) => s.setActiveTool);
  const viewport = useRubberStore((s) => s.viewport);
  const snapToGrid = useRubberStore((s) => s.snapToGrid);
  const setSnapToGrid = useRubberStore((s) => s.setSnapToGrid);
  const theme = useRubberStore((s) => s.theme);
  const isDark = theme === 'dark';

  if (!isOpen) return null;

  const handleTileClick = (tile: KitTile) => {
    if (tile.tool) {
      setActiveTool(tile.tool);
      return;
    }
    if (!tile.build) return;
    const cx = (340 - viewport.x) / viewport.zoom;
    const cy = (300 - viewport.y) / viewport.zoom;
    const el = tile.build(cx, cy, elements.length + 1, isDark);
    setElements([...elements, el], true);
    setSelectedIds([el.id]);
    setActiveTool('select');
  };

  const q = query.trim().toLowerCase();
  const filterTiles = (tiles: KitTile[]) =>
    q ? tiles.filter((t) => t.label.toLowerCase().includes(q)) : tiles;

  const renderSection = (title: string, tiles: KitTile[]) => {
    const filtered = filterTiles(tiles);
    if (filtered.length === 0) return null;
    return (
      <div className="space-y-2">
        <div className={`text-xs font-medium px-0.5 ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
          {title}
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {filtered.map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.id}
                type="button"
                title={tile.label}
                onClick={() => handleTileClick(tile)}
                className={`aspect-square rounded-lg flex items-center justify-center transition-colors ${
                  isDark
                    ? 'text-zinc-200 hover:bg-zinc-800/90 hover:text-white'
                    : 'text-zinc-800 hover:bg-zinc-100 hover:text-black'
                }`}
              >
                <Icon className="w-5 h-5 stroke-[1.6]" />
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const hasAnyResult =
    filterTiles(FRAMES).length > 0 ||
    filterTiles([...UI_KIT, ...WIREFRAMES]).length > 0 ||
    filterTiles(TOOLS).length > 0 ||
    filterTiles(BLOCKS).length > 0;

  const selectedBlock = selectedBlockId
    ? BLOCKS.find((b) => b.id === selectedBlockId) || null
    : null;
  const selectedLayouts = selectedBlock ? BLOCK_LAYOUTS[selectedBlock.id] || [] : [];

  const handleLayoutPick = (tile: KitTile, opt: BlockLayoutOption) => {
    if (!tile.build) return;
    const cx = (340 - viewport.x) / viewport.zoom;
    const cy = (300 - viewport.y) / viewport.zoom;
    const base = tile.build(cx, cy, elements.length + 1, isDark);
    const w = opt.w ?? base.width;
    const h = opt.h ?? base.height;
    const el: CanvasElement = {
      ...base,
      uiVariant: opt.variant,
      width: w,
      height: h,
      x: cx - w / 2,
      y: cy - h / 2,
      uiChecked: opt.variant === 'classic' ? false : base.uiChecked,
    };
    setElements([...elements, el], true);
    setSelectedIds([el.id]);
    setActiveTool('select');
  };

  return (
    <div
      className={`fixed top-14 right-3 bottom-3 w-[290px] max-w-[calc(100%-24px)] z-40 flex flex-col rounded-2xl border overflow-hidden ${
        isDark
          ? 'glass-panel-dark text-zinc-100'
          : 'glass-panel-light text-zinc-900'
      }`}
    >
      {/* Minimal Header */}
      <div
        className={`flex items-center justify-between px-3.5 py-2.5 border-b shrink-0 ${
          isDark ? 'border-zinc-800/80' : 'border-zinc-200'
        }`}
      >
        {selectedBlock ? (
          <button
            type="button"
            onClick={() => setSelectedBlockId(null)}
            className="flex items-center gap-1.5 text-xs font-semibold hover:text-blue-400 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{selectedBlock.label} Layouts</span>
          </button>
        ) : (
          <span className="text-xs font-semibold">Elements</span>
        )}
        <button
          type="button"
          onClick={() => {
            setSelectedBlockId(null);
            setOpen(false);
          }}
          className={`p-1 rounded text-zinc-500 ${isDark ? 'hover:bg-zinc-800/60 hover:text-zinc-200' : 'hover:bg-zinc-100 hover:text-zinc-900'}`}
          title="Close"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {selectedBlock ? (
        <div className="flex-1 overflow-y-auto no-scrollbar p-3.5 space-y-2.5">
          <div className={`text-[11px] ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
            Pick a layout to add to canvas:
          </div>
          <div className="grid grid-cols-2 gap-2">
            {selectedLayouts.map((opt) => (
              <button
                key={opt.variant}
                type="button"
                onClick={() => handleLayoutPick(selectedBlock, opt)}
                className={`rounded-lg border p-2 flex flex-col gap-1.5 transition-colors text-left ${
                  isDark
                    ? 'bg-[#18181b] border-zinc-800 hover:border-blue-500/60 text-zinc-200'
                    : 'bg-zinc-50 border-zinc-200 hover:border-blue-400 text-zinc-800'
                }`}
              >
                <div
                  className={`rounded-md overflow-hidden p-0.5 ${
                    isDark ? 'bg-[#111113]' : 'bg-white'
                  }`}
                >
                  <LayoutPreview blockId={selectedBlock.id} variant={opt.variant} isDark={isDark} />
                </div>
                <span className="text-[11px] font-medium px-0.5 truncate">
                  {opt.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* Search Input */}
          <div className="px-3.5 pt-2.5 shrink-0">
            <div
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border ${
                isDark
                  ? 'bg-[#18181b] border-zinc-800 text-zinc-100'
                  : 'bg-zinc-50 border-zinc-200 text-zinc-900'
              }`}
            >
              <Search className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search tools, inputs, blocks..."
                className="w-full bg-transparent text-xs outline-none placeholder:text-zinc-500"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="text-zinc-500 hover:text-zinc-300"
                  title="Clear search"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto no-scrollbar p-3.5 space-y-5">
            {renderSection('Frames', FRAMES)}
            {renderSection('Wireframe', [...UI_KIT, ...WIREFRAMES])}
            {renderSection('Tools', TOOLS)}
            {filterTiles(BLOCKS).length > 0 && (
              <div className="space-y-2">
                <div className={`text-xs font-medium px-0.5 ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
                  Blocks
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {filterTiles(BLOCKS).map((tile) => (
                    <button
                      key={tile.id}
                      type="button"
                      onClick={() => {
                        if (BLOCK_LAYOUTS[tile.id]?.length) {
                          setSelectedBlockId(tile.id);
                        } else {
                          handleTileClick(tile);
                        }
                      }}
                      className={`rounded-lg border p-1.5 flex flex-col gap-1 transition-colors text-left ${
                        isDark
                          ? 'bg-[#18181b] border-zinc-800 hover:border-zinc-600 text-zinc-200'
                          : 'bg-zinc-50 border-zinc-200 hover:border-zinc-400 text-zinc-800'
                      }`}
                    >
                      <div
                        className={`rounded-md overflow-hidden p-0.5 ${
                          isDark ? 'bg-[#111113]' : 'bg-white'
                        }`}
                      >
                        <BlockPreview id={tile.id} isDark={isDark} />
                      </div>
                      <span className="text-[10.5px] font-medium px-0.5 truncate">
                        {tile.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {!hasAnyResult && (
              <div className="text-center py-8 text-xs text-zinc-500">
                No matching elements
              </div>
            )}
          </div>
        </>
      )}

      {/* Footer: Snap-to-grid toggle */}
      <div
        className={`px-3.5 py-2 border-t flex items-center justify-between shrink-0 ${
          isDark ? 'border-zinc-800/80' : 'border-zinc-200'
        }`}
      >
        <span className={`flex items-center gap-1.5 text-[11px] ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
          <Magnet className="w-3.5 h-3.5" />
          Snap 8px Grid
        </span>
        <button
          type="button"
          onClick={() => setSnapToGrid(!snapToGrid)}
          className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition-colors ${
            snapToGrid
              ? 'bg-blue-600 border-blue-500 text-white'
              : isDark
              ? 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
              : 'bg-zinc-100 border-zinc-300 text-zinc-600'
          }`}
        >
          {snapToGrid ? 'ON' : 'OFF'}
        </button>
      </div>
    </div>
  );
}
