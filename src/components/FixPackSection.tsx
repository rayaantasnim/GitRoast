import { useState } from 'react';
import { Code2, Copy, Download, Eye, FileText, Wrench } from 'lucide-react';
import { MarkdownPreview } from './MarkdownPreview.tsx';
import type { FixPackFiles } from '../types.ts';

interface FixPackSectionProps {
  repoTitle: string;
  fixPack: FixPackFiles;
}

type FixFileKey = keyof FixPackFiles;

const FIX_TABS: Array<{ key: FixFileKey; filename: string; description: string }> = [
  {
    key: 'readmeMd',
    filename: 'README.md',
    description: 'Badges, overview, stack & quickstart',
  },
  {
    key: 'claudeMd',
    filename: 'CLAUDE.md',
    description: 'AI agent rules, conventions & folder map',
  },
  {
    key: 'architectureMd',
    filename: 'ARCHITECTURE.md',
    description: 'System overview, data flow & diagram',
  },
  {
    key: 'contributingMd',
    filename: 'CONTRIBUTING.md',
    description: 'PR workflow, branches & code standards',
  },
];

export function FixPackSection({ repoTitle, fixPack }: FixPackSectionProps) {
  const [activeTab, setActiveTab] = useState<FixFileKey>('readmeMd');
  const [viewMode, setViewMode] = useState<'preview' | 'raw'>('preview');
  const [copiedTab, setCopiedTab] = useState<FixFileKey | null>(null);

  const currentTabMeta = FIX_TABS.find((t) => t.key === activeTab) ?? FIX_TABS[0];
  const currentMarkdown = fixPack[activeTab] || '';
  const lineCount = currentMarkdown ? currentMarkdown.split('\n').length : 0;

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(currentMarkdown);
      setCopiedTab(activeTab);
      window.setTimeout(() => setCopiedTab(null), 2000);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const handleDownloadFile = () => {
    const blob = new Blob([currentMarkdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = currentTabMeta.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      aria-label="Full Fix Pack Markdown Generator"
      className="rounded-2xl border border-zinc-800/80 bg-zinc-900/75 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_20px_50px_-20px_rgba(0,0,0,0.9)] overflow-hidden"
    >
      {/* Header & File Action Toolbar */}
      <div className="px-6 py-4 sm:px-8 border-b border-zinc-800/80 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-2">
            <Wrench className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
            <h3 className="text-lg font-bold text-white tracking-tight">
              Full Fix Pack 🛠️
            </h3>
          </div>
          <p className="text-xs text-zinc-400 font-mono truncate tabular-nums">
            {repoTitle} · {currentTabMeta.filename} ({currentTabMeta.description}) · {lineCount} lines
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Rendered Preview / Raw Markdown Toggle */}
          <div
            role="tablist"
            aria-label="Markdown view mode"
            className="inline-flex items-center p-1 rounded-xl bg-zinc-950 border border-zinc-800"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'preview'}
              onClick={() => setViewMode('preview')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                viewMode === 'preview'
                  ? 'bg-zinc-800 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Rendered Preview</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'raw'}
              onClick={() => setViewMode('raw')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                viewMode === 'raw'
                  ? 'bg-zinc-800 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Raw Markdown</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadFile}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-700/80 bg-zinc-900 hover:bg-zinc-800 text-xs font-medium text-zinc-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
            <span>Download .md</span>
          </button>

          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {copiedTab === activeTab ? (
              <span>Copied! ✅</span>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Markdown</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 4-File Markdown Tabs */}
      <div
        role="tablist"
        aria-label="Fix Pack files"
        className="px-6 sm:px-8 border-b border-zinc-800/80 bg-zinc-950/60 flex items-center gap-1 overflow-x-auto"
      >
        {FIX_TABS.map((tab) => {
          const isActive = tab.key === activeTab;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-mono border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isActive
                  ? 'border-orange-500 text-white font-semibold'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <FileText
                className={`w-3.5 h-3.5 ${isActive ? 'text-orange-400' : 'text-zinc-500'}`}
                aria-hidden="true"
              />
              <span>{tab.filename}</span>
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div className="p-6 sm:p-8">
        {viewMode === 'preview' ? (
          <MarkdownPreview content={currentMarkdown} />
        ) : (
          <pre className="p-5 rounded-xl bg-zinc-950 border border-zinc-800/80 text-xs sm:text-sm font-mono text-zinc-200 overflow-x-auto whitespace-pre-wrap leading-relaxed">
            <code>{currentMarkdown}</code>
          </pre>
        )}
      </div>
    </section>
  );
}
