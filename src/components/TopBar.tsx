import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import {
  Cloud,
  Command,
  Download,
  FilePlus2,
  FolderOpen,
  LogOut,
  Moon,
  RefreshCw,
  Settings,
  Sun,
  User,
} from 'lucide-react';
import { useRubberStore } from '../store/useRubberStore';
import type { RubberFile, ViewMode } from '../types/rubber';
import { RubberLogo } from './RubberLogo';

const SettingsModal = lazy(() =>
  import('./SettingsModal').then((m) => ({ default: m.SettingsModal }))
);

export function TopBar() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const settingsOpen = useRubberStore((s) => s.isSettingsOpen);
  const setSettingsOpen = useRubberStore((s) => s.setSettingsOpen);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [syncingNow, setSyncingNow] = useState(false);
  const [googleProfile, setGoogleProfile] = useState<{
    configured: boolean;
    connected: boolean;
    email: string;
    name: string;
    picture: string;
  }>({
    configured: false,
    connected: false,
    email: '',
    name: '',
    picture: '',
  });

  const setGoogleUser = useRubberStore((s) => s.setGoogleUser);

  const refreshProfile = useCallback(() => {
    fetch('/api/sync/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data?.gdrive) return;
        const connected = Boolean(data.gdrive.connected);
        const profile = {
          configured: Boolean(data.gdrive.configured),
          connected,
          email: data.gdrive.email || '',
          name: data.gdrive.name || '',
          picture: data.gdrive.picture || '',
        };
        setGoogleProfile(profile);
        setGoogleUser(
          connected
            ? { name: profile.name, email: profile.email, picture: profile.picture }
            : null
        );
      })
      .catch(() => {
        // ignore if sync server is offline
      });
  }, [setGoogleUser]);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [profileMenuOpen]);

  useEffect(() => {
    refreshProfile();
    const onMsg = (e: MessageEvent) => {
      if (e.data?.type === 'rubber-sync-auth') {
        refreshProfile();
      }
    };
    const onFocus = () => refreshProfile();
    window.addEventListener('message', onMsg);
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener('message', onMsg);
      window.removeEventListener('focus', onFocus);
    };
  }, [refreshProfile]);

  const title = useRubberStore((s) => s.file.title);
  const setTitle = useRubberStore((s) => s.setTitle);
  const showHome = useRubberStore((s) => s.showHome);
  const setShowHome = useRubberStore((s) => s.setShowHome);
  const viewMode = useRubberStore((s) => s.viewMode);
  const setViewMode = useRubberStore((s) => s.setViewMode);
  const theme = useRubberStore((s) => s.theme);
  const setTheme = useRubberStore((s) => s.setTheme);
  const setCommandPaletteOpen = useRubberStore((s) => s.setCommandPaletteOpen);
  const setExportOpen = useRubberStore((s) => s.setExportOpen);
  const loadFile = useRubberStore((s) => s.loadFile);
  const resetWorkspace = useRubberStore((s) => s.resetWorkspace);

  const isDark = theme === 'dark';

  const handleOpenFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const text = await f.text();
      const parsed = JSON.parse(text) as RubberFile;
      if (parsed && parsed.version === 1) {
        loadFile(parsed);
      }
    } catch {
      // ignore invalid file
    }
    e.target.value = '';
  };

  return (
    <header
      className={`relative z-50 h-12 px-3.5 border-b flex items-center justify-between gap-3 shrink-0 select-none backdrop-blur-2xl transition-colors ${
        isDark
          ? 'bg-zinc-950/60 border-white/8 text-zinc-100'
          : 'bg-white/55 border-white/70 text-zinc-900 shadow-[0_1px_0_rgba(15,23,42,0.05)]'
      }`}
    >
      {/* Left: Logo + Home Icon (+ Name only when workspace is open) */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={() => setShowHome(true)}
          className="flex items-center gap-2 rounded-md hover:opacity-90 transition-opacity shrink-0"
          title="Rubber Home"
        >
          <RubberLogo className="w-7 h-7 shadow" />
          {showHome && (
            <span className="text-xs font-bold tracking-wider uppercase text-zinc-300 hidden sm:inline">
              Rubber
            </span>
          )}
        </button>

        {!showHome && (
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={`bg-transparent text-sm font-semibold outline-none px-1.5 py-0.5 rounded max-w-56 truncate ${
              isDark ? 'focus:bg-zinc-900 text-zinc-100' : 'focus:bg-zinc-100 text-zinc-900'
            }`}
            aria-label="Workspace Title"
          />
        )}
      </div>

      {/* Center: Document | Both | Canvas Switcher */}
      {!showHome && (
        <div
          className={`flex items-center p-0.5 rounded-xl border text-xs font-medium ${
            isDark
              ? 'bg-white/5 border-white/10'
              : 'bg-black/[0.04] border-black/[0.06]'
          }`}
        >
          {(['document', 'both', 'canvas'] as ViewMode[]).map((mode) => {
            const active = viewMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`px-3.5 py-1 rounded-[10px] capitalize transition-all ${
                  active
                    ? isDark
                      ? 'bg-white/14 text-white shadow-xs'
                      : 'bg-white text-zinc-900 shadow-[0_1px_3px_rgba(15,23,42,0.08)]'
                    : isDark
                    ? 'text-zinc-400 hover:text-zinc-200'
                    : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                {mode}
              </button>
            );
          })}
        </div>
      )}

      {/* Right: Ctrl K, File Open/New, Export, Theme */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs ${
            isDark
              ? 'bg-[#18181b] border-zinc-800 text-zinc-400 hover:text-zinc-200'
              : 'bg-zinc-50 border-zinc-200 text-zinc-600 hover:text-zinc-900'
          }`}
          title="Command Palette (Ctrl+K)"
        >
          <Command className="w-3 h-3" />
          <span>Ctrl K</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,.rubber.json"
          onChange={handleOpenFile}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="p-1.5 rounded-md hover:bg-zinc-800/60 text-zinc-400 hover:text-zinc-100"
          title="Open .rubber.json"
        >
          <FolderOpen className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={resetWorkspace}
          className="p-1.5 rounded-md hover:bg-zinc-800/60 text-zinc-400 hover:text-zinc-100"
          title="New Workspace"
        >
          <FilePlus2 className="w-4 h-4" />
        </button>

        {!showHome && (
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium shadow-xs transition-colors ${
              isDark
                ? 'bg-white text-zinc-900 hover:bg-zinc-200'
                : 'bg-zinc-900 text-white hover:bg-zinc-800'
            }`}
            title="Export (Ctrl+E)"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setTheme(isDark ? 'light' : 'dark')}
          className={`p-1.5 rounded-md transition-colors ${
            isDark
              ? 'hover:bg-white/10 text-zinc-400 hover:text-zinc-100'
              : 'hover:bg-black/5 text-zinc-500 hover:text-zinc-900'
          }`}
          title="Toggle Theme"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className={`p-1.5 rounded-md transition-colors ${
            isDark
              ? 'hover:bg-white/10 text-zinc-400 hover:text-zinc-100'
              : 'hover:bg-black/5 text-zinc-500 hover:text-zinc-900'
          }`}
          title="Settings"
          aria-label="Settings"
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* Google Profile Avatar (Sign in / Sync / Sign out) */}
        <div ref={profileMenuRef} className="relative">
          <button
            type="button"
            onClick={() => {
              if (!googleProfile.connected) {
                if (googleProfile.configured) {
                  window.open('/api/sync/gdrive/auth', 'rubber_gdrive_oauth', 'width=520,height=640');
                } else {
                  setSettingsOpen(true);
                }
              } else {
                setProfileMenuOpen((v) => !v);
              }
            }}
            className={`w-7 h-7 rounded-full flex items-center justify-center overflow-hidden border transition-all ${
              googleProfile.connected
                ? isDark
                  ? 'border-white/25 hover:border-white/50'
                  : 'border-black/15 hover:border-black/30'
                : isDark
                ? 'bg-white/8 border-white/10 text-zinc-300 hover:bg-white/15'
                : 'bg-black/[0.05] border-black/10 text-zinc-600 hover:bg-black/10'
            }`}
            title={
              googleProfile.connected
                ? `${googleProfile.name || googleProfile.email} (Google Drive)`
                : 'Sign in with Google'
            }
            aria-label="Google Profile"
          >
            {googleProfile.connected && googleProfile.picture ? (
              <img
                src={googleProfile.picture}
                alt={googleProfile.name || googleProfile.email}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : googleProfile.connected ? (
              <span className="text-[11px] font-semibold uppercase">
                {(googleProfile.name || googleProfile.email || 'G')[0]}
              </span>
            ) : (
              <User className="w-3.5 h-3.5" />
            )}
          </button>

          {profileMenuOpen && googleProfile.connected && (
            <div
              className={`absolute right-0 top-9 w-56 rounded-2xl border p-2 space-y-1 z-50 shadow-2xl ${
                isDark
                  ? 'bg-[#18181b] border-zinc-800 text-zinc-100'
                  : 'bg-white border-zinc-200 text-zinc-900'
              }`}
            >
              <div className="px-2.5 py-1.5 border-b border-black/[0.06] dark:border-white/8">
                <div className="text-xs font-semibold truncate">
                  {googleProfile.name || 'Google Account'}
                </div>
                <div className="text-[11px] text-zinc-500 truncate">{googleProfile.email}</div>
              </div>

              <button
                type="button"
                disabled={syncingNow}
                onClick={async () => {
                  setSyncingNow(true);
                  try {
                    const rawVault = localStorage.getItem('rubber_vault_v2');
                    const vault = rawVault ? JSON.parse(rawVault) : {};
                    await fetch('/api/sync/gdrive/push', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ vault }),
                    });
                  } finally {
                    setSyncingNow(false);
                    setProfileMenuOpen(false);
                  }
                }}
                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs transition-colors ${
                  isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'
                }`}
              >
                {syncingNow ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-500" />
                ) : (
                  <Cloud className="w-3.5 h-3.5 text-blue-500" />
                )}
                <span>{syncingNow ? 'Syncing to Drive...' : 'Sync to Google Drive'}</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  await fetch('/api/sync/disconnect', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ provider: 'gdrive' }),
                  });
                  setProfileMenuOpen(false);
                  refreshProfile();
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs text-red-500 hover:bg-red-500/10 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {settingsOpen && (
        <Suspense fallback={null}>
          <SettingsModal
            open={settingsOpen}
            onClose={() => {
              setSettingsOpen(false);
              refreshProfile();
            }}
          />
        </Suspense>
      )}
    </header>
  );
}
