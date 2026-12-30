import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Cloud,
  Database,
  Download,
  Eye,
  EyeOff,
  Moon,
  RefreshCw,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { useRubberStore } from '../store/useRubberStore';
import type { ConnectorStyle } from '../types/rubber';
import { AuthModal, type SyncProvider } from './AuthModal';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

type SettingsTab = 'general' | 'ai' | 'sync' | 'data';

const AI_CONFIG_KEY = 'rubber_ai_config_v1';
const SYNC_CONFIG_KEY = 'rubber_sync_v1';

interface AiProviderPreset {
  id: string;
  label: string;
  endpoint: string;
  models: string[];
}

function ProviderIcon({ id }: { id: string }) {
  if (id === 'openai') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M12 3a4 4 0 0 1 3.5 2.1A4 4 0 0 1 20 9a4 4 0 0 1-1.5 3.1A4 4 0 0 1 16 19a4 4 0 0 1-4-1.5A4 4 0 0 1 5 15a4 4 0 0 1 1.5-3.1A4 4 0 0 1 8 5a4 4 0 0 1 4-2z" />
        <circle cx="12" cy="12" r="2.2" />
      </svg>
    );
  }
  if (id === 'openrouter') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="5" cy="12" r="2" />
        <circle cx="19" cy="6" r="2" />
        <circle cx="19" cy="18" r="2" />
        <path d="M7 12h4l6-6M7 12h4l6 6" />
      </svg>
    );
  }
  if (id === 'gemini') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
        <path d="M12 2c.7 5.2 4.8 9.3 10 10-5.2.7-9.3 4.8-10 10-.7-5.2-4.8-9.3-10-10 5.2-.7 9.3-4.8 10-10z" />
      </svg>
    );
  }
  if (id === 'groq') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />
      </svg>
    );
  }
  if (id === 'deepseek') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 13c2-4 6-6 10-5 2.5.6 4.5 2.2 6 4-1.5 2.5-4.5 4-8 4-3 0-6-1-8-3z" />
        <circle cx="15" cy="11" r="1" fill="currentColor" />
      </svg>
    );
  }
  if (id === 'mistral') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
        <rect x="3" y="5" width="4" height="4" rx="0.8" />
        <rect x="17" y="5" width="4" height="4" rx="0.8" />
        <rect x="3" y="10" width="9" height="4" rx="0.8" />
        <rect x="12" y="10" width="9" height="4" rx="0.8" />
        <rect x="3" y="15" width="4" height="4" rx="0.8" />
        <rect x="10" y="15" width="4" height="4" rx="0.8" />
        <rect x="17" y="15" width="4" height="4" rx="0.8" />
      </svg>
    );
  }
  if (id === 'together') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9">
        <circle cx="9" cy="12" r="5" />
        <circle cx="15" cy="12" r="5" />
      </svg>
    );
  }
  if (id === 'ollama') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 9V4l2 2h4l2-2v5a5 5 0 0 1 1 3v5a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3v-5a5 5 0 0 1 1-3z" />
        <circle cx="10" cy="12" r="1" fill="currentColor" />
        <circle cx="14" cy="12" r="1" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </svg>
  );
}

const AI_PROVIDERS: AiProviderPreset[] = [
  {
    id: 'openai',
    label: 'OpenAI',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    models: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1', 'gpt-4.1-mini', 'o4-mini', 'o3-mini'],
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    models: [
      'google/gemini-2.5-flash',
      'google/gemini-2.5-pro',
      'anthropic/claude-sonnet-4',
      'anthropic/claude-3.7-sonnet',
      'openai/gpt-4o',
      'openai/o3-mini',
      'deepseek/deepseek-r1',
      'deepseek/deepseek-chat-v3-0324',
      'meta-llama/llama-4-maverick',
      'qwen/qwen-2.5-coder-32b-instruct',
    ],
  },
  {
    id: 'gemini',
    label: 'Gemini',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    models: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'],
  },
  {
    id: 'groq',
    label: 'Groq',
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    models: [
      'llama-3.3-70b-versatile',
      'llama-3.1-8b-instant',
      'deepseek-r1-distill-llama-70b',
      'mixtral-8x7b-32768',
    ],
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    endpoint: 'https://api.deepseek.com/chat/completions',
    models: ['deepseek-chat', 'deepseek-reasoner'],
  },
  {
    id: 'mistral',
    label: 'Mistral',
    endpoint: 'https://api.mistral.ai/v1/chat/completions',
    models: ['mistral-large-latest', 'codestral-latest', 'mistral-small-latest'],
  },
  {
    id: 'together',
    label: 'Together AI',
    endpoint: 'https://api.together.xyz/v1/chat/completions',
    models: [
      'meta-llama/Llama-3.3-70B-Instruct-Turbo',
      'Qwen/Qwen2.5-Coder-32B-Instruct',
      'deepseek-ai/DeepSeek-R1',
    ],
  },
  {
    id: 'ollama',
    label: 'Ollama',
    endpoint: 'http://localhost:11434/v1/chat/completions',
    models: ['llama3.2', 'qwen2.5-coder', 'deepseek-r1:8b', 'gemma3', 'mistral'],
  },
  {
    id: 'lmstudio',
    label: 'LM Studio',
    endpoint: 'http://localhost:1234/v1/chat/completions',
    models: ['local-model'],
  },
];

