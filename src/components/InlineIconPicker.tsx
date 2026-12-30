import { useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import {
  ensureExtendedIconsLoaded,
  findIcon,
  getIconsByCategory,
  isExtendedIconsLoaded,
  onIconsLoaded,
  type IconEntry,
} from '../icons/catalog';

interface InlineIconPickerProps {
  value?: string;
  onChange: (iconName?: string) => void;
  isDark: boolean;
  label?: string;
}

function MiniIconGlyph({ icon, isDark }: { icon: IconEntry; isDark: boolean }) {
  const vb = icon.viewBox || '0 0 24 24';
  if (icon.svgBody) {
    return (
      <svg
        viewBox={vb}
        className="w-4 h-4"
        style={{ color: icon.category === 'iconoir' ? (isDark ? '#e4e4e7' : '#18181b') : icon.color }}
        dangerouslySetInnerHTML={{ __html: icon.svgBody }}
      />
    );
  }
  if (icon.svgPath) {
    return (
      <svg viewBox={vb} className="w-4 h-4" fill={icon.color}>
        <path d={icon.svgPath} />
      </svg>
    );
  }
  return <span className="text-[9px] font-bold">{icon.glyph}</span>;
}

export function InlineIconPicker({
  value,
  onChange,
  isDark,
  label = 'Icon (Shelf)',
}: InlineIconPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [iconsRev, setIconsRev] = useState(() => (isExtendedIconsLoaded() ? 1 : 0));

  useEffect(() => {
    if (!open && !value) return;
    if (isExtendedIconsLoaded()) return;
    const off = onIconsLoaded(() => setIconsRev((r) => r + 1));
    void ensureExtendedIconsLoaded();
    return off;
  }, [open, value]);

  const selected = useMemo(() => {
    void iconsRev;
    return findIcon(value);
  }, [value, iconsRev]);
  const results = useMemo(() => {
    void iconsRev;
    return open ? getIconsByCategory('all', query, 40) : [];
  }, [open, query, iconsRev]);

  return (
    <div className={`space-y-1.5 pt-2 border-t ${isDark ? 'border-zinc-800/70' : 'border-zinc-200'}`}>
      <div className="flex items-center justify-between">
        <span
          className={`text-[10px] font-semibold uppercase tracking-wider ${
            isDark ? 'text-zinc-500' : 'text-zinc-400'
          }`}
        >
          {label}
        </span>
        {selected && (
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="text-[10px] text-zinc-500 hover:text-red-400"
          >
            Clear
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`w-full flex items-center justify-between px-2 py-1.5 rounded-md border text-xs transition-colors ${
          isDark
            ? 'bg-[#18181b] border-zinc-800 text-zinc-200 hover:border-zinc-600'
            : 'bg-zinc-50 border-zinc-200 text-zinc-800 hover:border-zinc-400'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          {selected ? (
            <>
              <MiniIconGlyph icon={selected} isDark={isDark} />
              <span className="truncate">{selected.label}</span>
            </>
          ) : (
            <span className="text-zinc-500">Browse icon shelf...</span>
          )}
        </span>
        {open ? <X className="w-3 h-3 text-zinc-500 shrink-0" /> : <Search className="w-3 h-3 text-zinc-500 shrink-0" />}
      </button>

      {open && (
        <div
          className={`rounded-lg border p-2 space-y-2 ${
            isDark ? 'bg-[#111113] border-zinc-800' : 'bg-white border-zinc-200'
          }`}
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search icons (aws, react, star...)"
            autoFocus
            className={`w-full px-2 py-1 rounded border text-[11px] outline-none ${
              isDark
                ? 'bg-zinc-900 border-zinc-800 text-zinc-100 focus:border-zinc-600'
                : 'bg-zinc-50 border-zinc-200 text-zinc-900 focus:border-zinc-400'
            }`}
          />
          <div className="grid grid-cols-5 gap-1 max-h-36 overflow-y-auto no-scrollbar">
            {results.map((icon) => (
              <button
                key={icon.name}
                type="button"
                title={icon.label}
                onClick={() => {
                  onChange(icon.name);
                  setOpen(false);
                }}
                className={`aspect-square rounded-md flex items-center justify-center transition-colors ${
                  value === icon.name
                    ? 'bg-blue-600/20 ring-1 ring-blue-500'
                    : isDark
                    ? 'hover:bg-zinc-800'
                    : 'hover:bg-zinc-100'
                }`}
              >
                <MiniIconGlyph icon={icon} isDark={isDark} />
              </button>
            ))}
            {results.length === 0 && (
              <div className="col-span-5 text-center py-3 text-[10px] text-zinc-500">
                No matching icons
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
