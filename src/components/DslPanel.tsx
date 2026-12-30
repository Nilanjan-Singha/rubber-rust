import { useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { ChevronDown, Cloud, Copy, Database, GitBranch, Layers, Play, Sparkles, Workflow, X } from 'lucide-react';
import { useRubberStore } from '../store/useRubberStore';
import { compileDslToElements } from '../dsl/layout';

const TEMPLATES: {
  id: string;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  code: string;
}[] = [
  {
    id: 'cloud',
    label: 'Cloud Architecture',
    subtitle: 'Client, CDN, API, Postgres & Redis',
    icon: Cloud,
    code: `title Cloud Architecture

Client [icon: monitor, color: blue] > CDN [icon: aws-cloudfront, color: purple]: HTTPS
CDN > API Gateway [icon: aws-api-gateway, color: blue]: Route
API Gateway > Auth [icon: aws-cognito, color: green]: Verify
API Gateway > Postgres [icon: postgresql, color: orange]: Read/Write
API Gateway --> Redis [icon: redis, color: red]: Cache`,
  },
  {
    id: 'flowchart',
    label: 'Auth Flow',
    subtitle: 'Login form, token check & branches',
    icon: GitBranch,
    code: `title Auth Flow

Start [shape: oval, color: green] > Login Form [color: blue]
Login Form > Valid Token? [shape: diamond, color: yellow]
Valid Token? > Dashboard [color: green]: Yes
Valid Token? --> Error Page [color: red]: No`,
  },
  {
    id: 'microservices',
    label: 'Microservices',
    subtitle: 'Ingress, pods, Kafka & analytics',
    icon: Layers,
    code: `title Microservices

Gateway [icon: k8s-ingress, color: blue] > Orders [icon: k8s-pod, color: purple]: HTTP
Orders > Payments [icon: aws-lambda, color: orange]: Charge
Orders > Events [icon: apachekafka, color: green]: Publish
Events --> Analytics [icon: google-cloud, color: blue]: Stream`,
  },
  {
    id: 'cicd',
    label: 'CI/CD Pipeline',
    subtitle: 'GitHub push to Docker & K8s deploy',
    icon: Workflow,
    code: `title CI/CD Pipeline

GitHub [icon: github, color: gray] > CI Runner [icon: githubactions, color: blue]: Push
CI Runner > Registry [icon: docker, color: blue]: Build Image
Registry > Cluster [icon: k8s, color: purple]: Deploy
Cluster --> Alerts [icon: datadog, color: purple]: Metrics`,
  },
  {
    id: 'rag',
    label: 'RAG / AI App',
    subtitle: 'Prompt, embeddings, vector DB & LLM',
    icon: Sparkles,
    code: `title RAG AI Architecture

User [icon: user, color: blue] > API [icon: server, color: purple]: Prompt
API > Vector DB [icon: database, color: green]: Search
Vector DB --> API: Context
API > LLM [icon: cpu, color: orange]: Generate`,
  },
  {
    id: 'data',
    label: 'Data Pipeline',
    subtitle: 'Ingest, queue, warehouse & BI',
    icon: Database,
    code: `title Data Pipeline

App [icon: monitor, color: blue] > Stream [icon: aws-kinesis, color: orange]: Events
Stream > ETL [icon: aws-glue, color: purple]: Transform
ETL > Warehouse [icon: aws-redshift, color: blue]: Load
Warehouse --> Dashboard [icon: chart, color: green]: Query`,
  },
  {
    id: 'erm',
    label: 'ERM Schema',
    subtitle: 'Database tables with PK/FK & 1:N',
    icon: Database,
    code: `title E-Commerce ERM

table users [icon: user, color: zinc] {
  id: string [PK]
  email: string [UQ]
  displayName: string
}

table orders [icon: calendar, color: zinc] {
  id: string [PK]
  userId: string [FK]
  totalCents: number
  status: string
}

table order_items [icon: tag, color: zinc] {
  id: string [PK]
  orderId: string [FK]
  sku: string
  qty: number
}

users - orders: 1:n
orders - order_items: 1:n`,
  },
];

export function DslPanel() {
  const isDslOpen = useRubberStore((s) => s.isDslOpen);
  const setDslOpen = useRubberStore((s) => s.setDslOpen);
  const dslDiagrams = useRubberStore((s) => s.file.dslDiagrams);
  const updateDslCode = useRubberStore((s) => s.updateDslCode);
  const elements = useRubberStore((s) => s.file.elements);
  const setElements = useRubberStore((s) => s.setElements);
  const setViewport = useRubberStore((s) => s.setViewport);
  const theme = useRubberStore((s) => s.theme);
  const isDark = theme === 'dark';

  const [error, setError] = useState<string | null>(null);
  const [isCompiling, setIsCompiling] = useState(false);
  const [copied, setCopied] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [showAllTemplates, setShowAllTemplates] = useState(false);

  if (!isDslOpen) return null;

  const activeDsl = dslDiagrams[0] || {
    id: 'dsl-1',
    title: 'Diagram',
    code: TEMPLATES[0].code,
  };

  const handleCompile = async () => {
    setIsCompiling(true);
    setError(null);
    try {
      const { figureId, elements: generated } = await compileDslToElements(
        activeDsl.code,
        80,
        490,
        activeDsl.figureId || 'fig-dsl-1'
      );
      const kept = elements.filter((el) => el.dslGroupId !== figureId);
      setElements([...kept, ...generated], true);
      setViewport({ x: 40, y: -220, zoom: 0.85 });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to layout diagram');
    } finally {
      setIsCompiling(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeDsl.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          e.preventDefault();
          void handleCompile();
        }
      }}
      className={`fixed top-14 right-3 bottom-3 w-[360px] max-w-[calc(100%-24px)] z-40 flex flex-col rounded-2xl border overflow-hidden ${
        isDark
          ? 'glass-panel-dark text-zinc-100'
          : 'glass-panel-light text-zinc-900'
      }`}
    >
      {/* Minimal Header (matching IconPickerModal) */}
      <div
        className={`flex items-center justify-between px-3.5 py-3 border-b shrink-0 ${
          isDark ? 'border-zinc-800/80' : 'border-zinc-200'
        }`}
      >
        <span className="text-sm font-semibold">Diagram as Code</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleCopy}
            className={`p-1 rounded transition-colors ${
              isDark
                ? 'text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200'
                : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900'
            }`}
            title={copied ? 'Copied!' : 'Copy DSL'}
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDslOpen(false)}
            className={`p-1 rounded transition-colors ${
              isDark
                ? 'text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200'
                : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900'
            }`}
            title="Close"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden p-3 gap-3">
        {/* Collapsible Templates Dropdown Card */}
        <div className="shrink-0 relative">
          <button
            type="button"
            onClick={() => setTemplatesOpen((v) => !v)}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-xs font-semibold transition-colors ${
              isDark
                ? 'bg-[#18181b] border-zinc-800/90 hover:border-zinc-600 text-zinc-200'
                : 'bg-zinc-50 border-zinc-200 hover:border-zinc-400 text-zinc-800'
            }`}
          >
            <span>Templates</span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-zinc-400 transition-transform ${
                templatesOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {templatesOpen && (
            <div
              className={`mt-1.5 space-y-1 p-1 rounded-lg border shadow-xl max-h-56 overflow-y-auto no-scrollbar ${
                isDark
                  ? 'bg-[#18181b] border-zinc-800'
                  : 'bg-white border-zinc-200'
              }`}
            >
              {(showAllTemplates ? TEMPLATES : TEMPLATES.slice(0, 3)).map((tpl) => {
                const Icon = tpl.icon;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      updateDslCode(activeDsl.id, tpl.code);
                      setTemplatesOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-md text-left transition-colors ${
                      isDark ? 'hover:bg-zinc-800/80' : 'hover:bg-zinc-100'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${isDark ? 'text-zinc-300' : 'text-zinc-600'}`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{tpl.label}</div>
                      <div className="text-[10px] text-zinc-500 truncate">{tpl.subtitle}</div>
                    </div>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setShowAllTemplates((v) => !v)}
                className={`w-full text-center px-2.5 py-1.5 rounded-md text-[11px] font-medium border-t mt-1 transition-colors ${
                  isDark
                    ? 'border-zinc-800 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50'
                    : 'border-zinc-200 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100'
                }`}
              >
                {showAllTemplates ? 'Show fewer templates' : 'Browse more templates'}
              </button>
            </div>
          )}
        </div>

        {/* Code Editor Card */}
        <div
          className={`flex-1 min-h-0 flex flex-col rounded-lg border overflow-hidden ${
            isDark ? 'bg-[#18181b] border-zinc-800/90' : 'bg-zinc-50 border-zinc-200'
          }`}
        >
          <div className="dsl-editor flex-1 overflow-auto no-scrollbar text-xs">
            <CodeMirror
              value={activeDsl.code}
              height="100%"
              theme={isDark ? 'dark' : 'light'}
              onChange={(val) => updateDslCode(activeDsl.id, val)}
              className="h-full"
            />
          </div>
          <div
            className={`px-3 py-1.5 border-t text-[10px] font-mono truncate shrink-0 ${
              isDark ? 'border-zinc-800/80 text-zinc-500' : 'border-zinc-200 text-zinc-500'
            }`}
          >
            Node [icon: docker, color: blue] &gt; DB: label
          </div>
        </div>
      </div>

      {error && (
        <div className="px-3.5 py-2 text-xs bg-red-500/15 text-red-400 border-t border-red-500/30">
          {error}
        </div>
      )}

      {/* Clean shadcn Footer */}
      <div
        className={`px-3.5 py-2.5 border-t flex items-center justify-between shrink-0 ${
          isDark ? 'border-zinc-800/80' : 'border-zinc-200'
        }`}
      >
        <span className="text-[10px] text-zinc-500 font-mono">
          {activeDsl.code.split('\n').filter((l) => l.trim()).length} lines · Ctrl+↵
        </span>
        <button
          type="button"
          onClick={handleCompile}
          disabled={isCompiling}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 ${
            isDark
              ? 'bg-zinc-100 text-zinc-950 hover:bg-white'
              : 'bg-zinc-900 text-white hover:bg-zinc-800'
          }`}
        >
          <Play className="w-3 h-3 fill-current" />
          <span>{isCompiling ? 'Rendering...' : 'Render'}</span>
        </button>
      </div>
    </div>
  );
}
