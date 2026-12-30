import { useEffect, useRef, useState } from 'react';
import { ArrowUp, ChevronRight, Code2, GitBranch, Layers, Settings, Sparkles, X } from 'lucide-react';
import { useRubberStore } from '../store/useRubberStore';
import { RubberLogo } from './RubberLogo';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  dsl?: string;
}

const STARTER_PROMPTS = [
  {
    title: 'Design a microservices app',
    subtitle: 'Ingress, services, queue & DB',
    icon: Layers,
  },
  {
    title: 'Draw a JWT auth flow',
    subtitle: 'Login, token verify & refresh',
    icon: GitBranch,
  },
  {
    title: 'Sketch a RAG AI pipeline',
    subtitle: 'Embeddings, vector DB & LLM',
    icon: Sparkles,
  },
];

const AI_CONFIG_KEY = 'rubber_ai_config_v1';

interface AiConfig {
  endpoint: string;
  model: string;
  apiKey: string;
}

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

function extractDslBlock(text: string): string | undefined {
  const m = text.match(/```(?:dsl|rubber|eraser|text)?\s*\n([\s\S]*?)```/i);
  return m ? m[1].trim() : undefined;
}

export function AiChatPanel() {
  const isOpen = useRubberStore((s) => s.isAiChatOpen);
  const setOpen = useRubberStore((s) => s.setAiChatOpen);
  const setDslOpen = useRubberStore((s) => s.setDslOpen);
  const updateDslCode = useRubberStore((s) => s.updateDslCode);
  const dslId = useRubberStore((s) => s.file.dslDiagrams[0]?.id || 'dsl-1');
  const theme = useRubberStore((s) => s.theme);
  const isDark = theme === 'dark';

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [config, setConfig] = useState<AiConfig>(loadAiConfig);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onConfigUpdated = () => setConfig(loadAiConfig());
    window.addEventListener('rubber-ai-config-updated', onConfigUpdated);
    return () => window.removeEventListener('rubber-ai-config-updated', onConfigUpdated);
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, isLoading]);

  if (!isOpen) return null;

  const saveConfig = (next: AiConfig) => {
    setConfig(next);
    try {
      localStorage.setItem(AI_CONFIG_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const sendMessage = async (textToSend?: string) => {
    const prompt = (textToSend ?? input).trim();
    if (!prompt || isLoading) return;
    setInput('');

    const userMsg: ChatMessage = {
      id: `m-${Date.now()}`,
      role: 'user',
      content: prompt,
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    const activeConfig = loadAiConfig();
    if (!activeConfig.apiKey && !activeConfig.endpoint.includes('localhost')) {
      setTimeout(() => {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            content:
              'Add an API key (or point the endpoint to local Ollama) using the gear icon above to get live AI responses. Here is a quick starter diagram you can send straight to DSL:',
            dsl: `title ${prompt.slice(0, 32)}\n\nClient [icon: monitor, color: blue] > API [icon: server, color: purple]: Request\nAPI > Auth [icon: shield, color: green]: Verify\nAPI > DB [icon: postgresql, color: orange]: Query`,
          },
        ]);
        setIsLoading(false);
      }, 280);
      return;
    }

    try {
      const res = await fetch(activeConfig.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(activeConfig.apiKey ? { Authorization: `Bearer ${activeConfig.apiKey}` } : {}),
        },
        body: JSON.stringify({
          model: activeConfig.model,
          messages: [
            {
              role: 'system',
              content:
                'You are Rubber AI, an architecture assistant. Keep answers concise. When generating diagrams, wrap Rubber DSL inside a ```dsl code block using `Node [icon: slug, color: blue] > Target: label` syntax.',
            },
            ...messages.map((m) => ({ role: m.role, content: m.content })),
            { role: 'user', content: prompt },
          ],
        }),
      });
      const data = await res.json();
      const reply =
        data?.choices?.[0]?.message?.content ||
        data?.error?.message ||
        'No response returned.';
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: reply,
          dsl: extractDslBlock(reply),
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: err instanceof Error ? err.message : 'Request failed.',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className={`fixed top-14 right-3 bottom-3 w-[360px] max-w-[calc(100%-24px)] z-40 flex flex-col rounded-2xl border overflow-hidden ${
        isDark
          ? 'glass-panel-dark text-zinc-100'
          : 'glass-panel-light text-zinc-900'
      }`}
    >
      {/* Header (matching IconPickerModal & DslPanel) */}
      <div
        className={`flex items-center justify-between px-3.5 py-3 border-b shrink-0 ${
          isDark ? 'border-zinc-800/80' : 'border-zinc-200'
        }`}
      >
        <div className="flex items-center gap-2">
          <RubberLogo bare className="w-4 h-4" />
          <span className="text-sm font-semibold">Rubber AI</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShowSettings((v) => !v)}
            className={`p-1 rounded transition-colors ${
              showSettings
                ? 'bg-zinc-800 text-zinc-100'
                : 'text-zinc-500 hover:bg-zinc-800/60 hover:text-zinc-200'
            }`}
            title="AI Settings (BYOK / Ollama)"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1 rounded text-zinc-500 hover:bg-zinc-800/60 hover:text-zinc-200 transition-colors"
            title="Close"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Optional BYOK Settings Strip */}
      {showSettings && (
        <div
          className={`p-3 border-b space-y-2 text-xs shrink-0 ${
            isDark ? 'border-zinc-800/80 bg-[#18181b]' : 'border-zinc-200 bg-zinc-50'
          }`}
        >
          <input
            type="text"
            value={config.endpoint}
            onChange={(e) => saveConfig({ ...config, endpoint: e.target.value })}
            placeholder="Endpoint URL (OpenAI-compatible / Ollama)"
            className={`w-full px-2.5 py-1.5 rounded-md border text-[11px] outline-none ${
              isDark
                ? 'bg-[#141416] border-zinc-800 text-zinc-200'
                : 'bg-white border-zinc-300 text-zinc-900'
            }`}
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={config.model}
              onChange={(e) => saveConfig({ ...config, model: e.target.value })}
              placeholder="Model"
              className={`w-28 px-2.5 py-1.5 rounded-md border text-[11px] outline-none ${
                isDark
                  ? 'bg-[#141416] border-zinc-800 text-zinc-200'
                  : 'bg-white border-zinc-300 text-zinc-900'
              }`}
            />
            <input
              type="password"
              value={config.apiKey}
              onChange={(e) => saveConfig({ ...config, apiKey: e.target.value })}
              placeholder="API Key (stored locally)"
              className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-md border text-[11px] outline-none ${
                isDark
                  ? 'bg-[#141416] border-zinc-800 text-zinc-200'
                  : 'bg-white border-zinc-300 text-zinc-900'
              }`}
            />
          </div>
        </div>
      )}

      {/* Messages */}
      <div ref={listRef} className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-3">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col justify-between py-4 px-0.5">
            <div className="flex flex-col items-center text-center pt-6 pb-4">
              <div className="mb-3 flex items-center justify-center">
                <RubberLogo bare className="w-10 h-10" />
              </div>
              <div className="text-sm font-semibold">Ask Rubber AI</div>
              <p className="text-xs text-zinc-500 mt-1 max-w-60 leading-relaxed">
                Generate architecture diagrams, flows, or refine your technical specs.
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 px-0.5">
                Quick Prompts
              </div>
              {STARTER_PROMPTS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => void sendMessage(item.title)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg border text-left transition-colors ${
                      isDark
                        ? 'bg-[#18181b] border-zinc-800/90 hover:border-zinc-600'
                        : 'bg-zinc-50 border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isDark ? 'text-zinc-300' : 'text-zinc-600'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{item.title}</div>
                        <div className="text-[10px] text-zinc-500 truncate">{item.subtitle}</div>
                      </div>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-lg px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'ml-8 bg-blue-600 text-white'
                  : isDark
                  ? 'mr-4 bg-[#18181b] border border-zinc-800/90 text-zinc-200'
                  : 'mr-4 bg-zinc-100 border border-zinc-200 text-zinc-800'
              }`}
            >
              {msg.content}
              {msg.dsl && (
                <button
                  type="button"
                  onClick={() => {
                    updateDslCode(dslId, msg.dsl!);
                    setDslOpen(true);
                  }}
                  className="mt-2 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-600/20 border border-blue-500/30 text-blue-400 hover:bg-blue-600/30 text-[11px] font-medium"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>Open in DSL</span>
                </button>
              )}
            </div>
          ))
        )}
        {isLoading && (
          <div className="text-[11px] text-zinc-500 px-2">Thinking...</div>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage();
        }}
        className={`p-3 border-t shrink-0 ${
          isDark ? 'border-zinc-800/80' : 'border-zinc-200'
        }`}
      >
        <div
          className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 ${
            isDark ? 'bg-[#18181b] border-zinc-800' : 'bg-zinc-50 border-zinc-200'
          }`}
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask AI or describe a diagram..."
            className="flex-1 bg-transparent text-xs outline-none placeholder:text-zinc-500"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors disabled:opacity-40 ${
              isDark
                ? 'bg-zinc-100 text-zinc-950 hover:bg-white'
                : 'bg-zinc-900 text-white hover:bg-zinc-800'
            }`}
            title="Send"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
}
