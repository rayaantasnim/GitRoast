import { useState } from 'react';
import { FileText, Flame, Terminal } from 'lucide-react';

interface PreviewShowcaseProps {
  onTryExample: (repo: string) => void;
}

const SAMPLE_FILES: Record<'readme' | 'claude', { label: string; lines: string[] }> = {
  readme: {
    label: 'README.md',
    lines: [
      '# ⚡ acme-checkout-api',
      '',
      '![Build](https://img.shields.io/badge/build-passing-emerald)',
      '![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue)',
      '',
      '## Quickstart',
      '```bash',
      'npm install && npm run dev',
      '```',
    ],
  },
  claude: {
    label: 'CLAUDE.md',
    lines: [
      '# CLAUDE.md — AI Agent Context',
      '',
      '## Rules & Guardrails',
      '- Strictly use TypeScript; never commit `any`.',
      '- All routes in `src/routes/` validate input via Zod.',
      '- Run `npm test` before opening any pull request.',
      '',
      '## Directory Map',
      '- `src/services/` — Business logic & external APIs',
      '- `src/routes/` — Express HTTP handlers',
    ],
  },
};

export function PreviewShowcase({ onTryExample }: PreviewShowcaseProps) {
  const [sampleTab, setSampleTab] = useState<'readme' | 'claude'>('claude');

  return (
    <section
      aria-label="Sample Roast and Fix Pack Preview"
      className="max-w-5xl mx-auto px-4 sm:px-6 pt-2 pb-12"
    >
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_24px_60px_-24px_rgba(0,0,0,0.95)] overflow-hidden">
        {/* Window Chrome Bar */}
        <div className="px-5 py-3 border-b border-zinc-800/80 bg-zinc-950/70 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
              <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
              <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
            </div>
            <span className="text-xs font-mono text-zinc-400">
              Sample Output · facebook/react
            </span>
          </div>

          <button
            type="button"
            onClick={() => onTryExample('facebook/react')}
            className="text-xs font-medium text-orange-400 hover:text-orange-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Run live on facebook/react →
          </button>
        </div>

        {/* Two-Column Teaser Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-zinc-800/80">
          {/* Left: Sample Roast Score */}
          <div className="p-6 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-orange-400" aria-hidden="true" />
                <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                  Sample Roast Verdict
                </span>
              </div>
              <span className="text-sm font-mono font-bold text-orange-400 tabular-nums">
                14/100 - Certified Spaghetti Chef
              </span>
            </div>

            <div className="w-full h-1.5 rounded-full bg-zinc-950 border border-zinc-800 overflow-hidden">
              <div className="h-full w-[14%] rounded-full bg-gradient-to-r from-red-500 to-orange-500" />
            </div>

            <ul className="space-y-3 text-sm text-zinc-300">
              <li className="flex items-start gap-3">
                <span className="font-mono text-xs text-orange-400 mt-0.5 shrink-0">01.</span>
                <p className="leading-relaxed">
                  Five consecutive commits titled <code className="font-mono text-xs text-zinc-200 bg-zinc-800/90 px-1.5 py-0.5 rounded">"fix"</code> and <code className="font-mono text-xs text-zinc-200 bg-zinc-800/90 px-1.5 py-0.5 rounded">"pls work"</code>? Your git log reads like a hostage note.
                </p>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-mono text-xs text-orange-400 mt-0.5 shrink-0">02.</span>
                <p className="leading-relaxed">
                  Status: <code className="font-mono text-xs text-rose-300 bg-zinc-800/90 px-1.5 py-0.5 rounded">MISSING_README</code>. Expecting strangers to read your mind and guess the Node version is bold.
                </p>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-mono text-xs text-orange-400 mt-0.5 shrink-0">03.</span>
                <p className="leading-relaxed">
                  Zero test files in the entire tree—living dangerously on vibes and <code className="font-mono text-xs text-zinc-200 bg-zinc-800/90 px-1.5 py-0.5 rounded">console.log</code>.
                </p>
              </li>
            </ul>
          </div>

          {/* Right: Sample Fix Pack Terminal Preview */}
          <div className="p-6 space-y-4 bg-zinc-950/40">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                  Sample Fix Pack
                </span>
              </div>

              <div className="inline-flex items-center p-0.5 rounded-lg bg-zinc-950 border border-zinc-800">
                {(['claude', 'readme'] as const).map((key) => {
                  const active = sampleTab === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSampleTab(key)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                        active
                          ? 'bg-zinc-800 text-white'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <FileText className="w-3 h-3 text-orange-400" aria-hidden="true" />
                      <span>{SAMPLE_FILES[key].label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <pre className="p-4 rounded-xl bg-zinc-950 border border-zinc-800/90 text-xs font-mono text-zinc-300 leading-relaxed overflow-x-auto">
              <code>{SAMPLE_FILES[sampleTab].lines.join('\n')}</code>
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}
