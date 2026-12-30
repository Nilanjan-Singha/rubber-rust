import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Cloud, Search, Share2, X, Zap } from 'lucide-react';
import { useRubberStore } from '../store/useRubberStore';
import {
  ensureExtendedIconsLoaded,
  getIconsByCategory,
  isExtendedIconsLoaded,
  onIconsLoaded,
  type IconCategory,
} from '../icons/catalog';

type DrawerView = 'root' | 'tech' | 'cloud' | 'social';

const CLOUD_SUBS: { id: IconCategory; label: string }[] = [
  { id: 'aws', label: 'AWS' },
  { id: 'gcp', label: 'GCP' },
  { id: 'azure', label: 'Azure' },
  { id: 'k8s', label: 'K8s' },
  { id: 'oracle', label: 'Oracle' },
  { id: 'networking', label: 'Network' },
];

export function IconPickerModal() {
  const isOpen = useRubberStore((s) => s.isIconPickerOpen);
  const setOpen = useRubberStore((s) => s.setIconPickerOpen);
  const pendingIcon = useRubberStore((s) => s.pendingIcon);
  const setPendingIcon = useRubberStore((s) => s.setPendingIcon);
  const setActiveTool = useRubberStore((s) => s.setActiveTool);
  const theme = useRubberStore((s) => s.theme);
  const isDark = theme === 'dark';

  const [view, setView] = useState<DrawerView>('root');
  const [cloudSub, setCloudSub] = useState<IconCategory>('aws');
  const [query, setQuery] = useState('');
  const [iconsRev, setIconsRev] = useState(() => (isExtendedIconsLoaded() ? 1 : 0));

  useEffect(() => {
    if (!isOpen) return;
    if (isExtendedIconsLoaded()) return;
    const off = onIconsLoaded(() => setIconsRev((r) => r + 1));
    void ensureExtendedIconsLoaded();
    return off;
  }, [isOpen]);

  const icons = useMemo(() => {
    void iconsRev;
    const q = query.trim();
    if (q) return getIconsByCategory('all', q, 140);
    if (view === 'tech') return getIconsByCategory('tech', '', 140);
    if (view === 'cloud') return getIconsByCategory(cloudSub, '', 140);
    if (view === 'social') return getIconsByCategory('social', '', 120);
    return getIconsByCategory('iconoir', '', 120);
  }, [view, cloudSub, query, iconsRev]);

  if (!isOpen) return null;

  return (
    <div
      className={`fixed top-14 right-3 bottom-3 w-[340px] z-40 flex flex-col rounded-2xl border overflow-hidden ${
        isDark
          ? 'glass-panel-dark text-zinc-100'
          : 'glass-panel-light text-zinc-900'
      }`}
    >
      {/* Top Search Bar */}
      <div className="flex items-center gap-2.5 px-3.5 py-3 border-b border-zinc-800/80 shrink-0">
        {view !== 'root' && !query && (
          <button
            type="button"
            onClick={() => setView('root')}
            className="p-0.5 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100"
            title="Back to All Categories"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
        <Search className="w-4 h-4 text-zinc-400 shrink-0" />
        <input
          autoFocus
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search icon"
          className="flex-1 bg-transparent text-sm outline-none placeholder:text-zinc-500"
        />
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="p-1 rounded hover:bg-zinc-800 text-zinc-500 hover:text-zinc-200"
          title="Close"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-3">
        {/* Root Category Cards (matching Eraser.io screenshot) */}
        {view === 'root' && !query && (
          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-zinc-400 px-0.5">
              All Categories
            </div>
            <button
              type="button"
              onClick={() => setView('tech')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg border text-left transition-colors ${
                isDark
                  ? 'bg-[#18181b] border-zinc-800/90 hover:border-zinc-700'
                  : 'bg-zinc-50 border-zinc-200 hover:border-zinc-300'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Zap className="w-4 h-4 text-zinc-200 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-zinc-100">Tech Logo</div>
                  <div className="text-[10px] text-zinc-500 truncate">
                    Popular tools and libraries
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setView('cloud')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg border text-left transition-colors ${
                isDark
                  ? 'bg-[#18181b] border-zinc-800/90 hover:border-zinc-700'
                  : 'bg-zinc-50 border-zinc-200 hover:border-zinc-300'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Cloud className="w-4 h-4 text-zinc-200 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-zinc-100">Cloud Provider Icon</div>
                  <div className="text-[10px] text-zinc-500 truncate">
                    AWS, Azure, and Google Cloud
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setView('social')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg border text-left transition-colors ${
                isDark
                  ? 'bg-[#18181b] border-zinc-800/90 hover:border-zinc-700'
                  : 'bg-zinc-50 border-zinc-200 hover:border-zinc-300'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Share2 className="w-4 h-4 text-zinc-200 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-zinc-100">Social Media</div>
                  <div className="text-[10px] text-zinc-500 truncate">
                    GitHub, X, YouTube, Discord & more
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0" />
            </button>
          </div>
        )}

        {/* Cloud sub-category pills */}
        {view === 'cloud' && !query && (
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1">
            {CLOUD_SUBS.map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setCloudSub(sub.id)}
                className={`px-2 py-1 rounded-md text-[10px] font-medium whitespace-nowrap transition-colors ${
                  cloudSub === sub.id
                    ? 'bg-zinc-200 text-zinc-950'
                    : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>
        )}

        {/* 5-column Icon Grid */}
        {icons.length === 0 ? (
          <div className="py-12 text-center text-xs text-zinc-500">
            No icons match "{query}"
          </div>
        ) : (
          <div className="grid grid-cols-5 gap-2">
            {icons.map((item) => {
              const active = Boolean(pendingIcon) && pendingIcon === item.name;
              const isCloudOrTech = view === 'cloud' || view === 'tech' || Boolean(query);
              return (
                <button
                  key={item.name}
                  type="button"
                  title={`${item.label} — [icon: ${item.name}]`}
                  onClick={() => {
                    setPendingIcon(item.name);
                    setActiveTool('icon');
                    setOpen(false);
                  }}
                  className="group flex flex-col items-center gap-1 text-center"
                >
                  <div
                    className={`w-full aspect-square rounded-lg border flex items-center justify-center transition-colors ${
                      active
                        ? 'border-blue-500 bg-blue-500/15'
                        : isDark
                        ? 'border-zinc-800/90 bg-[#18181b] group-hover:border-zinc-600'
                        : 'border-zinc-200 bg-zinc-50 group-hover:border-zinc-400'
                    }`}
                  >
                    {item.svgBody ? (
                      <svg
                        viewBox={item.viewBox || '0 0 24 24'}
                        className="w-5 h-5"
                        style={{ color: isDark ? '#e4e4e7' : '#27272a' }}
                        dangerouslySetInnerHTML={{ __html: item.svgBody }}
                      />
                    ) : item.svgPath ? (
                      <svg
                        viewBox="0 0 24 24"
                        className="w-5 h-5"
                        fill={isCloudOrTech ? item.color : isDark ? '#e4e4e7' : '#27272a'}
                      >
                        <path d={item.svgPath} />
                      </svg>
                    ) : (
                      <span
                        className="text-[10px] font-bold font-mono"
                        style={{ color: item.color }}
                      >
                        {item.glyph}
                      </span>
                    )}
                  </div>
                  <span className="text-[9px] text-zinc-400 truncate w-full leading-tight">
                    {item.name.replace(/^(iconoir|social)-/, '')}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
