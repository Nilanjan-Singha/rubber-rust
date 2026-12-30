import { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import type { FolderColor, FolderType, RubberFolder } from '../types/rubber';
import { FolderGraphic } from './FolderGraphic';
import { FOLDER_COLORS, FOLDER_TYPES } from './folderMeta';

interface FolderModalProps {
  mode: 'create' | 'edit';
  initial?: RubberFolder | null;
  isDark: boolean;
  onClose: () => void;
  onSave: (data: { name: string; color: FolderColor; folderType: FolderType }) => void;
  onDelete?: () => void;
}

export function FolderModal({
  mode,
  initial,
  isDark,
  onClose,
  onSave,
  onDelete,
}: FolderModalProps) {
  const [name, setName] = useState(initial?.name || '');
  const [color, setColor] = useState<FolderColor>(initial?.color || 'blue');
  const [folderType, setFolderType] = useState<FolderType>(initial?.folderType || 'general');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSave({ name: trimmed, color, folderType });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className={`w-full max-w-sm rounded-2xl border p-5 space-y-4 ${
          isDark ? 'glass-panel-dark text-zinc-100' : 'glass-panel-light text-zinc-900'
        }`}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">
            {mode === 'create' ? 'New Folder' : 'Edit Folder'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-black/10"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live 3D Folder Preview */}
        <div
          className={`flex flex-col items-center justify-center py-4 rounded-2xl border ${
            isDark
              ? 'bg-black/25 border-white/8'
              : 'bg-white/70 border-black/[0.05]'
          }`}
        >
          <FolderGraphic
            color={color}
            folderType={folderType}
            size="md"
            badgeText={folderType === 'design' ? 'v1.0' : '0 files'}
          />
          <span className="text-xs font-semibold mt-1 truncate max-w-[200px]">
            {name.trim() || 'Untitled Folder'}
          </span>
        </div>

        {/* Folder Name */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-medium text-zinc-500">Folder Name</label>
          <input
            autoFocus
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Design System, Onboarding..."
            className={`w-full px-3 py-2 rounded-xl border text-xs outline-none ${
              isDark
                ? 'bg-white/6 border-white/10 text-zinc-100 focus:border-blue-500/60'
                : 'bg-white border-black/10 text-zinc-900 focus:border-zinc-400'
            }`}
          />
        </div>

        {/* Folder Color */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-medium text-zinc-500">Color</label>
          <div className="flex items-center gap-2">
            {FOLDER_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setColor(c.id)}
                title={c.label}
                className={`w-6 h-6 rounded-full transition-transform ${
                  color === c.id
                    ? 'scale-110 ring-2 ring-offset-2 ring-zinc-500'
                    : 'hover:scale-105'
                }`}
                style={{ backgroundColor: c.swatch }}
              />
            ))}
          </div>
        </div>

        {/* Folder Type */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-medium text-zinc-500">Folder Type</label>
          <div className="grid grid-cols-3 gap-1.5">
            {FOLDER_TYPES.map((t) => {
              const active = folderType === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFolderType(t.id)}
                  className={`px-2 py-1.5 rounded-xl border text-[11px] font-medium transition-all ${
                    active
                      ? isDark
                        ? 'bg-white text-zinc-900 border-white'
                        : 'bg-zinc-900 text-white border-zinc-900'
                      : isDark
                      ? 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                      : 'bg-white/70 border-black/[0.08] text-zinc-700 hover:bg-white'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between pt-2">
          {mode === 'edit' && onDelete ? (
            <button
              type="button"
              onClick={onDelete}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium text-red-500 hover:bg-red-500/10"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          ) : (
            <div />
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium ${
                isDark
                  ? 'text-zinc-400 hover:bg-white/8'
                  : 'text-zinc-600 hover:bg-black/5'
              }`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium disabled:opacity-40 transition-colors ${
                isDark
                  ? 'bg-white text-zinc-900 hover:bg-zinc-200'
                  : 'bg-zinc-900 text-white hover:bg-zinc-800'
              }`}
            >
              {mode === 'create' ? 'Create Folder' : 'Save Changes'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