interface AiConfig {
  endpoint: string;
  model: string;
  apiKey: string;
}

interface ProviderSyncState {
  connected: boolean;
  email: string;
  lastSynced?: string;
}

type SyncState = Record<SyncProvider, ProviderSyncState>;

function loadAiConfig(): AiConfig {
  try {
    const raw = localStorage.getItem(AI_CONFIG_KEY);
    if (raw) return JSON.parse(raw) as AiConfig;
  } catch {
    // ignore
  }
  return {
    endpoint: 'https://api.openai.com/v1/chat/completions',
    model: 'gpt-4o-mini',
    apiKey: '',
  };
}

function loadSyncState(): SyncState {
  try {
    const raw = localStorage.getItem(SYNC_CONFIG_KEY);
    if (raw) return JSON.parse(raw) as SyncState;
  } catch {
    // ignore
  }
  return {
    gdrive: { connected: false, email: '' },
    onedrive: { connected: false, email: '' },
  };
}

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const theme = useRubberStore((s) => s.theme);
  const setTheme = useRubberStore((s) => s.setTheme);
  const snapToGrid = useRubberStore((s) => s.snapToGrid);
  const setSnapToGrid = useRubberStore((s) => s.setSnapToGrid);
  const connectorStyle = useRubberStore((s) => s.connectorStyle);
  const setConnectorStyle = useRubberStore((s) => s.setConnectorStyle);
  const setExportOpen = useRubberStore((s) => s.setExportOpen);
  const resetWorkspace = useRubberStore((s) => s.resetWorkspace);
  const filesCount = useRubberStore((s) => s.files.length);
  const foldersCount = useRubberStore((s) => s.folders.length);

  const [tab, setTab] = useState<SettingsTab>('general');
  const [aiConfig, setAiConfig] = useState<AiConfig>(loadAiConfig);
  const [showKey, setShowKey] = useState(false);
  const [aiSaved, setAiSaved] = useState(false);

  const [syncState, setSyncState] = useState<SyncState>(loadSyncState);
  const [authProvider, setAuthProvider] = useState<SyncProvider | null>(null);
  const [syncingProvider, setSyncingProvider] = useState<SyncProvider | null>(null);
  const [serverOnline, setServerOnline] = useState<boolean>(false);
  const [serverConfigured, setServerConfigured] = useState<Record<SyncProvider, boolean>>({
    gdrive: false,
    onedrive: false,
  });
  const [setupProvider, setSetupProvider] = useState<SyncProvider | null>(null);
  const [oauthClientId, setOauthClientId] = useState('');
  const [oauthClientSecret, setOauthClientSecret] = useState('');
  const [syncMessage, setSyncMessage] = useState('');

  const [confirmDelete, setConfirmDelete] = useState<'none' | 'workspace' | 'all'>('none');

  const refreshServerSyncStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/sync/status');
      if (!res.ok) throw new Error('offline');
      const data = await res.json();
      setServerOnline(true);
      setServerConfigured({
        gdrive: Boolean(data.gdrive?.configured),
        onedrive: Boolean(data.onedrive?.configured),
      });
      setSyncState({
        gdrive: {
          connected: Boolean(data.gdrive?.connected),
          email: data.gdrive?.email || '',
          lastSynced: data.gdrive?.lastSynced || '',
        },
        onedrive: {
          connected: Boolean(data.onedrive?.connected),
          email: data.onedrive?.email || '',
          lastSynced: data.onedrive?.lastSynced || '',
        },
      });
    } catch {
      setServerOnline(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch('/api/sync/status')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('offline'))))
      .then((data) => {
        if (cancelled) return;
        setServerOnline(true);
        setServerConfigured({
          gdrive: Boolean(data.gdrive?.configured),
          onedrive: Boolean(data.onedrive?.configured),
        });
        setSyncState({
          gdrive: {
            connected: Boolean(data.gdrive?.connected),
            email: data.gdrive?.email || '',
            lastSynced: data.gdrive?.lastSynced || '',
          },
          onedrive: {
            connected: Boolean(data.onedrive?.connected),
            email: data.onedrive?.email || '',
            lastSynced: data.onedrive?.lastSynced || '',
          },
        });
      })
      .catch(() => {
        if (!cancelled) setServerOnline(false);
      });
    const onMsg = (e: MessageEvent) => {
      if (e.data?.type === 'rubber-sync-auth') {
        if (e.data.error) {
          setSyncMessage(String(e.data.error));
        } else {
          setSyncMessage(`Connected ${e.data.provider} (${e.data.email})`);
          void refreshServerSyncStatus();
        }
      }
    };
    window.addEventListener('message', onMsg);
    return () => {
      cancelled = true;
      window.removeEventListener('message', onMsg);
    };
  }, [open, refreshServerSyncStatus]);

  if (!open) return null;
  const isDark = theme === 'dark';

  const saveAiConfig = (next: AiConfig) => {
    setAiConfig(next);
    try {
      localStorage.setItem(AI_CONFIG_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event('rubber-ai-config-updated'));
      setAiSaved(true);
      setTimeout(() => setAiSaved(false), 1500);
    } catch {
      // ignore
    }
  };

  const persistSync = (next: SyncState) => {
    setSyncState(next);
    try {
      localStorage.setItem(SYNC_CONFIG_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleSyncNow = async (provider: SyncProvider) => {
    setSyncingProvider(provider);
    setSyncMessage('');
    if (serverOnline) {
      try {
        const rawVault = localStorage.getItem('rubber_vault_v2');
        const vault = rawVault ? JSON.parse(rawVault) : {};
        const res = await fetch(`/api/sync/${provider}/push`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ vault }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Sync failed');
        setSyncMessage(`Backed up to ${provider === 'gdrive' ? 'Google Drive' : 'OneDrive'} at ${data.lastSynced}`);
        await refreshServerSyncStatus();
      } catch (err) {
        setSyncMessage(err instanceof Error ? err.message : 'Sync failed');
      } finally {
        setSyncingProvider(null);
      }
      return;
    }

    setTimeout(() => {
      persistSync({
        ...syncState,
        [provider]: {
          ...syncState[provider],
          lastSynced: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      });
      setSyncingProvider(null);
    }, 550);
  };

  const handleRestoreFromCloud = async (provider: SyncProvider) => {
    setSyncingProvider(provider);
    setSyncMessage('');
    try {
      const res = await fetch(`/api/sync/${provider}/pull`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Restore failed');
      if (data.vault && Array.isArray(data.vault.files)) {
        localStorage.setItem('rubber_vault_v2', JSON.stringify(data.vault));
        window.location.reload();
      } else {
        throw new Error('Backup format invalid');
      }
    } catch (err) {
      setSyncMessage(err instanceof Error ? err.message : 'Restore failed');
      setSyncingProvider(null);
    }
  };

  const handleDisconnect = async (provider: SyncProvider) => {
    if (serverOnline) {
      await fetch('/api/sync/disconnect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider }),
      });
      await refreshServerSyncStatus();
    } else {
      persistSync({
        ...syncState,
        [provider]: { connected: false, email: '' },
      });
    }
  };

  const handleSaveOAuthConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!setupProvider) return;
    await fetch('/api/sync/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider: setupProvider,
        clientId: oauthClientId,
        clientSecret: oauthClientSecret,
      }),
    });
    setSetupProvider(null);
    setOauthClientId('');
    setOauthClientSecret('');
    await refreshServerSyncStatus();
  };

  const handleDeleteAllLocal = () => {
    localStorage.removeItem('rubber_vault_v2');
    localStorage.removeItem(AI_CONFIG_KEY);
    localStorage.removeItem(SYNC_CONFIG_KEY);
    window.location.reload();
  };

  const NAV_ITEMS: { id: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'general', label: 'General', icon: Sliders },
    { id: 'ai', label: 'AI Config', icon: Sparkles },
    { id: 'sync', label: 'Cloud Sync', icon: Cloud },
    { id: 'data', label: 'Data & Storage', icon: Database },
  ];

  const inputCls = `w-full px-3 py-2 rounded-xl border text-xs outline-none ${
    isDark
      ? 'bg-white/6 border-white/10 text-zinc-100 focus:border-blue-500/60'
      : 'bg-white border-black/10 text-zinc-900 focus:border-zinc-400'
  }`;

  return createPortal(
    <>
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 backdrop-blur-sm p-4"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          className={`w-full max-w-2xl h-[520px] max-h-[88vh] rounded-2xl border overflow-hidden flex ${
            isDark ? 'glass-panel-dark text-zinc-100' : 'glass-panel-light text-zinc-900'
          }`}
        >
          {/* Left Settings Sidebar */}
          <aside
            className={`w-48 shrink-0 border-r p-3 flex flex-col justify-between ${
              isDark ? 'bg-black/25 border-white/8' : 'bg-white/55 border-black/[0.06]'
            }`}
          >
            <div className="space-y-1">
              <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Settings
              </div>
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium transition-all ${
                      active
                        ? isDark
                          ? 'bg-white/14 text-white shadow-2xs'
                          : 'bg-white text-zinc-900 shadow-[0_1px_4px_rgba(15,23,42,0.08)]'
                        : isDark
                        ? 'text-zinc-400 hover:text-zinc-200 hover:bg-white/6'
                        : 'text-zinc-600 hover:text-zinc-900 hover:bg-black/[0.04]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="px-2.5 py-1.5 text-[10.5px] text-zinc-500">
              Rubber Local-First
            </div>
          </aside>

          {/* Right Main Settings Area */}
          <div className="flex-1 flex flex-col min-w-0">
            {/* Top Bar */}
            <div
              className={`flex items-center justify-between px-6 py-4 border-b shrink-0 ${
                isDark ? 'border-white/8' : 'border-black/[0.06]'
              }`}
            >
              <div>
                <h2 className="text-sm font-semibold">
                  {NAV_ITEMS.find((n) => n.id === tab)?.label}
                </h2>
                <p className="text-[11px] text-zinc-500">
                  {tab === 'general' && 'Theme, grid snapping, and default canvas tools'}
                  {tab === 'ai' && 'Connect your OpenAI-compatible API key or local Ollama'}
                  {tab === 'sync' && 'Back up and sync your workspace to Google Drive or OneDrive'}
                  {tab === 'data' && 'Export backups or clear local browser storage'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className={`p-1.5 rounded-lg text-zinc-500 ${
                  isDark ? 'hover:bg-white/10 hover:text-zinc-200' : 'hover:bg-black/5 hover:text-zinc-900'
                }`}
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto no-scrollbar p-6 space-y-5">
              {tab === 'general' && (
                <>
                  {/* Appearance */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold">Appearance</div>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(['light', 'dark'] as const).map((mode) => {
                        const active = theme === mode;
                        return (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setTheme(mode)}
                            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-medium capitalize transition-all ${
                              active
                                ? isDark
                                  ? 'bg-white text-zinc-900 border-white'
                                  : 'bg-zinc-900 text-white border-zinc-900'
                                : isDark
                                ? 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                                : 'bg-white/75 border-black/[0.08] text-zinc-700 hover:bg-white'
                            }`}
                          >
                            {mode === 'light' ? (
                              <Sun className="w-3.5 h-3.5" />
                            ) : (
                              <Moon className="w-3.5 h-3.5" />
                            )}
                            <span>{mode} Mode</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Snap to 8px Grid */}
                  <div
                    className={`flex items-center justify-between p-3.5 rounded-xl border ${
                      isDark ? 'bg-white/[0.04] border-white/8' : 'bg-white/75 border-black/[0.06]'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-medium">Snap to 8px Grid</div>
                      <div className="text-[11px] text-zinc-500">
                        Align dragged elements cleanly to an 8px grid
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSnapToGrid(!snapToGrid)}
                      className={`w-10 h-5 rounded-full transition-colors relative ${
                        snapToGrid
                          ? isDark
                            ? 'bg-white'
                            : 'bg-zinc-900'
                          : isDark
                          ? 'bg-white/15'
                          : 'bg-zinc-300'
                      }`}
                      aria-label="Toggle snap to grid"
                    >
                      <span
                        className={`absolute top-0.5 w-4 h-4 rounded-full transition-transform ${
                          snapToGrid ? 'translate-x-5' : 'translate-x-0.5'
                        } ${snapToGrid && isDark ? 'bg-zinc-900' : 'bg-white'}`}
                      />
                    </button>
                  </div>

                  {/* Default Connector Type */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold">Default Connector Type</div>
                    <div className="grid grid-cols-3 gap-2">
                      {(['straight', 'zigzag', 'curved'] as ConnectorStyle[]).map((cs) => {
                        const active = connectorStyle === cs;
                        return (
                          <button
                            key={cs}
                            type="button"
                            onClick={() => setConnectorStyle(cs)}
                            className={`py-2 rounded-xl border text-xs font-medium capitalize transition-colors ${
                              active
                                ? isDark
                                  ? 'bg-white text-zinc-900 border-white'
                                  : 'bg-zinc-900 text-white border-zinc-900'
                                : isDark
                                ? 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                                : 'bg-white/75 border-black/[0.08] text-zinc-700 hover:bg-white'
                            }`}
                          >
                            {cs}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {tab === 'ai' && (() => {
                const activeProvider = AI_PROVIDERS.find((p) => p.endpoint === aiConfig.endpoint);
                const modelOptions = activeProvider?.models || [];
                const isKnownModel = modelOptions.includes(aiConfig.model);
                return (
                  <>
                    {/* Provider Presets (Icons + Hover Labels) */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold">AI Provider</span>
                        <span className="text-[11px] text-zinc-500">
                          {activeProvider?.label || 'Custom'}
                        </span>
                      </div>
                      <div className="grid grid-cols-5 gap-2">
                        {AI_PROVIDERS.map((p) => {
                          const active = activeProvider?.id === p.id;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() =>
                                saveAiConfig({
                                  ...aiConfig,
                                  endpoint: p.endpoint,
                                  model: p.models[0],
                                })
                              }
                              title={p.label}
                              aria-label={p.label}
                              className={`group relative h-10 rounded-xl border flex items-center justify-center transition-all ${
                                active
                                  ? isDark
                                    ? 'bg-white text-zinc-900 border-white shadow-xs'
                                    : 'bg-zinc-900 text-white border-zinc-900 shadow-xs'
                                  : isDark
                                  ? 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/12 hover:text-white'
                                  : 'bg-white/75 border-black/[0.08] text-zinc-700 hover:bg-white hover:text-zinc-950'
                              }`}
                            >
                              <ProviderIcon id={p.id} />
                              <span
                                className={`pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute -top-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-md text-[10px] font-medium whitespace-nowrap z-20 shadow ${
                                  isDark
                                    ? 'bg-zinc-800 text-zinc-100 border border-white/10'
                                    : 'bg-zinc-900 text-white'
                                }`}
                              >
                                {p.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Model Selector */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-medium text-zinc-500">Model</label>
                      {modelOptions.length > 0 ? (
                        <select
                          value={isKnownModel ? aiConfig.model : modelOptions[0]}
                          onChange={(e) => saveAiConfig({ ...aiConfig, model: e.target.value })}
                          className={inputCls}
                          aria-label="Select AI Model"
                        >
                          {modelOptions.map((m) => (
                            <option key={m} value={m} className={isDark ? 'bg-zinc-900 text-zinc-100' : 'bg-white text-zinc-900'}>
                              {m}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={aiConfig.model}
                          onChange={(e) => saveAiConfig({ ...aiConfig, model: e.target.value })}
                          placeholder="Enter model ID..."
                          className={inputCls}
                        />
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-medium text-zinc-500">API Endpoint</label>
                      <input
                        type="text"
                        value={aiConfig.endpoint}
                        onChange={(e) => saveAiConfig({ ...aiConfig, endpoint: e.target.value })}
                        className={inputCls}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-medium text-zinc-500">API Key (stored locally)</label>
                      <div className="relative">
                        <input
                          type={showKey ? 'text' : 'password'}
                          value={aiConfig.apiKey}
                          onChange={(e) => saveAiConfig({ ...aiConfig, apiKey: e.target.value })}
                          placeholder="sk-..."
                          className={`${inputCls} pr-9`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowKey((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200"
                          title={showKey ? 'Hide key' : 'Show key'}
                        >
                          {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    {aiSaved && (
                      <div className="flex items-center gap-1.5 text-[11px] text-emerald-500 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>AI configuration saved</span>
                      </div>
                    )}
                  </>
                );
              })()}

              {tab === 'sync' && (
                <div className="space-y-3">
                  <div
                    className={`px-3 py-2 rounded-xl border text-[11px] flex items-center justify-between ${
                      isDark ? 'bg-white/[0.03] border-white/8' : 'bg-white/70 border-black/[0.06]'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          serverOnline ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                      />
                      <span>
                        {serverOnline
                          ? 'Sync server online (localhost:8787)'
                          : 'Sync server offline — run npm run sync-server for live OAuth'}
                      </span>
                    </span>
                  </div>

                  {syncMessage && (
                    <div className="text-[11px] px-3 py-1.5 rounded-lg bg-blue-500/10 text-blue-400">
                      {syncMessage}
                    </div>
                  )}

                  {(
                    [
                      {
                        id: 'gdrive' as const,
                        name: 'Google Drive',
                        desc: 'Sync .rubber.json backups and diagrams to Drive',
                        color: '#3b82f6',
                      },
                      {
                        id: 'onedrive' as const,
                        name: 'Microsoft OneDrive',
                        desc: 'Keep documents & canvases synced with OneDrive',
                        color: '#0ea5e9',
                      },
                    ] as const
                  ).map((p) => {
                    const st = syncState[p.id];
                    const isSyncing = syncingProvider === p.id;
                    const configured = serverConfigured[p.id];
                    return (
                      <div
                        key={p.id}
                        className={`p-4 rounded-2xl border space-y-3 ${
                          isDark ? 'bg-white/[0.04] border-white/8' : 'bg-white/80 border-black/[0.06]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                              style={{ backgroundColor: `${p.color}1f`, color: p.color }}
                            >
                              <Cloud className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold flex items-center gap-2">
                                <span>{p.name}</span>
                                {st.connected && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 font-medium">
                                    Connected
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-zinc-500 truncate">
                                {st.connected
                                  ? `${st.email}${st.lastSynced ? ` · Synced ${st.lastSynced}` : ''}`
                                  : p.desc}
                              </div>
                            </div>
                          </div>

                          {st.connected ? (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => void handleSyncNow(p.id)}
                                disabled={isSyncing}
                                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-medium ${
                                  isDark
                                    ? 'bg-white/6 border-white/10 hover:bg-white/12'
                                    : 'bg-white border-black/[0.08] hover:bg-zinc-50'
                                }`}
                              >
                                <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                                <span>{isSyncing ? 'Syncing' : 'Push'}</span>
                              </button>
                              {serverOnline && (
                                <button
                                  type="button"
                                  onClick={() => void handleRestoreFromCloud(p.id)}
                                  disabled={isSyncing}
                                  className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-medium ${
                                    isDark
                                      ? 'bg-white/6 border-white/10 hover:bg-white/12'
                                      : 'bg-white border-black/[0.08] hover:bg-zinc-50'
                                  }`}
                                >
                                  Restore
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => void handleDisconnect(p.id)}
                                className="px-2 py-1.5 rounded-xl text-[11px] font-medium text-red-500 hover:bg-red-500/10"
                              >
                                Disconnect
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 shrink-0">
                              {serverOnline && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSetupProvider((cur) => (cur === p.id ? null : p.id))
                                  }
                                  className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-medium ${
                                    isDark
                                      ? 'bg-white/6 border-white/10 hover:bg-white/12'
                                      : 'bg-white border-black/[0.08] hover:bg-zinc-50'
                                  }`}
                                >
                                  {configured ? 'Edit OAuth' : 'Configure'}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  if (serverOnline && configured) {
                                    window.open(
                                      `/api/sync/${p.id}/auth`,
                                      `rubber_${p.id}_oauth`,
                                      'width=520,height=640'
                                    );
                                  } else if (serverOnline && !configured) {
                                    setSetupProvider(p.id);
                                  } else {
                                    setAuthProvider(p.id);
                                  }
                                }}
                                className={`px-3 py-1.5 rounded-xl text-xs font-medium shrink-0 transition-colors ${
                                  isDark
                                    ? 'bg-white text-zinc-900 hover:bg-zinc-200'
                                    : 'bg-zinc-900 text-white hover:bg-zinc-800'
                                }`}
                              >
                                Connect
                              </button>
                            </div>
                          )}
                        </div>

                        {serverOnline && setupProvider === p.id && (
                          <form
                            onSubmit={(e) => void handleSaveOAuthConfig(e)}
                            className="pt-3 border-t border-black/[0.06] dark:border-white/8 space-y-2"
                          >
                            <div className="text-[11px] text-zinc-500">
                              Callback URI: <code className="text-[10px]">http://localhost:5173/api/sync/{p.id}/callback</code>
                            </div>
                            <input
                              type="text"
                              value={oauthClientId}
                              onChange={(e) => setOauthClientId(e.target.value)}
                              placeholder={`${p.name} OAuth Client ID`}
                              className={inputCls}
                              required
                            />
                            <input
                              type="password"
                              value={oauthClientSecret}
                              onChange={(e) => setOauthClientSecret(e.target.value)}
                              placeholder={`${p.name} OAuth Client Secret`}
                              className={inputCls}
                              required
                            />
                            <div className="flex justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSetupProvider(null)}
                                className="px-2.5 py-1 rounded-lg text-[11px] text-zinc-500"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                className={`px-3 py-1 rounded-lg text-[11px] font-medium ${
                                  isDark ? 'bg-white text-zinc-900' : 'bg-zinc-900 text-white'
                                }`}
                              >
                                Save OAuth Credentials
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {tab === 'data' && (
                <div className="space-y-4">
                  {/* Backup Card */}
                  <div
                    className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                      isDark ? 'bg-white/[0.04] border-white/8' : 'bg-white/80 border-black/[0.06]'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold">Workspace Backup</div>
                      <div className="text-[11px] text-zinc-500">
                        {filesCount} {filesCount === 1 ? 'document' : 'documents'} · {foldersCount} folders stored locally
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        setExportOpen(true);
                      }}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium ${
                        isDark
                          ? 'bg-white text-zinc-900 hover:bg-zinc-200'
                          : 'bg-zinc-900 text-white hover:bg-zinc-800'
                      }`}
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export</span>
                    </button>
                  </div>

                  {/* Danger Zone */}
                  <div className="p-4 rounded-2xl border border-red-500/30 bg-red-500/[0.05] space-y-3">
                    <div className="text-xs font-semibold text-red-500">Delete Data</div>
                    <p className="text-[11px] text-zinc-500">
                      Create a fresh blank document or wipe all locally saved Rubber documents, folders, AI keys, and sync connections.
                    </p>

                    {confirmDelete === 'none' ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDelete('workspace')}
                          className="px-3 py-1.5 rounded-xl border border-red-500/30 text-xs font-medium text-red-500 hover:bg-red-500/10"
                        >
                          Reset Active Workspace
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete('all')}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-medium"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete All Local Data</span>
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-xs font-medium text-red-500">
                          {confirmDelete === 'all'
                            ? 'Wipe all documents, folders & settings?'
                            : 'Reset current document & canvas?'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setConfirmDelete('none')}
                            className="px-2.5 py-1 rounded-lg text-xs text-zinc-500 hover:bg-black/10"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (confirmDelete === 'all') {
                                handleDeleteAllLocal();
                              } else {
                                resetWorkspace();
                                setConfirmDelete('none');
                                onClose();
                              }
                            }}
                            className="px-3 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold"
                          >
                            Confirm
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Login / Sign up modal for Cloud Sync */}
      <AuthModal
        open={authProvider !== null}
        provider={authProvider || 'gdrive'}
        isDark={isDark}
        onClose={() => setAuthProvider(null)}
        onSuccess={(email) => {
          if (!authProvider) return;
          persistSync({
            ...syncState,
            [authProvider]: {
              connected: true,
              email,
              lastSynced: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            },
          });
          setAuthProvider(null);
        }}
      />
    </>,
    document.body
  );
}
