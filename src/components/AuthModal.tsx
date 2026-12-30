import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Cloud, Lock, Mail, User, X } from 'lucide-react';

export type SyncProvider = 'onedrive' | 'gdrive';

interface AuthModalProps {
  open: boolean;
  provider: SyncProvider;
  isDark: boolean;
  onClose: () => void;
  onSuccess: (accountEmail: string) => void;
}

export function AuthModal({
  open,
  provider,
  isDark,
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const providerLabel = provider === 'gdrive' ? 'Google Drive' : 'Microsoft OneDrive';
  const providerColor = provider === 'gdrive' ? '#3b82f6' : '#0ea5e9';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }
    if (mode === 'signup' && !name.trim()) {
      setError('Please enter your name.');
      return;
    }
    setError('');
    onSuccess(trimmedEmail);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full max-w-sm rounded-2xl border p-5 space-y-4 ${
          isDark ? 'glass-panel-dark text-zinc-100' : 'glass-panel-light text-zinc-900'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: `${providerColor}1f`, color: providerColor }}
            >
              <Cloud className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold">
                {mode === 'login' ? `Sign in to ${providerLabel}` : `Create ${providerLabel} Sync`}
              </h3>
              <p className="text-[11px] text-zinc-500">
                Connect your account to back up & sync Rubber files
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-black/10"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Log in / Sign up Toggle */}
        <div
          className={`grid grid-cols-2 p-0.5 rounded-xl border text-xs font-medium ${
            isDark ? 'bg-white/5 border-white/10' : 'bg-black/[0.04] border-black/[0.06]'
          }`}
        >
          {(['login', 'signup'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setError('');
              }}
              className={`py-1.5 rounded-[10px] transition-all ${
                mode === m
                  ? isDark
                    ? 'bg-white/14 text-white shadow-xs'
                    : 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-500'
              }`}
            >
              {m === 'login' ? 'Log in' : 'Sign up'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'signup' && (
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-zinc-500">Full Name</label>
              <div
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs ${
                  isDark ? 'bg-white/6 border-white/10' : 'bg-white border-black/10'
                }`}
              >
                <User className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="flex-1 bg-transparent outline-none"
                />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-zinc-500">Email</label>
            <div
              className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs ${
                isDark ? 'bg-white/6 border-white/10' : 'bg-white border-black/10'
              }`}
            >
              <Mail className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <input
                autoFocus
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={provider === 'gdrive' ? 'you@gmail.com' : 'you@outlook.com'}
                className="flex-1 bg-transparent outline-none"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-zinc-500">Password</label>
            <div
              className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs ${
                isDark ? 'bg-white/6 border-white/10' : 'bg-white border-black/10'
              }`}
            >
              <Lock className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="flex-1 bg-transparent outline-none"
              />
            </div>
          </div>

          {error && <div className="text-[11px] text-red-500">{error}</div>}

          <button
            type="submit"
            className={`w-full py-2 rounded-xl text-xs font-semibold transition-colors ${
              isDark
                ? 'bg-white text-zinc-900 hover:bg-zinc-200'
                : 'bg-zinc-900 text-white hover:bg-zinc-800'
            }`}
          >
            {mode === 'login' ? `Connect ${providerLabel}` : `Sign up & Connect ${providerLabel}`}
          </button>
        </form>

        <p className="text-[10.5px] text-center text-zinc-500 leading-relaxed">
          Session is stored locally in your browser. Wire OAuth credentials in production for live cloud sync.
        </p>
      </div>
    </div>,
    document.body
  );
}
