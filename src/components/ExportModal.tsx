import { FileCode2, FileJson, FileText, Image as ImageIcon, X } from 'lucide-react';
import { buildFullSvg, renderHighDpiPngBlob } from '../canvas/exportCanvas';
import {
  exportNativeBinaryFile,
  exportNativeTextFile,
  isTauriDesktop,
} from '../utils/tauriBridge';
import { useRubberStore } from '../store/useRubberStore';

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function htmlToSimpleMarkdown(html: string): string {
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  const lines: string[] = [];
  tmp.childNodes.forEach((node) => {
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();
    if (tag === 'h1') lines.push(`# ${el.textContent}\n`);
    else if (tag === 'h2') lines.push(`## ${el.textContent}\n`);
    else if (tag === 'h3') lines.push(`### ${el.textContent}\n`);
    else if (tag === 'p') lines.push(`${el.textContent}\n`);
    else if (tag === 'ul') {
      el.querySelectorAll('li').forEach((li) => lines.push(`- ${li.textContent}`));
      lines.push('');
    } else if (tag === 'ol') {
      el.querySelectorAll('li').forEach((li, i) => lines.push(`${i + 1}. ${li.textContent}`));
      lines.push('');
    } else if (tag === 'pre') {
      lines.push(`\`\`\`\n${el.textContent}\n\`\`\`\n`);
    } else if (el.getAttribute('data-type') === 'figure-embed') {
      lines.push(`<!-- Embedded Figure: ${el.getAttribute('data-figure-id')} -->\n`);
    }
  });
  return lines.join('\n');
}

export function ExportModal() {
  const isOpen = useRubberStore((s) => s.isExportOpen);
  const setOpen = useRubberStore((s) => s.setExportOpen);
  const file = useRubberStore((s) => s.file);
  const theme = useRubberStore((s) => s.theme);

  if (!isOpen) return null;

  const slug = file.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'rubber-workspace';

  const exportJson = async () => {
    const content = JSON.stringify(file, null, 2);
    if (isTauriDesktop()) {
      await exportNativeTextFile(`${slug}.rubber.json`, content);
    } else {
      downloadBlob(new Blob([content], { type: 'application/json' }), `${slug}.rubber.json`);
    }
    setOpen(false);
  };

  const exportMarkdown = async () => {
    const md = htmlToSimpleMarkdown(file.documentHtml);
    if (isTauriDesktop()) {
      await exportNativeTextFile(`${slug}.md`, md);
    } else {
      downloadBlob(new Blob([md], { type: 'text/markdown' }), `${slug}.md`);
    }
    setOpen(false);
  };

  const exportSvg = async () => {
    const svg = await buildFullSvg(file.elements, theme === 'dark');
    if (isTauriDesktop()) {
      await exportNativeTextFile(`${slug}.svg`, svg);
    } else {
      downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), `${slug}.svg`);
    }
    setOpen(false);
  };

  const exportPng = async () => {
    const blob = await renderHighDpiPngBlob(file.elements, theme === 'dark');
    if (blob) {
      if (isTauriDesktop()) {
        const buf = await blob.arrayBuffer();
        await exportNativeBinaryFile(`${slug}.png`, new Uint8Array(buf));
      } else {
        downloadBlob(blob, `${slug}.png`);
      }
    }
    setOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 backdrop-blur-xs"
      onClick={() => setOpen(false)}
    >
      <div
        className={`w-96 rounded-xl border p-4 shadow-2xl ${
          theme === 'dark'
            ? 'bg-[#18181b] border-zinc-800 text-zinc-100'
            : 'bg-white border-zinc-200 text-zinc-900'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold">Export Workspace</h3>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1 rounded hover:bg-zinc-800 text-zinc-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="space-y-2">
          <button
            type="button"
            onClick={exportPng}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg border border-zinc-800 hover:bg-zinc-800/60 text-left text-xs"
          >
            <ImageIcon className="w-4 h-4 text-blue-400" />
            <div>
              <div className="font-medium">Canvas as PNG</div>
              <div className="text-zinc-500">Current canvas viewport snapshot</div>
            </div>
          </button>
          <button
            type="button"
            onClick={exportSvg}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg border border-zinc-800 hover:bg-zinc-800/60 text-left text-xs"
          >
            <FileCode2 className="w-4 h-4 text-purple-400" />
            <div>
              <div className="font-medium">Canvas as SVG</div>
              <div className="text-zinc-500">Scalable vector diagram</div>
            </div>
          </button>
          <button
            type="button"
            onClick={exportMarkdown}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg border border-zinc-800 hover:bg-zinc-800/60 text-left text-xs"
          >
            <FileText className="w-4 h-4 text-emerald-400" />
            <div>
              <div className="font-medium">Document as Markdown (.md)</div>
              <div className="text-zinc-500">Portable Markdown spec</div>
            </div>
          </button>
          <button
            type="button"
            onClick={exportJson}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg border border-zinc-800 hover:bg-zinc-800/60 text-left text-xs"
          >
            <FileJson className="w-4 h-4 text-amber-400" />
            <div>
              <div className="font-medium">Full Workspace (.rubber.json)</div>
              <div className="text-zinc-500">Document + Canvas + DSL bundle</div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
