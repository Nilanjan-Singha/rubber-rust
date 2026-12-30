import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDown,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpToLine,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Plus,
  RotateCw,
  SlidersHorizontal,
  Trash2,
  Unlock,
} from 'lucide-react';
import { useRubberStore } from '../store/useRubberStore';
import { UI_WIDGET_TYPES } from '../canvas/renderUiWidgets';
import { InlineIconPicker } from './InlineIconPicker';
import type { CanvasElement } from '../types/rubber';

const SWATCHES = ['#a1a1aa', '#60a5fa', '#a78bfa', '#34d399', '#fbbf24', '#f87171', '#f472b6', '#ffffff'];

export function PropertiesPanel() {
  const selectedIds = useRubberStore((s) => s.selectedIds);
  const elements = useRubberStore((s) => s.file.elements);
  const updateElement = useRubberStore((s) => s.updateElement);
  const setElements = useRubberStore((s) => s.setElements);
  const setSelectedIds = useRubberStore((s) => s.setSelectedIds);
  const deleteSelected = useRubberStore((s) => s.deleteSelected);
  const isDslOpen = useRubberStore((s) => s.isDslOpen);
  const isAiChatOpen = useRubberStore((s) => s.isAiChatOpen);
  const isIconPickerOpen = useRubberStore((s) => s.isIconPickerOpen);
  const isWireframeOpen = useRubberStore((s) => s.isWireframeOpen);
  const theme = useRubberStore((s) => s.theme);
  const isDark = theme === 'dark';

  if (
    isDslOpen ||
    isAiChatOpen ||
    isIconPickerOpen ||
    isWireframeOpen ||
    selectedIds.length !== 1
  ) {
    return null;
  }

  const el = elements.find((e) => e.id === selectedIds[0]);
  if (!el) return null;

  // Only show the reusable Properties Panel for UI / wireframe components.
  // Basic shapes, icons, text, lines, arrows, and freehand use the bottom mini toolbar.
  const UI_COMPONENT_TYPES = new Set([
    'device',
    'sticky',
    'ui-button',
    'ui-input',
    'ui-card',
    ...UI_WIDGET_TYPES,
  ]);
  if (!UI_COMPONENT_TYPES.has(el.type)) return null;

  const isTitled = el.type === 'figure' || el.type === 'device';
  const isFrame = el.type === 'figure';
  const BLOCK_TYPES = new Set([
    'ui-hero',
    'ui-bento',
    'ui-pricing',
    'ui-navbar',
    'ui-auth',
    'ui-footer',
    'ui-sidebar',
    'ui-faq',
    'ui-logos',
    'ui-cta',
    'ui-testimonials',
    'ui-contact',
    'ui-waitlist',
    'ui-stats',
    'ui-team',
    'ui-blog',
    'ui-integrations',
    'ui-compare',
    'ui-announcement',
    'ui-settings',
    'ui-chatbot',
    'ui-steps',
    'ui-dashboard',
    'ui-empty',
  ]);
  const isBlock = BLOCK_TYPES.has(el.type);
  const HIDE_GENERIC_TEXT_TYPES = new Set([
    'freedraw',
    'icon',
    'ui-erm-table',
    'ui-seq-actor',
    'ui-swimlane',
    'ui-adr-card',
    'ui-api-card',
    'ui-legend',
    'ui-flow-node',
    'ui-section-box',
    'ui-mini-node',
    'ui-arch-card',
    'ui-input',
    'ui-checkbox',
    'ui-toggle',
    'ui-radio',
    'ui-toast',
    'ui-alert',
    'ui-tabs',
    'ui-breadcrumbs',
    'ui-table',
    'ui-upload',
    'ui-badge-group',
    'ui-appstore',
    'ui-social',
    'ui-progress',
    'ui-otp',
    'ui-divider',
    'ui-skeleton',
    'ui-pagination',
    'ui-calendar',
  ]);
  const supportsText = !HIDE_GENERIC_TEXT_TYPES.has(el.type);
  const supportsFill =
    isBlock ||
    new Set(['sticky', 'device', 'ui-button', 'ui-card', 'ui-dropdown', 'ui-badge', 'ui-flow-node', 'ui-mini-node']).has(el.type);
  const supportsStrokeWidth = new Set([
    'device',
    'sticky',
    'ui-card',
    'ui-button',
    'ui-input',
    'ui-dropdown',
    'ui-arch-card',
    'ui-erm-table',
    'ui-divider',
    'ui-seq-actor',
    'ui-swimlane',
    'ui-adr-card',
    'ui-api-card',
    'ui-legend',
    'ui-flow-node',
    'ui-section-box',
    'ui-mini-node',
  ]).has(el.type);
  const supportsRadius =
    isBlock ||
    new Set([
      'device',
      'sticky',
      'ui-button',
      'ui-input',
      'ui-dropdown',
      'ui-card',
      'ui-badge',
      'ui-arch-card',
      'ui-erm-table',
      'ui-seq-actor',
      'ui-swimlane',
      'ui-adr-card',
      'ui-api-card',
      'ui-legend',
      'ui-flow-node',
      'ui-section-box',
      'ui-mini-node',
      'ui-table',
      'ui-alert',
      'ui-toast',
      'ui-upload',
      'ui-calendar',
      'ui-video',
    ]).has(el.type);
  const supportsDashed = new Set(['device', 'sticky', 'ui-card', 'ui-divider', 'ui-upload']).has(el.type);
  const supportsRotation = new Set([
    'sticky',
    'device',
    'ui-button',
    'ui-badge',
    'ui-card',
    'ui-avatar',
    'ui-qr',
    'ui-video',
    'ui-arch-card',
  ]).has(el.type);
  const supportsFullTypography = el.type === 'sticky';
  const supportsFontSizeOnly = new Set(['ui-button', 'ui-badge', 'ui-dropdown', 'ui-card']).has(el.type);
  const supportsAlignRow = Boolean(el.figureId) && !isBlock;
  const supportsShape =
    el.type !== 'line' &&
    el.type !== 'arrow' &&
    el.type !== 'freedraw' &&
    el.type !== 'text';

  const patch = (p: Partial<CanvasElement>, push = false) =>
    updateElement(el.id, p, push);

  const labelCls = `text-[10px] font-semibold uppercase tracking-wider ${
    isDark ? 'text-zinc-500' : 'text-zinc-400'
  }`;
  const inputCls = `w-full px-2 py-1 rounded-md border text-xs outline-none ${
    isDark
      ? 'bg-[#18181b] border-zinc-800 text-zinc-100 focus:border-zinc-600'
      : 'bg-zinc-50 border-zinc-200 text-zinc-900 focus:border-zinc-400'
  }`;

  const duplicate = () => {
    const dup: CanvasElement = {
      ...el,
      id: `${el.type === 'figure' ? 'fig' : 'el'}-${Date.now()}`,
      x: el.x + 20,
      y: el.y + 20,
      zIndex: elements.length + 1,
    };
    setElements([...elements, dup], true);
    setSelectedIds([dup.id]);
  };

  // Figma-style Auto Layout runner for Figure frames
  const applyAutoLayout = (
    dir: 'row' | 'column',
    gap: number,
    padding: number
  ) => {
    const children = elements
      .filter((c) => c.id !== el.id && c.figureId === el.id && c.type !== 'line' && c.type !== 'arrow')
      .sort((a, b) => (dir === 'row' ? a.x - b.x : a.y - b.y));

    if (children.length === 0) {
      patch({ autoLayout: true, layoutDirection: dir, layoutGap: gap, layoutPadding: padding }, true);
      return;
    }

    let cx = el.x + padding;
    let cy = el.y + padding;
    let maxW = 0;
    let maxH = 0;
    const updatedMap = new Map<string, Partial<CanvasElement>>();

    children.forEach((child) => {
      updatedMap.set(child.id, { x: cx, y: cy });
      if (dir === 'row') {
        cx += child.width + gap;
        maxH = Math.max(maxH, child.height);
      } else {
        cy += child.height + gap;
        maxW = Math.max(maxW, child.width);
      }
    });

    const newW = dir === 'row' ? cx - gap + padding - el.x : maxW + padding * 2;
    const newH = dir === 'column' ? cy - gap + padding - el.y : maxH + padding * 2;

    const next = elements.map((item) => {
      if (item.id === el.id) {
        return {
          ...item,
          autoLayout: true,
          layoutDirection: dir,
          layoutGap: gap,
          layoutPadding: padding,
          width: Math.max(120, newW),
          height: Math.max(80, newH),
        };
      }
      const p = updatedMap.get(item.id);
      return p ? { ...item, ...p } : item;
    });
    setElements(next, true);
  };

  // Figma-style Alignment (aligns inside parent Figure if nested, or to canvas viewport origin)
  const alignElement = (
    kind: 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom'
  ) => {
    const parent = el.figureId
      ? elements.find((f) => f.id === el.figureId && f.type === 'figure')
      : undefined;
    const ref = parent
      ? { x: parent.x, y: parent.y, w: parent.width, h: parent.height }
      : { x: 80, y: 80, w: 640, h: 400 };
    if (kind === 'left') patch({ x: ref.x }, true);
    else if (kind === 'centerX') patch({ x: ref.x + (ref.w - el.width) / 2 }, true);
    else if (kind === 'right') patch({ x: ref.x + ref.w - el.width }, true);
    else if (kind === 'top') patch({ y: ref.y }, true);
    else if (kind === 'centerY') patch({ y: ref.y + (ref.h - el.height) / 2 }, true);
    else if (kind === 'bottom') patch({ y: ref.y + ref.h - el.height }, true);
  };

  return (
    <aside
      className={`fixed top-14 right-3 bottom-3 w-[272px] max-w-[calc(100%-24px)] z-30 flex flex-col rounded-2xl border overflow-hidden ${
        isDark
          ? 'glass-panel-dark text-zinc-100'
          : 'glass-panel-light text-zinc-900'
      }`}
    >
      {/* Header with Visibility & Lock toggles */}
      <div
        className={`flex items-center justify-between px-3.5 py-2.5 border-b shrink-0 ${
          isDark ? 'border-zinc-800/80' : 'border-zinc-200'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          <span className="text-xs font-semibold truncate">
            {({
              'ui-hero': 'Hero',
              'ui-bento': 'Features',
              'ui-pricing': 'Pricing',
              'ui-navbar': 'Navbar',
              'ui-auth': 'Auth',
              'ui-footer': 'Footer',
              'ui-sidebar': 'Sidebar',
              'ui-faq': 'FAQ',
              'ui-logos': 'Logo Cloud',
              'ui-cta': 'CTA',
              'ui-testimonials': 'Testimonials',
              'ui-contact': 'Contact',
              'ui-waitlist': 'Waitlist',
              'ui-stats': 'Stats',
              'ui-team': 'Team',
              'ui-blog': 'Blog',
              'ui-integrations': 'Integrations',
              'ui-compare': 'Comparison',
              'ui-announcement': 'Announcement',
              'ui-settings': 'Settings',
              'ui-chatbot': 'AI Chatbot',
              'ui-steps': 'Steps',
              'ui-dashboard': 'Dashboard',
              'ui-empty': 'Empty / 404',
              'ui-table': 'Data Table',
              'ui-breadcrumbs': 'Breadcrumbs',
              'ui-pagination': 'Pagination',
              'ui-tabs': 'Tabs',
              'ui-toast': 'Toast',
              'ui-upload': 'File Upload',
              'ui-calendar': 'Date Picker',
              'ui-arch-card': 'Arch Card',
              'ui-badge-group': 'Badge Group',
              'ui-erm-table': 'DB Table (ERM)',
              'ui-seq-actor': 'Sequence Actor',
              'ui-swimlane': 'Swimlane',
              'ui-adr-card': 'ADR Card',
              'ui-api-card': 'API Card',
              'ui-legend': 'Legend Box',
              'ui-flow-node': 'Flow Node',
              'ui-section-box': 'Container Box',
              'ui-mini-node': 'Mini Container',
              'ui-otp': 'OTP Input',
              'ui-qr': 'QR Code',
            } as Record<string, string>)[el.type] ||
              el.type.replace('ui-', '')}
          </span>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => patch({ hidden: !el.hidden }, true)}
            className={`p-1 rounded ${isDark ? 'hover:bg-zinc-800/70' : 'hover:bg-zinc-100'} ${el.hidden ? 'text-amber-400' : 'text-zinc-500'}`}
            title={el.hidden ? 'Show layer' : 'Hide layer'}
          >
            {el.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => patch({ locked: !el.locked }, true)}
            className={`p-1 rounded ${isDark ? 'hover:bg-zinc-800/70' : 'hover:bg-zinc-100'} ${el.locked ? 'text-amber-400' : 'text-zinc-500'}`}
            title={el.locked ? 'Unlock layer' : 'Lock layer'}
          >
            {el.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto no-scrollbar p-3.5 space-y-4">
        {/* Figma Alignment Row (shown when nested inside a Figure frame) */}
        {supportsAlignRow && (
          <div className="grid grid-cols-6 gap-1">
            {(
              [
                ['left', 'Align Left', AlignStartVertical],
                ['centerX', 'Align Center', AlignCenterVertical],
                ['right', 'Align Right', AlignEndVertical],
                ['top', 'Align Top', AlignStartHorizontal],
                ['centerY', 'Align Middle', AlignCenterHorizontal],
                ['bottom', 'Align Bottom', AlignEndHorizontal],
              ] as const
            ).map(([id, title, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => alignElement(id)}
                title={title}
                className={`h-7 rounded-md border flex items-center justify-center transition-colors ${
                  isDark
                    ? 'bg-[#18181b] border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-zinc-100'
                    : 'bg-zinc-50 border-zinc-200 text-zinc-500 hover:border-zinc-400 hover:text-zinc-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>
        )}

        {/* Content / Title */}
        {supportsText && (
          <div className="space-y-1.5">
            <div className={labelCls}>
              {el.type === 'ui-hero' ||
              el.type === 'ui-bento' ||
              el.type === 'ui-pricing' ||
              el.type === 'ui-auth' ||
              el.type === 'ui-faq' ||
              el.type === 'ui-logos' ||
              el.type === 'ui-cta' ||
              el.type === 'ui-testimonials' ||
              el.type === 'ui-contact' ||
              el.type === 'ui-waitlist' ||
              el.type === 'ui-stats' ||
              el.type === 'ui-team' ||
              el.type === 'ui-blog' ||
              el.type === 'ui-integrations' ||
              el.type === 'ui-compare' ||
              el.type === 'ui-settings' ||
              el.type === 'ui-chatbot' ||
              el.type === 'ui-steps' ||
              el.type === 'ui-dashboard' ||
              el.type === 'ui-empty'
                ? 'Heading'
                : el.type === 'ui-announcement'
                ? 'Message'
                : el.type === 'ui-card'
                ? 'Title'
                : isTitled
                ? 'Title / Label'
                : 'Content'}
            </div>
            <textarea
              rows={isTitled || el.type === 'ui-card' ? 1 : 2}
              value={isTitled ? el.title || '' : el.text || ''}
              onChange={(e) =>
                patch(isTitled ? { title: e.target.value } : { text: e.target.value }, false)
              }
              placeholder={isTitled ? 'Frame title...' : 'Enter text...'}
              className={`${inputCls} resize-y`}
            />
          </div>
        )}

        {/* Composite Card / Modal Inner Contents */}
        {el.type === 'ui-card' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div className="space-y-1">
              <div className={labelCls}>Paragraph</div>
              <textarea
                rows={3}
                value={el.body || ''}
                onChange={(e) => patch({ body: e.target.value }, false)}
                placeholder="Write description or body copy..."
                className={`${inputCls} resize-y`}
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className={labelCls}>Image</span>
                {el.imageUrl && (
                  <button
                    type="button"
                    onClick={() => patch({ imageUrl: '' }, true)}
                    className="text-[10px] text-zinc-500 hover:text-red-400"
                  >
                    Remove
                  </button>
                )}
              </div>
              <input
                type="text"
                value={el.imageUrl?.startsWith('data:') ? '' : el.imageUrl || ''}
                onChange={(e) => patch({ imageUrl: e.target.value }, true)}
                placeholder="Paste image URL..."
                className={inputCls}
              />
              <label
                className={`block w-full text-center py-1.5 rounded-md border border-dashed text-[11px] font-medium cursor-pointer transition-colors ${
                  isDark
                    ? 'border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200'
                    : 'border-zinc-300 text-zinc-500 hover:border-zinc-400 hover:text-zinc-800'
                }`}
              >
                Upload Image
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === 'string') {
                        patch({ imageUrl: reader.result }, true);
                      }
                    };
                    reader.readAsDataURL(f);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>

            <div className="space-y-1">
              <div className={labelCls}>Action Button</div>
              <input
                type="text"
                value={el.buttonText || ''}
                onChange={(e) => patch({ buttonText: e.target.value }, false)}
                placeholder="e.g. Confirm (optional)"
                className={inputCls}
              />
            </div>
          </div>
        )}

        {/* Button Variant */}
        {el.type === 'ui-button' && (
          <div className={`space-y-1.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div className={labelCls}>Button Variant</div>
            <div className="grid grid-cols-3 gap-1">
              {(['primary', 'secondary', 'delete'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => patch({ uiVariant: v }, true)}
                  className={`py-1 rounded-md border text-[11px] font-medium capitalize transition-colors ${
                    (el.uiVariant || 'primary') === v
                      ? v === 'delete'
                        ? 'bg-red-600/20 border-red-500/50 text-red-400'
                        : 'bg-blue-600/20 border-blue-500/40 text-blue-400'
                      : isDark
                      ? 'bg-zinc-900 border-zinc-800 text-zinc-400'
                      : 'bg-zinc-50 border-zinc-200 text-zinc-600'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input / Textarea Customization */}
        {(el.type === 'ui-input' || el.type === 'ui-textarea') && (
          <div className={`space-y-2 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div className="space-y-1">
              <div className={labelCls}>Label</div>
              <input
                type="text"
                value={el.uiLabel || ''}
                onChange={(e) => patch({ uiLabel: e.target.value }, false)}
                placeholder="e.g. Email"
                className={inputCls}
              />
            </div>
            <label className="flex items-center justify-between text-xs cursor-pointer">
              <span className={isDark ? 'text-zinc-300' : 'text-zinc-700'}>Required (*)</span>
              <input
                type="checkbox"
                checked={Boolean(el.uiRequired)}
                onChange={(e) => patch({ uiRequired: e.target.checked }, true)}
                className="accent-blue-500"
              />
            </label>
            <div className="space-y-1">
              <div className={labelCls}>Hint Text</div>
              <input
                type="text"
                value={el.uiHint || ''}
                onChange={(e) => patch({ uiHint: e.target.value }, false)}
                placeholder="Helper text below field..."
                className={inputCls}
              />
            </div>
          </div>
        )}

        {/* Badge Variant */}
        {el.type === 'ui-badge' && (
          <div className={`space-y-1.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div className={labelCls}>Badge Style</div>
            <div className="grid grid-cols-3 gap-1">
              {(['pill', 'rounded', 'outline'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => patch({ uiVariant: v }, true)}
                  className={`py-1 rounded-md border text-[11px] font-medium capitalize transition-colors ${
                    (el.uiVariant || 'pill') === v
                      ? 'bg-blue-600/20 border-blue-500/40 text-blue-400'
                      : isDark
                      ? 'bg-zinc-900 border-zinc-800 text-zinc-400'
                      : 'bg-zinc-50 border-zinc-200 text-zinc-600'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Badge Group Pill Text */}
        {el.type === 'ui-badge-group' && (
          <div className={`space-y-1.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div className={labelCls}>Badge Pill Text</div>
            <input
              type="text"
              value={el.uiBadgeText || ''}
              onChange={(e) => patch({ uiBadgeText: e.target.value }, false)}
              placeholder="New feature"
              className={inputCls}
            />
          </div>
        )}

        {/* App Store Badge Selector */}
        {el.type === 'ui-store' && (
          <div className={`space-y-1.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div className={labelCls}>Store</div>
            <select
              value={el.uiStore || 'app-store'}
              onChange={(e) =>
                patch(
                  { uiStore: e.target.value as 'google-play' | 'app-store' | 'galaxy-store' },
                  true
                )
              }
              className={inputCls}
            >
              <option value="google-play">Google Play</option>
              <option value="app-store">App Store</option>
              <option value="galaxy-store">Galaxy Store</option>
            </select>
          </div>
        )}

        {/* Progress Indicator */}
        {el.type === 'ui-progress' && (
          <div className={`space-y-2 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div className="flex items-center justify-between">
              <span className={labelCls}>Progress</span>
              <span className="text-[10px] font-mono text-zinc-400">
                {Math.round(el.uiProgress ?? 65)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={el.uiProgress ?? 65}
              onChange={(e) => patch({ uiProgress: Number(e.target.value) }, false)}
              className="w-full accent-blue-500"
            />
            <label className="flex items-center justify-between text-xs cursor-pointer">
              <span className={isDark ? 'text-zinc-300' : 'text-zinc-700'}>Show % Label</span>
              <input
                type="checkbox"
                checked={el.text !== 'hide'}
                onChange={(e) => patch({ text: e.target.checked ? '' : 'hide' }, true)}
                className="accent-blue-500"
              />
            </label>
          </div>
        )}

        {/* Radio Options Editor */}
        {el.type === 'ui-radio' && (
          <div className={`space-y-2 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div className="flex items-center justify-between">
              <span className={labelCls}>Radio Options</span>
              <button
                type="button"
                onClick={() => {
                  const cur = el.uiOptions?.length
                    ? el.uiOptions
                    : [
                        { label: 'Basic plan', description: 'Up to 10 users and 20 GB data.' },
                        { label: 'Business plan', description: 'Up to 20 users and 40 GB data.' },
                        { label: 'Enterprise plan', description: 'Unlimited users and unlimited data.' },
                      ];
                  patch(
                    {
                      uiOptions: [
                        ...cur,
                        { label: `Option ${cur.length + 1}`, description: 'Description text.' },
                      ],
                    },
                    true
                  );
                }}
                className="flex items-center gap-0.5 text-[10px] font-semibold text-blue-400 hover:text-blue-300"
              >
                <Plus className="w-3 h-3" /> Add
              </button>
            </div>
            {(el.uiOptions?.length
              ? el.uiOptions
              : [
                  { label: 'Basic plan', description: 'Up to 10 users and 20 GB data.' },
                  { label: 'Business plan', description: 'Up to 20 users and 40 GB data.' },
                  { label: 'Enterprise plan', description: 'Unlimited users and unlimited data.' },
                ]
            ).map((opt, idx, arr) => (
              <div
                key={idx}
                className={`p-2 rounded-lg border space-y-1.5 ${
                  isDark ? 'border-zinc-800 bg-zinc-900/50' : 'border-zinc-200 bg-zinc-50'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <input
                    type="radio"
                    checked={(el.uiSelectedIndex ?? 0) === idx}
                    onChange={() => patch({ uiSelectedIndex: idx }, true)}
                    className="accent-blue-500"
                    title="Set selected option"
                  />
                  <input
                    type="text"
                    value={opt.label}
                    onChange={(e) => {
                      const next = arr.map((o, i) =>
                        i === idx ? { ...o, label: e.target.value } : o
                      );
                      patch({ uiOptions: next }, false);
                    }}
                    className={inputCls}
                  />
                  {arr.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = arr.filter((_, i) => i !== idx);
                        patch(
                          {
                            uiOptions: next,
                            uiSelectedIndex: Math.min(el.uiSelectedIndex ?? 0, next.length - 1),
                          },
                          true
                        );
                      }}
                      className="text-zinc-500 hover:text-red-400"
                      title="Remove option"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={opt.description}
                  onChange={(e) => {
                    const next = arr.map((o, i) =>
                      i === idx ? { ...o, description: e.target.value } : o
                    );
                    patch({ uiOptions: next }, false);
                  }}
                  placeholder="Description..."
                  className={inputCls}
                />
              </div>
            ))}
          </div>
        )}

        {/* Social Button Selector */}
        {el.type === 'ui-social' && (
          <div className={`space-y-1.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div className={labelCls}>Provider</div>
            <select
              value={el.uiSocial || 'google'}
              onChange={(e) =>
                patch({ uiSocial: e.target.value as 'google' | 'facebook' | 'apple' }, true)
              }
              className={inputCls}
            >
              <option value="google">Google</option>
              <option value="facebook">Facebook</option>
              <option value="apple">Apple</option>
            </select>
          </div>
        )}

        {/* Toggle Switch Customization */}
        {el.type === 'ui-toggle' && (
          <div className={`space-y-2 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <label className="flex items-center justify-between text-xs cursor-pointer">
              <span className={isDark ? 'text-zinc-300' : 'text-zinc-700'}>Checked (ON)</span>
              <input
                type="checkbox"
                checked={Boolean(el.uiChecked)}
                onChange={(e) => patch({ uiChecked: e.target.checked }, true)}
                className="accent-blue-500"
              />
            </label>
            <div className="space-y-1">
              <div className={labelCls}>Label (optional)</div>
              <input
                type="text"
                value={el.uiLabel || ''}
                onChange={(e) => patch({ uiLabel: e.target.value }, false)}
                placeholder="Remember me"
                className={inputCls}
              />
            </div>
            <div className="space-y-1">
              <div className={labelCls}>Description (optional)</div>
              <input
                type="text"
                value={el.uiHint || ''}
                onChange={(e) => patch({ uiHint: e.target.value }, false)}
                placeholder="Save my login details."
                className={inputCls}
              />
            </div>
          </div>
        )}

        {/* OTP / Verification Code Input */}
        {el.type === 'ui-otp' && (
          <div className={`space-y-2 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div className="space-y-1">
              <div className={labelCls}>Label</div>
              <input
                type="text"
                value={el.uiLabel || ''}
                onChange={(e) => patch({ uiLabel: e.target.value }, false)}
                placeholder="Secure code"
                className={inputCls}
              />
            </div>
            <div className="space-y-1">
              <div className={labelCls}>Digits</div>
              <select
                value={el.uiCodeDigits ?? 6}
                onChange={(e) => patch({ uiCodeDigits: Number(e.target.value) }, true)}
                className={inputCls}
              >
                <option value={4}>4 digits</option>
                <option value={6}>6 digits</option>
                <option value={8}>8 digits</option>
              </select>
            </div>
            <div className="space-y-1">
              <div className={labelCls}>Hint Text</div>
              <input
                type="text"
                value={el.uiHint || ''}
                onChange={(e) => patch({ uiHint: e.target.value }, false)}
                placeholder="Helper text..."
                className={inputCls}
              />
            </div>
          </div>
        )}

        {/* Video Player Cover Image */}
        {el.type === 'ui-video' && (
          <div className={`space-y-2 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div className="flex items-center justify-between">
              <span className={labelCls}>Thumbnail</span>
              {el.imageUrl && (
                <button
                  type="button"
                  onClick={() => patch({ imageUrl: '' }, true)}
                  className="text-[10px] text-zinc-500 hover:text-red-400"
                >
                  Remove
                </button>
              )}
            </div>
            <input
              type="text"
              value={el.imageUrl?.startsWith('data:') ? '' : el.imageUrl || ''}
              onChange={(e) => patch({ imageUrl: e.target.value }, true)}
              placeholder="Paste thumbnail URL..."
              className={inputCls}
            />
            <label
              className={`block w-full text-center py-1.5 rounded-md border border-dashed text-[11px] font-medium cursor-pointer transition-colors ${
                isDark
                  ? 'border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200'
                  : 'border-zinc-300 text-zinc-500 hover:border-zinc-400 hover:text-zinc-800'
              }`}
            >
              Upload Image
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === 'string') {
                      patch({ imageUrl: reader.result }, true);
                    }
                  };
                  reader.readAsDataURL(f);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        )}

        {/* Hero Section Customization */}
        {el.type === 'ui-hero' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            
            <div className="space-y-1">
              <div className={labelCls}>Brand / Top Label (optional)</div>
              <input
                type="text"
                value={el.uiLabel || ''}
                onChange={(e) => patch({ uiLabel: e.target.value }, false)}
                placeholder="e.g. Vidyst"
                className={inputCls}
              />
            </div>

            <div className="space-y-1">
              <div className={labelCls}>Subheading</div>
              <textarea
                rows={3}
                value={el.body || ''}
                onChange={(e) => patch({ body: e.target.value }, false)}
                placeholder="Short supporting paragraph..."
                className={`${inputCls} resize-y`}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <div className={labelCls}>Primary Btn</div>
                <input
                  type="text"
                  value={el.buttonText ?? ''}
                  onChange={(e) => patch({ buttonText: e.target.value }, false)}
                  placeholder="Get started"
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <div className={labelCls}>Secondary Btn</div>
                <input
                  type="text"
                  value={el.uiSecondaryAction ?? ''}
                  onChange={(e) => patch({ uiSecondaryAction: e.target.value }, false)}
                  placeholder="See pricing"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className={labelCls}>Caption / Note</div>
              <input
                type="text"
                value={el.uiHint || ''}
                onChange={(e) => patch({ uiHint: e.target.value }, false)}
                placeholder="e.g. macOS 14+ · Free trial"
                className={inputCls}
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className={labelCls}>Preview Image</span>
                {el.imageUrl && (
                  <button
                    type="button"
                    onClick={() => patch({ imageUrl: '' }, true)}
                    className="text-[10px] text-zinc-500 hover:text-red-400"
                  >
                    Remove
                  </button>
                )}
              </div>
              <input
                type="text"
                value={el.imageUrl?.startsWith('data:') ? '' : el.imageUrl || ''}
                onChange={(e) => patch({ imageUrl: e.target.value }, true)}
                placeholder="Paste image URL..."
                className={inputCls}
              />
              <label
                className={`block w-full text-center py-1.5 rounded-md border border-dashed text-[11px] font-medium cursor-pointer transition-colors ${
                  isDark
                    ? 'border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200'
                    : 'border-zinc-300 text-zinc-500 hover:border-zinc-400 hover:text-zinc-800'
                }`}
              >
                Upload Image
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === 'string') {
                        patch({ imageUrl: reader.result }, true);
                      }
                    };
                    reader.readAsDataURL(f);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </div>
        )}

        {/* Bento / Feature Section Customization */}
        {el.type === 'ui-bento' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            
            <div className="space-y-1">
              <div className={labelCls}>Subheading</div>
              <textarea
                rows={2}
                value={el.body || ''}
                onChange={(e) => patch({ body: e.target.value }, false)}
                placeholder="Optional subheading..."
                className={`${inputCls} resize-y`}
              />
            </div>

            <div className="space-y-1.5">
              <div className={labelCls}>Cards (optional text)</div>
              {Array.from({
                length:
                  (el.uiVariant || 'bento-2x2') === 'bento-2x2'
                    ? 4
                    : (el.uiVariant || 'bento-2x2') === 'showcase-3col'
                    ? 3
                    : 6,
              }).map((_, idx) => {
                const cur = el.uiOptions || [];
                const opt = cur[idx] || { label: '', description: '' };
                const updateCard = (next: { label: string; description: string }) => {
                  const total =
                    (el.uiVariant || 'bento-2x2') === 'bento-2x2'
                      ? 4
                      : (el.uiVariant || 'bento-2x2') === 'showcase-3col'
                      ? 3
                      : 6;
                  const arr = Array.from({ length: total }, (_, i) =>
                    cur[i] ? { ...cur[i] } : { label: '', description: '' }
                  );
                  arr[idx] = next;
                  patch({ uiOptions: arr }, false);
                };
                return (
                  <div
                    key={idx}
                    className={`p-2 rounded-lg border space-y-1 ${
                      isDark ? 'border-zinc-800 bg-zinc-900/50' : 'border-zinc-200 bg-zinc-50'
                    }`}
                  >
                    <input
                      type="text"
                      value={opt.label}
                      onChange={(e) => updateCard({ ...opt, label: e.target.value })}
                      placeholder={`Card ${idx + 1} title`}
                      className={inputCls}
                    />
                    <input
                      type="text"
                      value={opt.description}
                      onChange={(e) => updateCard({ ...opt, description: e.target.value })}
                      placeholder="Short description..."
                      className={inputCls}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Pricing Section Customization */}
        {el.type === 'ui-pricing' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            
            <div className="space-y-1">
              <div className={labelCls}>Subheading</div>
              <textarea
                rows={2}
                value={el.body || ''}
                onChange={(e) => patch({ body: e.target.value }, false)}
                placeholder="Optional subheading..."
                className={`${inputCls} resize-y`}
              />
            </div>

            <div className="space-y-1.5">
              <div className={labelCls}>Tiers (optional)</div>
              {[0, 1, 2].map((idx) => {
                const cur = el.uiOptions || [];
                const opt = cur[idx] || { label: '', description: '' };
                const updateTier = (next: { label: string; description: string }) => {
                  const arr = [0, 1, 2].map((i) =>
                    cur[i] ? { ...cur[i] } : { label: '', description: '' }
                  );
                  arr[idx] = next;
                  patch({ uiOptions: arr }, false);
                };
                return (
                  <div
                    key={idx}
                    className={`p-2 rounded-lg border space-y-1 ${
                      isDark ? 'border-zinc-800 bg-zinc-900/50' : 'border-zinc-200 bg-zinc-50'
                    }`}
                  >
                    <input
                      type="text"
                      value={opt.label}
                      onChange={(e) => updateTier({ ...opt, label: e.target.value })}
                      placeholder={`Tier ${idx + 1} name`}
                      className={inputCls}
                    />
                    <input
                      type="text"
                      value={opt.description}
                      onChange={(e) => updateTier({ ...opt, description: e.target.value })}
                      placeholder="Price (e.g. $19/mo)"
                      className={inputCls}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Navbar Customization */}
        {el.type === 'ui-navbar' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            
            <div className="space-y-1">
              <div className={labelCls}>Brand Name</div>
              <input
                type="text"
                value={el.uiLabel ?? 'Brand'}
                onChange={(e) => patch({ uiLabel: e.target.value }, false)}
                placeholder="e.g. Rubber"
                className={inputCls}
              />
            </div>

            {(el.uiVariant || 'classic') !== 'search-bar' ? (
              <>
                <div className="space-y-1">
                  <div className={labelCls}>Nav Links (comma separated)</div>
                  <input
                    type="text"
                    value={el.uiHint ?? 'Features, Pricing, Docs, About'}
                    onChange={(e) => patch({ uiHint: e.target.value }, false)}
                    placeholder="Features, Pricing, Docs, About"
                    className={inputCls}
                  />
                </div>
                {(el.uiVariant || 'classic') === 'theme-split' && (
                  <div className="space-y-1">
                    <div className={labelCls}>Secondary Link</div>
                    <input
                      type="text"
                      value={el.uiSecondaryAction ?? 'Log in'}
                      onChange={(e) => patch({ uiSecondaryAction: e.target.value }, false)}
                      placeholder="Log in"
                      className={inputCls}
                    />
                  </div>
                )}
                <div className="space-y-1">
                  <div className={labelCls}>CTA Button</div>
                  <input
                    type="text"
                    value={el.buttonText ?? 'Get started'}
                    onChange={(e) => patch({ buttonText: e.target.value }, false)}
                    placeholder="Get started"
                    className={inputCls}
                  />
                </div>
              </>
            ) : (
              <div className="space-y-1">
                <div className={labelCls}>Search Placeholder</div>
                <input
                  type="text"
                  value={el.text ?? 'Search...'}
                  onChange={(e) => patch({ text: e.target.value }, false)}
                  placeholder="Search..."
                  className={inputCls}
                />
              </div>
            )}

            <label className="flex items-center justify-between text-xs cursor-pointer">
              <span className={isDark ? 'text-zinc-300' : 'text-zinc-700'}>Theme Toggle</span>
              <input
                type="checkbox"
                checked={
                  el.uiChecked !== undefined
                    ? Boolean(el.uiChecked)
                    : (el.uiVariant || 'classic') !== 'classic'
                }
                onChange={(e) => patch({ uiChecked: e.target.checked }, true)}
                className="accent-blue-500"
              />
            </label>
          </div>
        )}

        {/* Auth Page (Signup / Login) Customization */}
        {el.type === 'ui-auth' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            
            <div className="space-y-1.5">
              <div className={labelCls}>Mode</div>
              <div className="grid grid-cols-2 gap-1">
                {(
                  [
                    [true, 'Sign up'],
                    [false, 'Sign in'],
                  ] as const
                ).map(([val, lbl]) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => patch({ uiChecked: val }, true)}
                    className={`py-1 rounded-md border text-[11px] font-medium transition-colors ${
                      (el.uiChecked !== false) === val
                        ? 'bg-blue-600/20 border-blue-500/40 text-blue-400'
                        : isDark
                        ? 'bg-zinc-900 border-zinc-800 text-zinc-400'
                        : 'bg-zinc-50 border-zinc-200 text-zinc-600'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className={labelCls}>Subheading</div>
              <input
                type="text"
                value={el.body || ''}
                onChange={(e) => patch({ body: e.target.value }, false)}
                placeholder="Optional subheading..."
                className={inputCls}
              />
            </div>

            <div className="space-y-1">
              <div className={labelCls}>Social Button</div>
              <input
                type="text"
                value={el.uiSecondaryAction || ''}
                onChange={(e) => patch({ uiSecondaryAction: e.target.value }, false)}
                placeholder="Continue with Google / GitHub"
                className={inputCls}
              />
            </div>

            <div className="space-y-1">
              <div className={labelCls}>Primary Button</div>
              <input
                type="text"
                value={el.buttonText || ''}
                onChange={(e) => patch({ buttonText: e.target.value }, false)}
                placeholder="Create account / Continue"
                className={inputCls}
              />
            </div>

            {(el.uiVariant || 'centered') !== 'centered' && (
              <>
                <div className="space-y-1.5">
                  <div className={labelCls}>Image Position</div>
                  <div className="grid grid-cols-2 gap-1">
                    {(
                      [
                        ['left', 'Left'],
                        ['right', 'Right'],
                      ] as const
                    ).map(([pos, lbl]) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => patch({ textAlign: pos }, true)}
                        className={`py-1 rounded-md border text-[11px] font-medium transition-colors ${
                          (el.textAlign || 'left') === pos
                            ? 'bg-blue-600/20 border-blue-500/40 text-blue-400'
                            : isDark
                            ? 'bg-zinc-900 border-zinc-800 text-zinc-400'
                            : 'bg-zinc-50 border-zinc-200 text-zinc-600'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1">
                  <div className={labelCls}>Brand Name</div>
                  <input
                    type="text"
                    value={el.uiLabel || ''}
                    onChange={(e) => patch({ uiLabel: e.target.value }, false)}
                    placeholder="e.g. Nexus"
                    className={inputCls}
                  />
                </div>
                {((el.uiVariant || 'centered') === 'split-card' ||
                  (el.uiVariant || 'centered') === 'split-social') && (
                  <div className="space-y-1">
                    <div className={labelCls}>Side Panel Tagline</div>
                    <textarea
                      rows={2}
                      value={el.uiHint || ''}
                      onChange={(e) => patch({ uiHint: e.target.value }, false)}
                      placeholder="Short panel headline..."
                      className={`${inputCls} resize-y`}
                    />
                  </div>
                )}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className={labelCls}>Side Image (optional)</span>
                    {el.imageUrl && (
                      <button
                        type="button"
                        onClick={() => patch({ imageUrl: '' }, true)}
                        className="text-[10px] text-zinc-500 hover:text-red-400"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={el.imageUrl?.startsWith('data:') ? '' : el.imageUrl || ''}
                    onChange={(e) => patch({ imageUrl: e.target.value }, true)}
                    placeholder="Paste image URL..."
                    className={inputCls}
                  />
                  <label
                    className={`block w-full text-center py-1.5 rounded-md border border-dashed text-[11px] font-medium cursor-pointer transition-colors ${
                      isDark
                        ? 'border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200'
                        : 'border-zinc-300 text-zinc-500 hover:border-zinc-400 hover:text-zinc-800'
                    }`}
                  >
                    Upload Image
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === 'string') {
                            patch({ imageUrl: reader.result }, true);
                          }
                        };
                        reader.readAsDataURL(f);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              </>
            )}
          </div>
        )}

        {/* Footer Section Customization */}
        {el.type === 'ui-footer' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            
            <div className="space-y-1">
              <div className={labelCls}>Brand Name (optional)</div>
              <input
                type="text"
                value={el.uiLabel || ''}
                onChange={(e) => patch({ uiLabel: e.target.value }, false)}
                placeholder="e.g. Brand"
                className={inputCls}
              />
            </div>

            <div className="space-y-1">
              <div className={labelCls}>Copyright / Note (optional)</div>
              <input
                type="text"
                value={el.uiHint || ''}
                onChange={(e) => patch({ uiHint: e.target.value }, false)}
                placeholder="© 2026 Company"
                className={inputCls}
              />
            </div>

            {(el.uiVariant || 'centered') === 'centered' ? (
              <div className="space-y-1">
                <div className={labelCls}>Links (comma separated)</div>
                <input
                  type="text"
                  value={el.body || ''}
                  onChange={(e) => patch({ body: e.target.value }, false)}
                  placeholder="Products, Pricing, Blog, Privacy"
                  className={inputCls}
                />
              </div>
            ) : (
              <>
                <div className="space-y-1">
                  <div className={labelCls}>Tagline (optional)</div>
                  <textarea
                    rows={2}
                    value={el.body || ''}
                    onChange={(e) => patch({ body: e.target.value }, false)}
                    placeholder="Short brand tagline..."
                    className={`${inputCls} resize-y`}
                  />
                </div>
                {(el.uiVariant || 'centered') === 'newsletter' && (
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <div className={labelCls}>Email Input</div>
                      <input
                        type="text"
                        value={el.text || ''}
                        onChange={(e) => patch({ text: e.target.value }, false)}
                        placeholder="you@email.com"
                        className={inputCls}
                      />
                    </div>
                    <div className="space-y-1">
                      <div className={labelCls}>Button</div>
                      <input
                        type="text"
                        value={el.buttonText || ''}
                        onChange={(e) => patch({ buttonText: e.target.value }, false)}
                        placeholder="Subscribe"
                        className={inputCls}
                      />
                    </div>
                  </div>
                )}
                <div className="space-y-1.5">
                  <div className={labelCls}>Link Columns (optional)</div>
                  {Array.from({
                    length: (el.uiVariant || 'centered') === 'wordmark' ? 4 : 3,
                  }).map((_, idx) => {
                    const cur = el.uiOptions || [];
                    const opt = cur[idx] || { label: '', description: '' };
                    const total = (el.uiVariant || 'centered') === 'wordmark' ? 4 : 3;
                    const updateCol = (next: { label: string; description: string }) => {
                      const arr = Array.from({ length: total }, (_, i) =>
                        cur[i] ? { ...cur[i] } : { label: '', description: '' }
                      );
                      arr[idx] = next;
                      patch({ uiOptions: arr }, false);
                    };
                    return (
                      <div
                        key={idx}
                        className={`p-2 rounded-lg border space-y-1 ${
                          isDark ? 'border-zinc-800 bg-zinc-900/50' : 'border-zinc-200 bg-zinc-50'
                        }`}
                      >
                        <input
                          type="text"
                          value={opt.label}
                          onChange={(e) => updateCol({ ...opt, label: e.target.value })}
                          placeholder={`Column ${idx + 1} heading`}
                          className={inputCls}
                        />
                        <input
                          type="text"
                          value={opt.description}
                          onChange={(e) => updateCol({ ...opt, description: e.target.value })}
                          placeholder="Link 1, Link 2, Link 3"
                          className={inputCls}
                        />
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {(el.uiVariant || 'centered') === 'wordmark' && (
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className={labelCls}>Backdrop Image (optional)</span>
                  {el.imageUrl && (
                    <button
                      type="button"
                      onClick={() => patch({ imageUrl: '' }, true)}
                      className="text-[10px] text-zinc-500 hover:text-red-400"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={el.imageUrl?.startsWith('data:') ? '' : el.imageUrl || ''}
                  onChange={(e) => patch({ imageUrl: e.target.value }, true)}
                  placeholder="Paste image URL..."
                  className={inputCls}
                />
                <label
                  className={`block w-full text-center py-1.5 rounded-md border border-dashed text-[11px] font-medium cursor-pointer transition-colors ${
                    isDark
                      ? 'border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200'
                      : 'border-zinc-300 text-zinc-500 hover:border-zinc-400 hover:text-zinc-800'
                  }`}
                >
                  Upload Image
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === 'string') {
                          patch({ imageUrl: reader.result }, true);
                        }
                      };
                      reader.readAsDataURL(f);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            )}
          </div>
        )}

        {/* Sidebar Section Customization */}
        {el.type === 'ui-sidebar' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            
            {(el.uiVariant || 'workspace') !== 'compact-rail' && (
              <div className="space-y-1">
                <div className={labelCls}>
                  {(el.uiVariant || 'workspace') === 'workspace' ? 'Active Branch' : 'Workspace Name'}
                </div>
                <input
                  type="text"
                  value={el.uiLabel || ''}
                  onChange={(e) => patch({ uiLabel: e.target.value }, false)}
                  placeholder="Optional label..."
                  className={inputCls}
                />
              </div>
            )}

            {(el.uiVariant || 'workspace') === 'workspace' && (
              <>
                <div className="space-y-1">
                  <div className={labelCls}>Search Placeholder</div>
                  <input
                    type="text"
                    value={el.text || ''}
                    onChange={(e) => patch({ text: e.target.value }, false)}
                    placeholder="Search..."
                    className={inputCls}
                  />
                </div>
                <label className="flex items-center justify-between text-xs cursor-pointer">
                  <span className={isDark ? 'text-zinc-300' : 'text-zinc-700'}>Bottom Promo Card</span>
                  <input
                    type="checkbox"
                    checked={el.uiChecked !== false}
                    onChange={(e) => patch({ uiChecked: e.target.checked }, true)}
                    className="accent-blue-500"
                  />
                </label>
                {el.uiChecked !== false && (
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <div className={labelCls}>Promo Title</div>
                      <input
                        type="text"
                        value={el.buttonText || ''}
                        onChange={(e) => patch({ buttonText: e.target.value }, false)}
                        placeholder="Scale plan"
                        className={inputCls}
                      />
                    </div>
                    <div className="space-y-1">
                      <div className={labelCls}>Promo Note</div>
                      <input
                        type="text"
                        value={el.body || ''}
                        onChange={(e) => patch({ body: e.target.value }, false)}
                        placeholder="Upgrade..."
                        className={inputCls}
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            {(el.uiVariant || 'workspace') !== 'compact-rail' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className={labelCls}>Nav Items (select active)</span>
                  <button
                    type="button"
                    onClick={() => {
                      const cur = el.uiOptions || [];
                      patch(
                        {
                          uiOptions: [...cur, { label: `Item ${cur.length + 1}`, description: '' }],
                        },
                        true
                      );
                    }}
                    className="flex items-center gap-0.5 text-[10px] font-semibold text-blue-400 hover:text-blue-300"
                  >
                    <Plus className="w-3 h-3" /> Add
                  </button>
                </div>
                {(el.uiOptions || []).map((opt, idx, arr) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <input
                      type="radio"
                      checked={(el.uiSelectedIndex ?? 1) === idx}
                      onChange={() => patch({ uiSelectedIndex: idx }, true)}
                      className="accent-blue-500"
                      title="Highlight as active"
                    />
                    <input
                      type="text"
                      value={opt.label}
                      onChange={(e) => {
                        const next = arr.map((o, i) =>
                          i === idx ? { ...o, label: e.target.value } : o
                        );
                        patch({ uiOptions: next }, false);
                      }}
                      placeholder={`Item ${idx + 1}`}
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = arr.filter((_, i) => i !== idx);
                        patch({ uiOptions: next }, true);
                      }}
                      className="text-zinc-500 hover:text-red-400"
                      title="Remove"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* FAQ Section Customization */}
        {el.type === 'ui-faq' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            
            <div className="space-y-1">
              <div className={labelCls}>Subheading</div>
              <input
                type="text"
                value={el.body || ''}
                onChange={(e) => patch({ body: e.target.value }, false)}
                placeholder="Optional subheading..."
                className={inputCls}
              />
            </div>

            {(el.uiVariant || 'accordion') === 'accordion' && (
              <div className="space-y-1">
                <div className={labelCls}>Group Label (optional)</div>
                <input
                  type="text"
                  value={el.uiLabel || ''}
                  onChange={(e) => patch({ uiLabel: e.target.value }, false)}
                  placeholder="e.g. Pricing"
                  className={inputCls}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className={labelCls}>Questions</span>
                <button
                  type="button"
                  onClick={() => {
                    const cur = el.uiOptions?.length
                      ? el.uiOptions
                      : [
                          { label: '', description: '' },
                          { label: '', description: '' },
                          { label: '', description: '' },
                          { label: '', description: '' },
                          { label: '', description: '' },
                        ];
                    patch({ uiOptions: [...cur, { label: '', description: '' }] }, true);
                  }}
                  className="flex items-center gap-0.5 text-[10px] font-semibold text-blue-400 hover:text-blue-300"
                >
                  <Plus className="w-3 h-3" /> Add
                </button>
              </div>
              {(el.uiOptions?.length
                ? el.uiOptions
                : [
                    { label: '', description: '' },
                    { label: '', description: '' },
                    { label: '', description: '' },
                    { label: '', description: '' },
                    { label: '', description: '' },
                  ]
              ).map((opt, idx, arr) => (
                <div
                  key={idx}
                  className={`p-2 rounded-lg border space-y-1 ${
                    isDark ? 'border-zinc-800 bg-zinc-900/50' : 'border-zinc-200 bg-zinc-50'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    {(el.uiVariant || 'accordion') !== 'grid-2col' && (
                      <input
                        type="radio"
                        checked={(el.uiSelectedIndex ?? 0) === idx}
                        onChange={() => patch({ uiSelectedIndex: idx }, true)}
                        className="accent-blue-500"
                        title="Expand this question"
                      />
                    )}
                    <input
                      type="text"
                      value={opt.label}
                      onChange={(e) => {
                        const next = arr.map((o, i) =>
                          i === idx ? { ...o, label: e.target.value } : o
                        );
                        patch({ uiOptions: next }, false);
                      }}
                      placeholder={`Question ${idx + 1}`}
                      className={inputCls}
                    />
                    {arr.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = arr.filter((_, i) => i !== idx);
                          patch(
                            {
                              uiOptions: next,
                              uiSelectedIndex: Math.min(el.uiSelectedIndex ?? 0, next.length - 1),
                            },
                            true
                          );
                        }}
                        className="text-zinc-500 hover:text-red-400"
                        title="Remove"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={opt.description}
                    onChange={(e) => {
                      const next = arr.map((o, i) =>
                        i === idx ? { ...o, description: e.target.value } : o
                      );
                      patch({ uiOptions: next }, false);
                    }}
                    placeholder="Answer..."
                    className={inputCls}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Logo Cloud Customization */}
        {el.type === 'ui-logos' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            
            {(el.uiVariant || 'grid') === 'split' && (
              <div className="space-y-1">
                <div className={labelCls}>Subheading</div>
                <input
                  type="text"
                  value={el.body || ''}
                  onChange={(e) => patch({ body: e.target.value }, false)}
                  placeholder="Optional description..."
                  className={inputCls}
                />
              </div>
            )}

            <div className="space-y-1">
              <div className={labelCls}>Brand Names (optional, comma separated)</div>
              <textarea
                rows={2}
                value={el.uiHint || ''}
                onChange={(e) => patch({ uiHint: e.target.value }, false)}
                placeholder="Acme, Linear, Vercel, Stripe..."
                className={`${inputCls} resize-y`}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className={labelCls}>Logos from Shelf</span>
                {el.uiSecondaryAction && (
                  <button
                    type="button"
                    onClick={() => patch({ uiSecondaryAction: '' }, true)}
                    className="text-[10px] text-zinc-500 hover:text-red-400"
                  >
                    Clear all
                  </button>
                )}
              </div>
              {el.uiSecondaryAction && (
                <div className="flex flex-wrap gap-1">
                  {el.uiSecondaryAction
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean)
                    .map((slug, idx, arr) => (
                      <button
                        key={`${slug}-${idx}`}
                        type="button"
                        onClick={() => {
                          const next = arr.filter((_, i) => i !== idx).join(',');
                          patch({ uiSecondaryAction: next }, true);
                        }}
                        title="Click to remove"
                        className={`px-1.5 py-0.5 rounded text-[10px] border flex items-center gap-1 ${
                          isDark
                            ? 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:border-red-500/50'
                            : 'bg-zinc-100 border-zinc-300 text-zinc-700 hover:border-red-400'
                        }`}
                      >
                        <span>{slug}</span>
                        <span className="text-zinc-500">×</span>
                      </button>
                    ))}
                </div>
              )}
              <InlineIconPicker
                value={undefined}
                onChange={(iconName) => {
                  if (!iconName) return;
                  const cur = (el.uiSecondaryAction || '')
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean);
                  patch({ uiSecondaryAction: [...cur, iconName].join(',') }, true);
                }}
                isDark={isDark}
                label="Add Logo Icon"
              />
            </div>
          </div>
        )}

        {/* CTA Section Customization */}
        {el.type === 'ui-cta' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            
            {((el.uiVariant || 'split-media') === 'split-media' ||
              (el.uiVariant || 'split-media') === 'device') && (
              <div className="space-y-1.5">
                <div className={labelCls}>Media Position</div>
                <div className="grid grid-cols-2 gap-1">
                  {(
                    [
                      ['left', 'Left'],
                      ['right', 'Right'],
                    ] as const
                  ).map(([pos, lbl]) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => patch({ textAlign: pos }, true)}
                      className={`py-1 rounded-md border text-[11px] font-medium transition-colors ${
                        (el.textAlign || 'right') === pos
                          ? 'bg-blue-600/20 border-blue-500/40 text-blue-400'
                          : isDark
                          ? 'bg-zinc-900 border-zinc-800 text-zinc-400'
                          : 'bg-zinc-50 border-zinc-200 text-zinc-600'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1">
              <div className={labelCls}>Eyebrow (optional)</div>
              <input
                type="text"
                value={el.uiLabel || ''}
                onChange={(e) => patch({ uiLabel: e.target.value }, false)}
                placeholder="e.g. RECRUITING"
                className={inputCls}
              />
            </div>

            <div className="space-y-1">
              <div className={labelCls}>Description</div>
              <textarea
                rows={2}
                value={el.body || ''}
                onChange={(e) => patch({ body: e.target.value }, false)}
                placeholder="Supporting copy..."
                className={`${inputCls} resize-y`}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <div className={labelCls}>Primary Btn</div>
                <input
                  type="text"
                  value={el.buttonText || ''}
                  onChange={(e) => patch({ buttonText: e.target.value }, false)}
                  placeholder="Start free"
                  className={inputCls}
                />
              </div>
              {(el.uiVariant || 'split-media') !== 'banner' && (
                <div className="space-y-1">
                  <div className={labelCls}>Secondary Btn</div>
                  <input
                    type="text"
                    value={el.uiSecondaryAction || ''}
                    onChange={(e) => patch({ uiSecondaryAction: e.target.value }, false)}
                    placeholder="Contact sales"
                    className={inputCls}
                  />
                </div>
              )}
            </div>

            {(el.uiVariant || 'split-media') !== 'centered' && (
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className={labelCls}>Media / Backdrop Image</span>
                  {el.imageUrl && (
                    <button
                      type="button"
                      onClick={() => patch({ imageUrl: '' }, true)}
                      className="text-[10px] text-zinc-500 hover:text-red-400"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={el.imageUrl?.startsWith('data:') ? '' : el.imageUrl || ''}
                  onChange={(e) => patch({ imageUrl: e.target.value }, true)}
                  placeholder="Paste image URL..."
                  className={inputCls}
                />
                <label
                  className={`block w-full text-center py-1.5 rounded-md border border-dashed text-[11px] font-medium cursor-pointer transition-colors ${
                    isDark
                      ? 'border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200'
                      : 'border-zinc-300 text-zinc-500 hover:border-zinc-400 hover:text-zinc-800'
                  }`}
                >
                  Upload Image
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === 'string') {
                          patch({ imageUrl: reader.result }, true);
                        }
                      };
                      reader.readAsDataURL(f);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            )}
          </div>
        )}

        {/* Testimonials Section Customization */}
        {el.type === 'ui-testimonials' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            
            {(el.uiVariant || 'cards') !== 'single' && (
              <div className="space-y-1">
                <div className={labelCls}>Eyebrow (optional)</div>
                <input
                  type="text"
                  value={el.uiLabel || ''}
                  onChange={(e) => patch({ uiLabel: e.target.value }, false)}
                  placeholder="e.g. TESTIMONIALS"
                  className={inputCls}
                />
              </div>
            )}

            <div className="space-y-1">
              <div className={labelCls}>
                {(el.uiVariant || 'cards') === 'single' ? 'Quote' : 'Subheading (optional)'}
              </div>
              <textarea
                rows={2}
                value={el.body || ''}
                onChange={(e) => patch({ body: e.target.value }, false)}
                placeholder={(el.uiVariant || 'cards') === 'single' ? 'Write pull quote...' : 'Short subtitle...'}
                className={`${inputCls} resize-y`}
              />
            </div>

            {(el.uiVariant || 'cards') !== 'single' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className={labelCls}>Reviews (optional)</span>
                  <button
                    type="button"
                    onClick={() => {
                      const cur = el.uiOptions?.length
                        ? el.uiOptions
                        : [
                            { label: '', description: '' },
                            { label: '', description: '' },
                            { label: '', description: '' },
                          ];
                      patch({ uiOptions: [...cur, { label: '', description: '' }] }, true);
                    }}
                    className="flex items-center gap-0.5 text-[10px] font-semibold text-blue-400 hover:text-blue-300"
                  >
                    <Plus className="w-3 h-3" /> Add
                  </button>
                </div>
                {(el.uiOptions?.length
                  ? el.uiOptions
                  : [
                      { label: '', description: '' },
                      { label: '', description: '' },
                      { label: '', description: '' },
                    ]
                ).map((opt, idx, arr) => (
                  <div
                    key={idx}
                    className={`p-2 rounded-lg border space-y-1 ${
                      isDark ? 'border-zinc-800 bg-zinc-900/50' : 'border-zinc-200 bg-zinc-50'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={opt.label}
                        onChange={(e) => {
                          const next = arr.map((o, i) =>
                            i === idx ? { ...o, label: e.target.value } : o
                          );
                          patch({ uiOptions: next }, false);
                        }}
                        placeholder={`Author ${idx + 1}`}
                        className={inputCls}
                      />
                      {arr.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const next = arr.filter((_, i) => i !== idx);
                            patch({ uiOptions: next }, true);
                          }}
                          className="text-zinc-500 hover:text-red-400"
                          title="Remove"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={opt.description}
                      onChange={(e) => {
                        const next = arr.map((o, i) =>
                          i === idx ? { ...o, description: e.target.value } : o
                        );
                        patch({ uiOptions: next }, false);
                      }}
                      placeholder="Quote text..."
                      className={inputCls}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Contact Section Customization */}
        {el.type === 'ui-contact' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            
            <div className="space-y-1">
              <div className={labelCls}>Subheading</div>
              <input
                type="text"
                value={el.body || ''}
                onChange={(e) => patch({ body: e.target.value }, false)}
                placeholder="Optional description..."
                className={inputCls}
              />
            </div>

            <div className="space-y-1">
              <div className={labelCls}>Submit Button</div>
              <input
                type="text"
                value={el.buttonText || ''}
                onChange={(e) => patch({ buttonText: e.target.value }, false)}
                placeholder="Send message"
                className={inputCls}
              />
            </div>

            {((el.uiVariant || 'split') === 'split' || (el.uiVariant || 'split') === 'cards') && (
              <>
                <div className="space-y-1">
                  <div className={labelCls}>Email</div>
                  <input
                    type="text"
                    value={el.uiLabel || ''}
                    onChange={(e) => patch({ uiLabel: e.target.value }, false)}
                    placeholder="hello@company.com"
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1">
                  <div className={labelCls}>Phone</div>
                  <input
                    type="text"
                    value={el.uiHint || ''}
                    onChange={(e) => patch({ uiHint: e.target.value }, false)}
                    placeholder="+1 (555) 000-0000"
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1">
                  <div className={labelCls}>Location</div>
                  <input
                    type="text"
                    value={el.uiSecondaryAction || ''}
                    onChange={(e) => patch({ uiSecondaryAction: e.target.value }, false)}
                    placeholder="San Francisco, CA"
                    className={inputCls}
                  />
                </div>
              </>
            )}

            {(el.uiVariant || 'split') === 'split-map' && (
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className={labelCls}>Map Image (optional)</span>
                  {el.imageUrl && (
                    <button
                      type="button"
                      onClick={() => patch({ imageUrl: '' }, true)}
                      className="text-[10px] text-zinc-500 hover:text-red-400"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={el.imageUrl?.startsWith('data:') ? '' : el.imageUrl || ''}
                  onChange={(e) => patch({ imageUrl: e.target.value }, true)}
                  placeholder="Paste map image URL..."
                  className={inputCls}
                />
                <label
                  className={`block w-full text-center py-1.5 rounded-md border border-dashed text-[11px] font-medium cursor-pointer transition-colors ${
                    isDark
                      ? 'border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200'
                      : 'border-zinc-300 text-zinc-500 hover:border-zinc-400 hover:text-zinc-800'
                  }`}
                >
                  Upload Image
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === 'string') {
                          patch({ imageUrl: reader.result }, true);
                        }
                      };
                      reader.readAsDataURL(f);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            )}
          </div>
        )}

        {/* Newsletter / Waitlist Section Customization */}
        {el.type === 'ui-waitlist' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            
            {(el.uiVariant || 'centered') === 'centered' && (
              <div className="space-y-1">
                <div className={labelCls}>Eyebrow Pill (optional)</div>
                <input
                  type="text"
                  value={el.uiLabel || ''}
                  onChange={(e) => patch({ uiLabel: e.target.value }, false)}
                  placeholder="e.g. Early access"
                  className={inputCls}
                />
              </div>
            )}

            {(el.uiVariant || 'centered') !== 'minimal' && (
              <div className="space-y-1">
                <div className={labelCls}>Subheading</div>
                <input
                  type="text"
                  value={el.body || ''}
                  onChange={(e) => patch({ body: e.target.value }, false)}
                  placeholder="Optional description..."
                  className={inputCls}
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <div className={labelCls}>Email Hint</div>
                <input
                  type="text"
                  value={el.uiHint || ''}
                  onChange={(e) => patch({ uiHint: e.target.value }, false)}
                  placeholder="you@email.com"
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <div className={labelCls}>Button</div>
                <input
                  type="text"
                  value={el.buttonText || ''}
                  onChange={(e) => patch({ buttonText: e.target.value }, false)}
                  placeholder="Join waitlist"
                  className={inputCls}
                />
              </div>
            </div>
          </div>
        )}

        {/* Stats Section Customization */}
        {el.type === 'ui-stats' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            
            {(el.uiVariant || 'bento') === 'bento' && (
              <>
                <div className="space-y-1">
                  <div className={labelCls}>Eyebrow Pill (optional)</div>
                  <input
                    type="text"
                    value={el.uiLabel || ''}
                    onChange={(e) => patch({ uiLabel: e.target.value }, false)}
                    placeholder="Performance stats"
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1">
                  <div className={labelCls}>Subheading</div>
                  <input
                    type="text"
                    value={el.body || ''}
                    onChange={(e) => patch({ body: e.target.value }, false)}
                    placeholder="Optional description..."
                    className={inputCls}
                  />
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <div className={labelCls}>Metrics (optional)</div>
              {Array.from({
                length:
                  (el.uiVariant || 'bento') === 'bento' || (el.uiVariant || 'bento') === 'sparklines'
                    ? 3
                    : 4,
              }).map((_, idx) => {
                const cur = el.uiOptions || [];
                const opt = cur[idx] || { label: '', description: '' };
                const total =
                  (el.uiVariant || 'bento') === 'bento' || (el.uiVariant || 'bento') === 'sparklines'
                    ? 3
                    : 4;
                const updateStat = (next: { label: string; description: string }) => {
                  const arr = Array.from({ length: total }, (_, i) =>
                    cur[i] ? { ...cur[i] } : { label: '', description: '' }
                  );
                  arr[idx] = next;
                  patch({ uiOptions: arr }, false);
                };
                return (
                  <div
                    key={idx}
                    className={`p-2 rounded-lg border grid grid-cols-2 gap-1.5 ${
                      isDark ? 'border-zinc-800 bg-zinc-900/50' : 'border-zinc-200 bg-zinc-50'
                    }`}
                  >
                    <input
                      type="text"
                      value={opt.label}
                      onChange={(e) => updateStat({ ...opt, label: e.target.value })}
                      placeholder={`Value ${idx + 1}`}
                      className={inputCls}
                    />
                    <input
                      type="text"
                      value={opt.description}
                      onChange={(e) => updateStat({ ...opt, description: e.target.value })}
                      placeholder="Label"
                      className={inputCls}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Team Section Customization */}
        {el.type === 'ui-team' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            
            <div className="space-y-1">
              <div className={labelCls}>Subheading</div>
              <input
                type="text"
                value={el.body || ''}
                onChange={(e) => patch({ body: e.target.value }, false)}
                placeholder="Optional description..."
                className={inputCls}
              />
            </div>

            <div className="space-y-1.5">
              <div className={labelCls}>Members (optional)</div>
              {[0, 1, 2, 3].map((idx) => {
                const cur = el.uiOptions || [];
                const opt = cur[idx] || { label: '', description: '' };
                const updateMember = (next: { label: string; description: string }) => {
                  const arr = [0, 1, 2, 3].map((i) =>
                    cur[i] ? { ...cur[i] } : { label: '', description: '' }
                  );
                  arr[idx] = next;
                  patch({ uiOptions: arr }, false);
                };
                return (
                  <div
                    key={idx}
                    className={`p-2 rounded-lg border grid grid-cols-2 gap-1.5 ${
                      isDark ? 'border-zinc-800 bg-zinc-900/50' : 'border-zinc-200 bg-zinc-50'
                    }`}
                  >
                    <input
                      type="text"
                      value={opt.label}
                      onChange={(e) => updateMember({ ...opt, label: e.target.value })}
                      placeholder={`Name ${idx + 1}`}
                      className={inputCls}
                    />
                    <input
                      type="text"
                      value={opt.description}
                      onChange={(e) => updateMember({ ...opt, description: e.target.value })}
                      placeholder="Role"
                      className={inputCls}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Blog / Articles Section Customization */}
        {el.type === 'ui-blog' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            
            <div className="space-y-1.5">
              <div className={labelCls}>Posts (optional)</div>
              {[0, 1, 2, 3].map((idx) => {
                const cur = el.uiOptions || [];
                const opt = cur[idx] || { label: '', description: '' };
                const updatePost = (next: { label: string; description: string }) => {
                  const arr = [0, 1, 2, 3].map((i) =>
                    cur[i] ? { ...cur[i] } : { label: '', description: '' }
                  );
                  arr[idx] = next;
                  patch({ uiOptions: arr }, false);
                };
                return (
                  <div
                    key={idx}
                    className={`p-2 rounded-lg border space-y-1 ${
                      isDark ? 'border-zinc-800 bg-zinc-900/50' : 'border-zinc-200 bg-zinc-50'
                    }`}
                  >
                    <input
                      type="text"
                      value={opt.label}
                      onChange={(e) => updatePost({ ...opt, label: e.target.value })}
                      placeholder={idx === 0 ? 'Featured / Post 1 title' : `Post ${idx + 1} title`}
                      className={inputCls}
                    />
                    <input
                      type="text"
                      value={opt.description}
                      onChange={(e) => updatePost({ ...opt, description: e.target.value })}
                      placeholder="Short excerpt..."
                      className={inputCls}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Integrations Section Customization (powered by Icon Shelf) */}
        {el.type === 'ui-integrations' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className={labelCls}>Apps from Icon Shelf</span>
                {el.uiSecondaryAction && (
                  <button
                    type="button"
                    onClick={() => patch({ uiSecondaryAction: '' }, true)}
                    className="text-[10px] text-zinc-500 hover:text-red-400"
                  >
                    Clear all
                  </button>
                )}
              </div>
              {el.uiSecondaryAction && (
                <div className="flex flex-wrap gap-1">
                  {el.uiSecondaryAction
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean)
                    .map((slug, idx, arr) => (
                      <button
                        key={`${slug}-${idx}`}
                        type="button"
                        onClick={() => {
                          patch(
                            { uiSecondaryAction: arr.filter((_, i) => i !== idx).join(',') },
                            true
                          );
                        }}
                        title="Click to remove"
                        className={`px-1.5 py-0.5 rounded text-[10px] border flex items-center gap-1 ${
                          isDark
                            ? 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:border-red-500/50'
                            : 'bg-zinc-100 border-zinc-300 text-zinc-700 hover:border-red-400'
                        }`}
                      >
                        <span>{slug}</span>
                        <span className="text-zinc-500">×</span>
                      </button>
                    ))}
                </div>
              )}
              <InlineIconPicker
                value={undefined}
                onChange={(iconName) => {
                  if (!iconName) return;
                  const cur = (el.uiSecondaryAction || '')
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean);
                  patch({ uiSecondaryAction: [...cur, iconName].join(',') }, true);
                }}
                isDark={isDark}
                label="Add App Icon"
              />
            </div>
          </div>
        )}

        {/* Comparison Table Customization */}
        {el.type === 'ui-compare' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            
            {(el.uiVariant || 'pricing') !== 'spec' && (
              <div className="space-y-1">
                <div className={labelCls}>Columns (comma separated)</div>
                <input
                  type="text"
                  value={el.uiHint || ''}
                  onChange={(e) => patch({ uiHint: e.target.value }, false)}
                  placeholder={(el.uiVariant || 'pricing') === 'versus' ? 'Others, Our App' : 'Free, Pro, Enterprise'}
                  className={inputCls}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className={labelCls}>Rows (optional)</span>
                <button
                  type="button"
                  onClick={() => {
                    const cur = el.uiOptions?.length
                      ? el.uiOptions
                      : [
                          { label: '', description: '' },
                          { label: '', description: '' },
                          { label: '', description: '' },
                        ];
                    patch({ uiOptions: [...cur, { label: '', description: '' }] }, true);
                  }}
                  className="flex items-center gap-0.5 text-[10px] font-semibold text-blue-400 hover:text-blue-300"
                >
                  <Plus className="w-3 h-3" /> Add
                </button>
              </div>
              {(el.uiOptions?.length
                ? el.uiOptions
                : [
                    { label: '', description: '' },
                    { label: '', description: '' },
                    { label: '', description: '' },
                  ]
              ).map((opt, idx, arr) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={opt.label}
                    onChange={(e) => {
                      const next = arr.map((o, i) =>
                        i === idx ? { ...o, label: e.target.value } : o
                      );
                      patch({ uiOptions: next }, false);
                    }}
                    placeholder={`Feature ${idx + 1}`}
                    className={inputCls}
                  />
                  {(el.uiVariant || 'pricing') === 'spec' && (
                    <input
                      type="text"
                      value={opt.description}
                      onChange={(e) => {
                        const next = arr.map((o, i) =>
                          i === idx ? { ...o, description: e.target.value } : o
                        );
                        patch({ uiOptions: next }, false);
                      }}
                      placeholder="Value"
                      className={inputCls}
                    />
                  )}
                  {arr.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        patch({ uiOptions: arr.filter((_, i) => i !== idx) }, true);
                      }}
                      className="text-zinc-500 hover:text-red-400"
                      title="Remove"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Announcement Bar Customization */}
        {el.type === 'ui-announcement' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            
            {(el.uiVariant || 'banner') === 'pill' && (
              <div className="space-y-1">
                <div className={labelCls}>Badge Label</div>
                <input
                  type="text"
                  value={el.uiBadgeText || ''}
                  onChange={(e) => patch({ uiBadgeText: e.target.value }, false)}
                  placeholder="NEW"
                  className={inputCls}
                />
              </div>
            )}

            <div className="space-y-1">
              <div className={labelCls}>CTA Label (optional)</div>
              <input
                type="text"
                value={el.buttonText || ''}
                onChange={(e) => patch({ buttonText: e.target.value }, false)}
                placeholder="Learn more"
                className={inputCls}
              />
            </div>
          </div>
        )}

        {/* Settings Page Customization */}
        {el.type === 'ui-settings' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            
            {((el.uiVariant || 'sidebar') === 'sidebar' || (el.uiVariant || 'sidebar') === 'tabs') && (
              <div className="space-y-1">
                <div className={labelCls}>Tabs / Sections (comma separated)</div>
                <input
                  type="text"
                  value={el.uiHint ?? 'Profile, Account, Billing, Notifications, Security'}
                  onChange={(e) => patch({ uiHint: e.target.value }, false)}
                  className={inputCls}
                />
              </div>
            )}

            <div className="space-y-1">
              <div className={labelCls}>Save Button</div>
              <input
                type="text"
                value={el.buttonText || ''}
                onChange={(e) => patch({ buttonText: e.target.value }, false)}
                placeholder="Save changes"
                className={inputCls}
              />
            </div>
          </div>
        )}

        {/* AI Chatbot Section Customization */}
        {el.type === 'ui-chatbot' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            
            <div className="space-y-1">
              <div className={labelCls}>Assistant / Brand Name</div>
              <input
                type="text"
                value={el.uiLabel || ''}
                onChange={(e) => patch({ uiLabel: e.target.value }, false)}
                placeholder="e.g. Cortex"
                className={inputCls}
              />
            </div>

            <div className="space-y-1">
              <div className={labelCls}>Composer Placeholder</div>
              <input
                type="text"
                value={el.uiHint || ''}
                onChange={(e) => patch({ uiHint: e.target.value }, false)}
                placeholder="Ask me anything..."
                className={inputCls}
              />
            </div>
          </div>
        )}

        {/* Steps / How It Works Customization */}
        {el.type === 'ui-steps' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            
            <div className="space-y-1.5">
              <div className={labelCls}>Steps (optional)</div>
              {[0, 1, 2].map((idx) => {
                const cur = el.uiOptions || [];
                const opt = cur[idx] || { label: '', description: '' };
                const updateStep = (next: { label: string; description: string }) => {
                  const arr = [0, 1, 2].map((i) =>
                    cur[i] ? { ...cur[i] } : { label: '', description: '' }
                  );
                  arr[idx] = next;
                  patch({ uiOptions: arr }, false);
                };
                return (
                  <div
                    key={idx}
                    className={`p-2 rounded-lg border space-y-1 ${
                      isDark ? 'border-zinc-800 bg-zinc-900/50' : 'border-zinc-200 bg-zinc-50'
                    }`}
                  >
                    <input
                      type="text"
                      value={opt.label}
                      onChange={(e) => updateStep({ ...opt, label: e.target.value })}
                      placeholder={`Step ${idx + 1} title`}
                      className={inputCls}
                    />
                    <input
                      type="text"
                      value={opt.description}
                      onChange={(e) => updateStep({ ...opt, description: e.target.value })}
                      placeholder="Short description..."
                      className={inputCls}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Dashboard Shell Customization */}
        {el.type === 'ui-dashboard' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
                      </div>
        )}

        {/* Empty State / 404 Customization */}
        {el.type === 'ui-empty' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            
            {(el.uiVariant || '404') === '404' && (
              <div className="space-y-1">
                <div className={labelCls}>Error Code</div>
                <input
                  type="text"
                  value={el.uiLabel || ''}
                  onChange={(e) => patch({ uiLabel: e.target.value }, false)}
                  placeholder="404"
                  className={inputCls}
                />
              </div>
            )}

            <div className="space-y-1">
              <div className={labelCls}>Description</div>
              <input
                type="text"
                value={el.body || ''}
                onChange={(e) => patch({ body: e.target.value }, false)}
                placeholder="Optional note..."
                className={inputCls}
              />
            </div>

            {((el.uiVariant || '404') === '404' || (el.uiVariant || '404') === 'empty') && (
              <div className="space-y-1">
                <div className={labelCls}>Button Label</div>
                <input
                  type="text"
                  value={el.buttonText || ''}
                  onChange={(e) => patch({ buttonText: e.target.value }, false)}
                  placeholder="Go home"
                  className={inputCls}
                />
              </div>
            )}
          </div>
        )}

        {/* Data Table Customization */}
        {el.type === 'ui-table' && (
          <div className={`space-y-2 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div className={labelCls}>Columns (comma-separated)</div>
            <input
              type="text"
              value={el.uiLabel || ''}
              onChange={(e) => patch({ uiLabel: e.target.value }, false)}
              placeholder="Name,Role,Status,Updated"
              className={inputCls}
            />
            <div className={labelCls}>Rows (one per line, CSV)</div>
            <textarea
              rows={4}
              value={el.body || ''}
              onChange={(e) => patch({ body: e.target.value }, false)}
              placeholder="Alex Rivera,Designer,Active,2m ago"
              className={`${inputCls} resize-y font-mono text-[10px]`}
            />
            <div className={labelCls}>Row Style</div>
            <div className="grid grid-cols-2 gap-1">
              {(['zebra', 'clean'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => patch({ uiVariant: v }, true)}
                  className={`py-1 rounded-md border text-[11px] font-medium capitalize transition-colors ${
                    (el.uiVariant || 'zebra') === v
                      ? 'bg-blue-600/20 border-blue-500/40 text-blue-400'
                      : isDark
                      ? 'bg-zinc-900 border-zinc-800 text-zinc-400'
                      : 'bg-zinc-50 border-zinc-200 text-zinc-600'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Breadcrumbs Customization */}
        {el.type === 'ui-breadcrumbs' && (
          <div className={`space-y-2 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div className={labelCls}>Path Items (comma-separated)</div>
            <input
              type="text"
              value={el.text || ''}
              onChange={(e) => patch({ text: e.target.value }, false)}
              placeholder="Home,Projects,Rubber,Settings"
              className={inputCls}
            />
            <div className={labelCls}>Separator</div>
            <div className="grid grid-cols-2 gap-1">
              {(['chevron', 'slash'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => patch({ uiVariant: v }, true)}
                  className={`py-1 rounded-md border text-[11px] font-medium capitalize transition-colors ${
                    (el.uiVariant || 'chevron') === v
                      ? 'bg-blue-600/20 border-blue-500/40 text-blue-400'
                      : isDark
                      ? 'bg-zinc-900 border-zinc-800 text-zinc-400'
                      : 'bg-zinc-50 border-zinc-200 text-zinc-600'
                  }`}
                >
                  {v === 'chevron' ? 'Chevron (›)' : 'Slash (/)'}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Pagination Customization */}
        {el.type === 'ui-pagination' && (
          <div className={`space-y-2 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <div className={labelCls}>Pages</div>
                <input
                  type="number"
                  min={3}
                  max={9}
                  value={el.uiCodeDigits ?? 5}
                  onChange={(e) => patch({ uiCodeDigits: Number(e.target.value) || 5 }, false)}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <div className={labelCls}>Active Page</div>
                <input
                  type="number"
                  min={1}
                  max={el.uiCodeDigits ?? 5}
                  value={(el.uiSelectedIndex ?? 1) + 1}
                  onChange={(e) => patch({ uiSelectedIndex: Math.max(0, (Number(e.target.value) || 1) - 1) }, false)}
                  className={inputCls}
                />
              </div>
            </div>
          </div>
        )}

        {/* Tabs Customization */}
        {el.type === 'ui-tabs' && (
          <div className={`space-y-2 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div className={labelCls}>Tabs (comma-separated)</div>
            <input
              type="text"
              value={el.text || ''}
              onChange={(e) => patch({ text: e.target.value }, false)}
              placeholder="Overview,Analytics,Members,Billing"
              className={inputCls}
            />
            <div className={labelCls}>Active Tab (1-indexed)</div>
            <input
              type="number"
              min={1}
              value={(el.uiSelectedIndex ?? 0) + 1}
              onChange={(e) => patch({ uiSelectedIndex: Math.max(0, (Number(e.target.value) || 1) - 1) }, false)}
              className={inputCls}
            />
            <div className={labelCls}>Style</div>
            <div className="grid grid-cols-3 gap-1">
              {(['underline', 'segmented', 'pill'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => patch({ uiVariant: v }, true)}
                  className={`py-1 rounded-md border text-[10px] font-medium capitalize transition-colors ${
                    (el.uiVariant || 'underline') === v
                      ? 'bg-blue-600/20 border-blue-500/40 text-blue-400'
                      : isDark
                      ? 'bg-zinc-900 border-zinc-800 text-zinc-400'
                      : 'bg-zinc-50 border-zinc-200 text-zinc-600'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Toast Customization */}
        {el.type === 'ui-toast' && (
          <div className={`space-y-2 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div className={labelCls}>Type</div>
            <div className="grid grid-cols-4 gap-1">
              {(['info', 'success', 'warning', 'error'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => patch({ uiVariant: v }, true)}
                  className={`py-1 rounded-md border text-[10px] font-medium capitalize transition-colors ${
                    (el.uiVariant || 'success') === v
                      ? 'bg-blue-600/20 border-blue-500/40 text-blue-400'
                      : isDark
                      ? 'bg-zinc-900 border-zinc-800 text-zinc-400'
                      : 'bg-zinc-50 border-zinc-200 text-zinc-600'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
            <div className={labelCls}>Title</div>
            <input
              type="text"
              value={el.uiLabel || ''}
              onChange={(e) => patch({ uiLabel: e.target.value }, false)}
              placeholder="Changes saved"
              className={inputCls}
            />
            <div className={labelCls}>Message</div>
            <textarea
              rows={2}
              value={el.body || ''}
              onChange={(e) => patch({ body: e.target.value }, false)}
              placeholder="Your workspace has been updated."
              className={`${inputCls} resize-y`}
            />
          </div>
        )}

        {/* File Upload Customization */}
        {el.type === 'ui-upload' && (
          <div className={`space-y-2 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div className={labelCls}>Heading</div>
            <input
              type="text"
              value={el.uiLabel || ''}
              onChange={(e) => patch({ uiLabel: e.target.value }, false)}
              placeholder="Click to upload or drag & drop"
              className={inputCls}
            />
            <div className={labelCls}>Helper Text</div>
            <input
              type="text"
              value={el.uiHint || ''}
              onChange={(e) => patch({ uiHint: e.target.value }, false)}
              placeholder="SVG, PNG, JPG or PDF (max. 10MB)"
              className={inputCls}
            />
          </div>
        )}

        {/* Calendar / Date Picker Customization */}
        {el.type === 'ui-calendar' && (
          <div className={`space-y-2 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div className={labelCls}>Month / Year</div>
            <input
              type="text"
              value={el.uiLabel || ''}
              onChange={(e) => patch({ uiLabel: e.target.value }, false)}
              placeholder="December 2026"
              className={inputCls}
            />
            <div className={labelCls}>Selected Day (1–31)</div>
            <input
              type="number"
              min={1}
              max={31}
              value={el.uiSelectedIndex ?? 15}
              onChange={(e) => patch({ uiSelectedIndex: Math.max(1, Math.min(31, Number(e.target.value) || 1)) }, false)}
              className={inputCls}
            />
          </div>
        )}

        {/* Arch Card Customization */}
        {el.type === 'ui-arch-card' && (
          <div className={`space-y-2 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div className={labelCls}>Card Layout</div>
            <div className="grid grid-cols-3 gap-1">
              {(['vertical', 'compact', 'gateway'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => patch({ uiVariant: v }, true)}
                  className={`py-1 rounded-md border text-[10px] font-medium capitalize transition-colors ${
                    (el.uiVariant || 'vertical') === v
                      ? 'bg-blue-600/20 border-blue-500/40 text-blue-400'
                      : isDark
                      ? 'bg-zinc-900 border-zinc-800 text-zinc-400'
                      : 'bg-zinc-50 border-zinc-200 text-zinc-600'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
            <div className={labelCls}>Title</div>
            <input
              type="text"
              value={el.text || ''}
              onChange={(e) => patch({ text: e.target.value }, false)}
              placeholder="Inspection"
              className={inputCls}
            />
            <div className={labelCls}>Subtitle / CIDR</div>
            <input
              type="text"
              value={el.uiLabel || ''}
              onChange={(e) => patch({ uiLabel: e.target.value }, false)}
              placeholder="10.0.0.0/22"
              className={inputCls}
            />
            {(el.uiVariant || 'vertical') === 'vertical' && (
              <>
                <div className={labelCls}>Description</div>
                <textarea
                  rows={2}
                  value={el.body || ''}
                  onChange={(e) => patch({ body: e.target.value }, false)}
                  placeholder="Service description..."
                  className={`${inputCls} resize-y`}
                />
              </>
            )}
            <InlineIconPicker
              value={el.iconName}
              onChange={(iconName) => patch({ iconName }, true)}
              isDark={isDark}
              label="Icon (Shelf)"
            />
          </div>
        )}

        {/* DB Table (ERM) Customization */}
        {el.type === 'ui-erm-table' && (
          <div className={`space-y-3 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div>
              <label className={labelCls}>Table Name</label>
              <input
                type="text"
                value={el.text || ''}
                onChange={(e) => patch({ text: e.target.value }, false)}
                onBlur={() => patch({}, true)}
                placeholder="users"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Columns (col: type [PK|FK|UQ])</label>
              <textarea
                rows={5}
                value={el.body || ''}
                onChange={(e) => patch({ body: e.target.value }, false)}
                onBlur={() => patch({}, true)}
                placeholder={'id: uuid [PK]\norg_id: uuid [FK]\nemail: varchar [UQ]\ncreated_at: timestamptz'}
                className={`${inputCls} font-mono text-[11px] resize-y`}
              />
            </div>
            <InlineIconPicker
              value={el.iconName}
              onChange={(iconName) => patch({ iconName }, true)}
              isDark={isDark}
              label="Header Icon (Shelf)"
            />
          </div>
        )}

        {/* Sequence Participant Customization */}
        {el.type === 'ui-seq-actor' && (
          <div className={`space-y-3 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div>
              <label className={labelCls}>Participant Name</label>
              <input
                type="text"
                value={el.text || ''}
                onChange={(e) => patch({ text: e.target.value }, false)}
                onBlur={() => patch({}, true)}
                placeholder="checkout"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Subtitle / Tech</label>
              <input
                type="text"
                value={el.uiLabel || ''}
                onChange={(e) => patch({ uiLabel: e.target.value }, false)}
                onBlur={() => patch({}, true)}
                placeholder="Node.js service"
                className={inputCls}
              />
            </div>
            <InlineIconPicker
              value={el.iconName}
              onChange={(iconName) => patch({ iconName }, true)}
              isDark={isDark}
              label="Header Icon (Shelf)"
            />
          </div>
        )}

        {/* Swimlane Customization */}
        {el.type === 'ui-swimlane' && (
          <div className={`space-y-3 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div>
              <label className={labelCls}>Orientation</label>
              <div className="grid grid-cols-2 gap-1 mt-1">
                {(['horizontal', 'vertical'] as const).map((dir) => (
                  <button
                    key={dir}
                    type="button"
                    onClick={() => patch({ uiVariant: dir }, true)}
                    className={`py-1 rounded-md border text-[11px] font-medium capitalize ${
                      (el.uiVariant || 'horizontal') === dir
                        ? 'bg-blue-600/20 border-blue-500/40 text-blue-400'
                        : isDark
                        ? 'bg-zinc-900 border-zinc-800 text-zinc-400'
                        : 'bg-zinc-50 border-zinc-200 text-zinc-600'
                    }`}
                  >
                    {dir}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className={labelCls}>Title (optional)</label>
              <input
                type="text"
                value={el.text || ''}
                onChange={(e) => patch({ text: e.target.value }, false)}
                onBlur={() => patch({}, true)}
                placeholder="Checkout Flow"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Lanes (one per line)</label>
              <textarea
                rows={4}
                value={el.body || ''}
                onChange={(e) => patch({ body: e.target.value }, false)}
                onBlur={() => patch({}, true)}
                placeholder={'Client\nAPI Gateway\nWorkers\nDatabase'}
                className={`${inputCls} resize-y`}
              />
            </div>
          </div>
        )}

        {/* ADR Card Customization */}
        {el.type === 'ui-adr-card' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={labelCls}>ADR ID</label>
                <input
                  type="text"
                  value={el.uiLabel || ''}
                  onChange={(e) => patch({ uiLabel: e.target.value }, false)}
                  onBlur={() => patch({}, true)}
                  placeholder="ADR-014"
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelCls}>Status</label>
                <select
                  value={el.uiVariant || 'accepted'}
                  onChange={(e) => patch({ uiVariant: e.target.value }, true)}
                  className={inputCls}
                >
                  <option value="accepted">Accepted</option>
                  <option value="proposed">Proposed</option>
                  <option value="deprecated">Deprecated</option>
                  <option value="superseded">Superseded</option>
                </select>
              </div>
            </div>
            <div>
              <label className={labelCls}>Title</label>
              <input
                type="text"
                value={el.text || ''}
                onChange={(e) => patch({ text: e.target.value }, false)}
                onBlur={() => patch({}, true)}
                placeholder="Use Event-Driven Order Processing"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Decision Summary</label>
              <textarea
                rows={3}
                value={el.body || ''}
                onChange={(e) => patch({ body: e.target.value }, false)}
                onBlur={() => patch({}, true)}
                className={`${inputCls} resize-y`}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={labelCls}>Owner</label>
                <input
                  type="text"
                  value={el.buttonText || ''}
                  onChange={(e) => patch({ buttonText: e.target.value }, false)}
                  onBlur={() => patch({}, true)}
                  placeholder="Platform Team"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Date</label>
                <input
                  type="text"
                  value={el.uiHint || ''}
                  onChange={(e) => patch({ uiHint: e.target.value }, false)}
                  onBlur={() => patch({}, true)}
                  placeholder="2026-12-28"
                  className={inputCls}
                />
              </div>
            </div>
          </div>
        )}

        {/* API Card Customization */}
        {el.type === 'ui-api-card' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={labelCls}>Method</label>
                <select
                  value={el.uiVariant || 'POST'}
                  onChange={(e) => patch({ uiVariant: e.target.value }, true)}
                  className={`${inputCls} font-mono`}
                >
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                  <option value="PUT">PUT</option>
                  <option value="PATCH">PATCH</option>
                  <option value="DELETE">DELETE</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Status</label>
                <input
                  type="text"
                  value={el.uiLabel || ''}
                  onChange={(e) => patch({ uiLabel: e.target.value }, false)}
                  onBlur={() => patch({}, true)}
                  placeholder="200 OK"
                  className={`${inputCls} font-mono`}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>Endpoint Path</label>
              <input
                type="text"
                value={el.text || ''}
                onChange={(e) => patch({ text: e.target.value }, false)}
                onBlur={() => patch({}, true)}
                placeholder="/v1/checkout"
                className={`${inputCls} font-mono`}
              />
            </div>
            <div>
              <label className={labelCls}>Payload / Schema</label>
              <textarea
                rows={4}
                value={el.body || ''}
                onChange={(e) => patch({ body: e.target.value }, false)}
                onBlur={() => patch({}, true)}
                className={`${inputCls} font-mono text-[11px] resize-y`}
              />
            </div>
          </div>
        )}

        {/* Legend Customization */}
        {el.type === 'ui-legend' && (
          <div className={`space-y-2.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div>
              <label className={labelCls}>Title</label>
              <input
                type="text"
                value={el.text || ''}
                onChange={(e) => patch({ text: e.target.value }, false)}
                onBlur={() => patch({}, true)}
                placeholder="Legend"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Items (Label | #color | box|line|dashed-line|arrow)</label>
              <textarea
                rows={5}
                value={el.body || ''}
                onChange={(e) => patch({ body: e.target.value }, false)}
                onBlur={() => patch({}, true)}
                className={`${inputCls} font-mono text-[11px] resize-y`}
              />
            </div>
          </div>
        )}

        {/* Flow Node Customization */}
        {el.type === 'ui-flow-node' && (
          <div className={`space-y-3 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div>
              <label className={labelCls}>Shape</label>
              <div className="grid grid-cols-3 gap-1 mt-1">
                {(['pill', 'rect', 'diamond'] as const).map((sh) => (
                  <button
                    key={sh}
                    type="button"
                    onClick={() => patch({ uiVariant: sh }, true)}
                    className={`py-1 rounded-md border text-[11px] font-medium capitalize ${
                      (el.uiVariant || 'rect') === sh
                        ? 'bg-blue-600/20 border-blue-500/40 text-blue-400'
                        : isDark
                        ? 'bg-zinc-900 border-zinc-800 text-zinc-400'
                        : 'bg-zinc-50 border-zinc-200 text-zinc-600'
                    }`}
                  >
                    {sh}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className={labelCls}>Label</label>
              <textarea
                rows={2}
                value={el.text || ''}
                onChange={(e) => patch({ text: e.target.value }, false)}
                onBlur={() => patch({}, true)}
                placeholder="Create Account Request"
                className={`${inputCls} resize-y`}
              />
            </div>
            <InlineIconPicker
              value={el.iconName}
              onChange={(iconName) => patch({ iconName }, true)}
              isDark={isDark}
              label="Corner Badge Icon (Shelf)"
            />
          </div>
        )}

        {/* Container Box Customization */}
        {el.type === 'ui-section-box' && (
          <div className={`space-y-3 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div>
              <label className={labelCls}>Title</label>
              <input
                type="text"
                value={el.text || ''}
                onChange={(e) => patch({ text: e.target.value }, false)}
                onBlur={() => patch({}, true)}
                placeholder="Employee"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Right Badge (optional)</label>
              <input
                type="text"
                value={el.uiLabel || ''}
                onChange={(e) => patch({ uiLabel: e.target.value }, false)}
                onBlur={() => patch({}, true)}
                placeholder="e.g. Phase 1"
                className={inputCls}
              />
            </div>
            <InlineIconPicker
              value={el.iconName}
              onChange={(iconName) => patch({ iconName }, true)}
              isDark={isDark}
              label="Header Icon (Shelf)"
            />
          </div>
        )}

        {/* Mini Node Customization */}
        {el.type === 'ui-mini-node' && (
          <div className={`space-y-3 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div>
              <label className={labelCls}>Heading</label>
              <input
                type="text"
                value={el.text || ''}
                onChange={(e) => patch({ text: e.target.value }, false)}
                onBlur={() => patch({}, true)}
                placeholder="edge-gw-01"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Subheading (optional)</label>
              <input
                type="text"
                value={el.uiLabel || ''}
                onChange={(e) => patch({ uiLabel: e.target.value }, false)}
                onBlur={() => patch({}, true)}
                placeholder="OPC-UA / MQTT bridge"
                className={inputCls}
              />
            </div>
            <InlineIconPicker
              value={el.iconName}
              onChange={(iconName) => patch({ iconName }, true)}
              isDark={isDark}
              label="Logo (Icon Shelf, optional)"
            />
          </div>
        )}

        {/* Alert Customization */}
        {el.type === 'ui-alert' && (
          <div className={`space-y-2 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div className={labelCls}>Alert Layout</div>
            <div className="grid grid-cols-2 gap-1">
              {(['simple', 'detailed'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => patch({ uiVariant: v }, true)}
                  className={`py-1 rounded-md border text-[11px] font-medium capitalize transition-colors ${
                    (el.uiVariant || 'detailed') === v
                      ? 'bg-blue-600/20 border-blue-500/40 text-blue-400'
                      : isDark
                      ? 'bg-zinc-900 border-zinc-800 text-zinc-400'
                      : 'bg-zinc-50 border-zinc-200 text-zinc-600'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
            {(el.uiVariant || 'detailed') === 'detailed' && (
              <>
                <div className="space-y-1">
                  <div className={labelCls}>Description</div>
                  <textarea
                    rows={2}
                    value={el.body || ''}
                    onChange={(e) => patch({ body: e.target.value }, false)}
                    placeholder="Alert details..."
                    className={`${inputCls} resize-y`}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <div className={labelCls}>Secondary</div>
                    <input
                      type="text"
                      value={el.uiSecondaryAction ?? 'Dismiss'}
                      onChange={(e) => patch({ uiSecondaryAction: e.target.value }, false)}
                      className={inputCls}
                    />
                  </div>
                  <div className="space-y-1">
                    <div className={labelCls}>Primary</div>
                    <input
                      type="text"
                      value={el.buttonText ?? 'View changes'}
                      onChange={(e) => patch({ buttonText: e.target.value }, false)}
                      className={inputCls}
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Inline Icon Shelf Picker (for components that support an icon) */}
        {(
          [
            'ui-button',
            'ui-badge',
            'ui-dropdown',
            'ui-alert',
            'ui-navbar',
            'ui-footer',
            'ui-hero',
            'ui-auth',
            'ui-sidebar',
          ] as const
        ).includes(el.type as never) && (
          <InlineIconPicker
            value={el.iconName}
            onChange={(iconName) => patch({ iconName }, true)}
            isDark={isDark}
            label={
              el.type === 'ui-navbar' ||
              el.type === 'ui-footer' ||
              el.type === 'ui-hero' ||
              el.type === 'ui-auth' ||
              el.type === 'ui-sidebar'
                ? 'Brand / Logo Icon'
                : 'Icon (Shelf)'
            }
          />
        )}

        {/* Position & Layout (Figma-style X, Y, W, H, Rotation) */}
        <div className={`space-y-2 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
          <div className={labelCls}>Position & Layout</div>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['X', 'x', el.x],
                ['Y', 'y', el.y],
                ['W', 'width', el.width],
                ['H', 'height', el.height],
              ] as const
            ).map(([lbl, key, val]) => (
              <label key={key} className="flex items-center gap-1.5">
                <span className="text-[10px] font-mono text-zinc-500 w-3">{lbl}</span>
                <input
                  type="number"
                  value={Math.round(val)}
                  onChange={(e) => {
                    const num = Number(e.target.value) || 0;
                    if (key === 'width' && el.baseWidth && el.baseHeight && el.height > 0) {
                      const scale = el.height / el.baseHeight || 1;
                      patch({ width: Math.max(16, num), baseWidth: Math.max(16, num / scale) }, false);
                    } else if (key === 'height' && el.baseWidth && el.baseHeight && el.width > 0) {
                      const scale = el.width / el.baseWidth || 1;
                      patch({ height: Math.max(16, num), baseHeight: Math.max(16, num / scale) }, false);
                    } else {
                      patch({ [key]: num }, false);
                    }
                  }}
                  className={`${inputCls} font-mono`}
                />
              </label>
            ))}
          </div>
          {supportsRotation && (
            <div className="flex items-center gap-2 pt-0.5">
              <RotateCw className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              <input
                type="range"
                min={-180}
                max={180}
                step={1}
                value={el.rotation ?? 0}
                onChange={(e) => patch({ rotation: Number(e.target.value) }, false)}
                className="flex-1 accent-blue-500"
              />
              <span className="text-[10px] font-mono text-zinc-400 w-9 text-right">
                {el.rotation ?? 0}°
              </span>
            </div>
          )}
        </div>

        {/* Auto Layout (for Figure frames) */}
        {isFrame && (
          <div className={`space-y-2 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div className="flex items-center justify-between">
              <span className={labelCls}>Auto Layout</span>
              <button
                type="button"
                onClick={() =>
                  applyAutoLayout(
                    el.layoutDirection || 'row',
                    el.layoutGap ?? 20,
                    el.layoutPadding ?? 24
                  )
                }
                className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-600/20 text-blue-400 hover:bg-blue-600/30"
              >
                Apply
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  applyAutoLayout('row', el.layoutGap ?? 20, el.layoutPadding ?? 24)
                }
                className={`flex items-center justify-center gap-1 py-1 rounded-md border text-[11px] font-medium ${
                  (el.layoutDirection || 'row') === 'row' && el.autoLayout
                    ? 'bg-blue-600/20 border-blue-500/40 text-blue-400'
                    : isDark
                    ? 'bg-zinc-900 border-zinc-800 text-zinc-400'
                    : 'bg-zinc-50 border-zinc-200 text-zinc-600'
                }`}
              >
                <ArrowRight className="w-3 h-3" />
                <span>Row</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  applyAutoLayout('column', el.layoutGap ?? 20, el.layoutPadding ?? 24)
                }
                className={`flex items-center justify-center gap-1 py-1 rounded-md border text-[11px] font-medium ${
                  el.layoutDirection === 'column' && el.autoLayout
                    ? 'bg-blue-600/20 border-blue-500/40 text-blue-400'
                    : isDark
                    ? 'bg-zinc-900 border-zinc-800 text-zinc-400'
                    : 'bg-zinc-50 border-zinc-200 text-zinc-600'
                }`}
              >
                <ArrowDown className="w-3 h-3" />
                <span>Column</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-0.5">
                <span className="text-[10px] text-zinc-500">Gap</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={el.layoutGap ?? 20}
                  onChange={(e) => {
                    const g = Math.max(0, Number(e.target.value) || 0);
                    applyAutoLayout(el.layoutDirection || 'row', g, el.layoutPadding ?? 24);
                  }}
                  className={`${inputCls} font-mono`}
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[10px] text-zinc-500">Padding</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={el.layoutPadding ?? 24}
                  onChange={(e) => {
                    const pad = Math.max(0, Number(e.target.value) || 0);
                    applyAutoLayout(el.layoutDirection || 'row', el.layoutGap ?? 20, pad);
                  }}
                  className={`${inputCls} font-mono`}
                />
              </label>
            </div>
          </div>
        )}

        {/* Appearance: Stroke, Fill, Width, Radius, Opacity */}
        <div className={`space-y-3 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className={labelCls}>{isBlock ? 'Accent' : 'Stroke'}</span>
              <input
                type="color"
                value={el.stroke.startsWith('#') ? el.stroke : '#60a5fa'}
                onChange={(e) => patch({ stroke: e.target.value }, true)}
                className="w-5 h-5 rounded cursor-pointer bg-transparent border-0"
              />
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {SWATCHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => patch({ stroke: c }, true)}
                  className={`w-4 h-4 rounded-full border transition-transform hover:scale-110 ${
                    el.stroke === c ? 'ring-2 ring-blue-500 border-white' : 'border-zinc-700'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          {supportsShape && supportsFill && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className={labelCls}>Fill</span>
                <button
                  type="button"
                  onClick={() => patch({ fill: 'transparent' }, true)}
                  className="text-[10px] text-zinc-500 hover:text-zinc-200"
                >
                  Clear
                </button>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {SWATCHES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => patch({ fill: `${c}2b` }, true)}
                    className="w-4 h-4 rounded-sm border border-zinc-700 transition-transform hover:scale-110"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          )}

          {(supportsStrokeWidth || (supportsShape && supportsRadius)) && (
            <div className="grid grid-cols-2 gap-2">
              {supportsStrokeWidth && (
                <label className="space-y-0.5">
                  <span className="text-[10px] text-zinc-500">Stroke px</span>
                  <input
                    type="number"
                    min={0}
                    max={8}
                    step={0.5}
                    value={el.strokeWidth}
                    onChange={(e) => patch({ strokeWidth: Number(e.target.value) || 0 }, false)}
                    className={`${inputCls} font-mono`}
                  />
                </label>
              )}
              {supportsShape && supportsRadius && (
                <label className="space-y-0.5">
                  <span className="text-[10px] text-zinc-500">Radius px</span>
                  <input
                    type="number"
                    min={0}
                    max={48}
                    value={el.borderRadius ?? 8}
                    onChange={(e) => patch({ borderRadius: Number(e.target.value) || 0 }, false)}
                    className={`${inputCls} font-mono`}
                  />
                </label>
              )}
            </div>
          )}

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className={labelCls}>Opacity</span>
              <span className="text-[10px] font-mono text-zinc-400">
                {Math.round((el.opacity ?? 1) * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={el.opacity ?? 1}
              onChange={(e) => patch({ opacity: Number(e.target.value) }, false)}
              className="w-full accent-blue-500"
            />
          </div>

          {supportsDashed && (
            <label className="flex items-center justify-between text-xs cursor-pointer">
              <span className={isDark ? 'text-zinc-300' : 'text-zinc-700'}>Dashed Border</span>
              <input
                type="checkbox"
                checked={Boolean(el.dashed)}
                onChange={(e) => patch({ dashed: e.target.checked }, true)}
                className="accent-blue-500"
              />
            </label>
          )}
        </div>

        {/* Typography (scoped to components that actually use typography controls) */}
        {(supportsFullTypography || supportsFontSizeOnly) && (
          <div className={`space-y-2 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
            <div className={labelCls}>Typography</div>
            <div className={`grid ${supportsFullTypography ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
              <label className="space-y-0.5">
                <span className="text-[10px] text-zinc-500">Size</span>
                <input
                  type="number"
                  min={9}
                  max={72}
                  value={el.fontSize || 13}
                  onChange={(e) => patch({ fontSize: Number(e.target.value) || 13 }, false)}
                  className={`${inputCls} font-mono`}
                />
              </label>
              {supportsFullTypography && (
                <label className="space-y-0.5">
                  <span className="text-[10px] text-zinc-500">Line H</span>
                  <input
                    type="number"
                    min={1}
                    max={2.6}
                    step={0.1}
                    value={el.lineHeight ?? 1.35}
                    onChange={(e) => patch({ lineHeight: Number(e.target.value) || 1.35 }, false)}
                    className={`${inputCls} font-mono`}
                  />
                </label>
              )}
            </div>
            {supportsFullTypography && (
              <>
                <select
                  value={el.fontFamily || 'sans'}
                  onChange={(e) => patch({ fontFamily: e.target.value as 'sans' | 'mono' }, true)}
                  className={inputCls}
                  aria-label="Font family"
                >
                  <option value="sans">Sans-serif (Inter)</option>
                  <option value="mono">Monospace</option>
                </select>
                <div className="flex gap-1.5">
                  {(
                    [
                      ['left', AlignLeft],
                      ['center', AlignCenter],
                      ['right', AlignRight],
                    ] as const
                  ).map(([align, Icon]) => (
                    <button
                      key={align}
                      type="button"
                      onClick={() => patch({ textAlign: align }, true)}
                      className={`flex-1 py-1 rounded-md border flex items-center justify-center transition-colors ${
                        (el.textAlign || 'left') === align
                          ? 'bg-blue-600/20 border-blue-500/40 text-blue-400'
                          : isDark
                          ? 'bg-zinc-900 border-zinc-800 text-zinc-400'
                          : 'bg-zinc-50 border-zinc-200 text-zinc-600'
                      }`}
                      title={`Align ${align}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      patch({ fontWeight: el.fontWeight === 'bold' ? 'normal' : 'bold' }, true)
                    }
                    className={`flex-1 py-1 rounded-md border text-xs font-bold transition-colors ${
                      el.fontWeight === 'bold'
                        ? 'bg-blue-600/20 border-blue-500/40 text-blue-400'
                        : isDark
                        ? 'bg-zinc-900 border-zinc-800 text-zinc-400'
                        : 'bg-zinc-50 border-zinc-200 text-zinc-600'
                    }`}
                  >
                    Bold
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      patch({ fontStyle: el.fontStyle === 'italic' ? 'normal' : 'italic' }, true)
                    }
                    className={`flex-1 py-1 rounded-md border text-xs italic transition-colors ${
                      el.fontStyle === 'italic'
                        ? 'bg-blue-600/20 border-blue-500/40 text-blue-400'
                        : isDark
                        ? 'bg-zinc-900 border-zinc-800 text-zinc-400'
                        : 'bg-zinc-50 border-zinc-200 text-zinc-600'
                    }`}
                  >
                    Italic
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div
        className={`px-3 py-2 border-t flex items-center justify-between shrink-0 ${
          isDark ? 'border-zinc-800/80' : 'border-zinc-200'
        }`}
      >
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={duplicate}
            className={`p-1.5 rounded text-zinc-400 ${isDark ? 'hover:bg-zinc-800/70 hover:text-zinc-100' : 'hover:bg-zinc-100 hover:text-zinc-900'}`}
            title="Duplicate (Ctrl+D)"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              const maxZ = Math.max(0, ...elements.map((e) => e.zIndex));
              patch({ zIndex: maxZ + 1 }, true);
            }}
            className={`p-1.5 rounded text-zinc-400 ${isDark ? 'hover:bg-zinc-800/70 hover:text-zinc-100' : 'hover:bg-zinc-100 hover:text-zinc-900'}`}
            title="Bring to Front"
          >
            <ArrowUpToLine className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              const minZ = Math.min(0, ...elements.map((e) => e.zIndex));
              patch({ zIndex: minZ - 1 }, true);
            }}
            className={`p-1.5 rounded text-zinc-400 ${isDark ? 'hover:bg-zinc-800/70 hover:text-zinc-100' : 'hover:bg-zinc-100 hover:text-zinc-900'}`}
            title="Send to Back"
          >
            <ArrowDownToLine className="w-3.5 h-3.5" />
          </button>
        </div>
        <button
          type="button"
          onClick={deleteSelected}
          className="p-1.5 rounded hover:bg-red-500/20 text-zinc-400 hover:text-red-400"
          title="Delete"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
}
