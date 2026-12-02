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
      className="rounded-xl border border-slate-800/90 bg-[#11141C] overflow-hidden"
    >
      {/* Header & File Action Toolbar */}
      <div className="px-6 py-4 sm:px-8 border-b border-slate-800/80 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-2">
            <Wrench className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
            <h3 className="text-lg font-display font-bold text-white tracking-tight">
              Full Fix Pack 🛠️
            </h3>
          </div>
          <p className="text-xs text-slate-400 font-mono truncate">
            {repoTitle} · {currentTabMeta.filename} ({currentTabMeta.description})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Preview / Raw Toggle */}
          <div
            role="tablist"
            aria-label="Markdown view mode"
            className="inline-flex items-center p-1 rounded-lg bg-[#090B10] border border-slate-800"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'preview'}
              onClick={() => setViewMode('preview')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                viewMode === 'preview'
                  ? 'bg-[#161B26] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Preview</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'raw'}
              onClick={() => setViewMode('raw')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                viewMode === 'raw'
                  ? 'bg-[#161B26] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Raw</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadFile}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-[#161B26] hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span>Download .md</span>
          </button>

          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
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
        className="px-6 sm:px-8 border-b border-slate-800/80 bg-[#0D1017] flex items-center gap-1 overflow-x-auto"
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
                  ? 'border-[#FF4D2D] text-white font-semibold'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileText
                className={`w-3.5 h-3.5 ${isActive ? 'text-[#FF4D2D]' : 'text-slate-500'}`}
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
          <pre className="p-5 rounded-lg bg-[#090B10] border border-slate-800/80 text-xs sm:text-sm font-mono text-slate-200 overflow-x-auto whitespace-pre-wrap leading-relaxed">
            <code>{currentMarkdown}</code>
          </pre>
        )}
      </div>
    </section>
  );
}
