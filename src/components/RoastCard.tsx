import { useState } from 'react';
import { Check, Copy, ExternalLink, Flame, GitFork, Star, Terminal } from 'lucide-react';
import type { GitHubTargetSummary, RoastPayload } from '../types.ts';

interface RoastCardProps {
  target: GitHubTargetSummary;
  roast: RoastPayload;
}

function extractNumericScore(roastScore: string): number {
  const match = roastScore.match(/(\d{1,3})\s*\/\s*100/);
  if (match) {
    return Math.max(0, Math.min(100, Number(match[1])));
  }
  const fallback = parseInt(roastScore, 10);
  if (!Number.isNaN(fallback)) {
    return Math.max(0, Math.min(100, fallback));
  }
  return 25;
}

function getSeverityMeta(score: number) {
  if (score <= 30) {
    return {
      label: 'Critical Burn',
      textClass: 'text-[#FF4D2D]',
      barClass: 'bg-[#FF4D2D]',
    };
  }
  if (score <= 60) {
    return {
      label: 'Medium Rare',
      textClass: 'text-amber-400',
      barClass: 'bg-amber-400',
    };
  }
  return {
    label: 'Lightly Toasted',
    textClass: 'text-emerald-400',
    barClass: 'bg-emerald-400',
  };
}

function formatCompactNumber(num: number): string {
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return String(num);
}

export function RoastCard({ target, roast }: RoastCardProps) {
  const [copied, setCopied] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const numericScore = extractNumericScore(roast.roastScore);
  const severity = getSeverityMeta(numericScore);

  const handleCopyRoast = async () => {
    const formatted = [
      `🔥 GitRoast & Fix (${roast.personaLabel}) — ${target.title}`,
      `Score: ${roast.roastScore}`,
      '',
      ...roast.roastPoints.map((point, i) => `${i + 1}. ${point}`),
      '',
      `Target: ${target.url}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const shareText = encodeURIComponent(
    `Just got roasted by ${roast.personaLabel} on GitRoast & Fix for ${target.title}:\n"${roast.roastScore}" 🔥\n\n"${roast.roastPoints[0] ?? ''}"`
  );
  const shareUrl = `https://twitter.com/intent/tweet?text=${shareText}&url=${encodeURIComponent(target.url)}`;

  return (
    <section
      aria-label="Roast Result"
      className="rounded-xl border border-slate-800/90 bg-[#11141C] overflow-hidden"
    >
      {/* Top profile & score header */}
      <div className="p-6 sm:p-8 border-b border-slate-800/80 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          {!avatarFailed && target.avatarUrl ? (
            <img
              src={target.avatarUrl}
              alt={`${target.title} GitHub avatar`}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="w-16 h-16 rounded-xl object-cover border border-slate-700/80 shrink-0 bg-[#090B10]"
            />
          ) : (
            <div
              aria-hidden="true"
              className="w-16 h-16 rounded-xl border border-slate-700/80 bg-[#161B26] flex items-center justify-center shrink-0 text-slate-300 font-display font-bold text-xl"
            >
              {target.title.slice(0, 2).toUpperCase()}
            </div>
          )}

          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-display font-bold text-white tracking-tight truncate">
                {target.title}
              </h2>
              <a
                href={target.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                <span>View on GitHub</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>

            <p className="text-sm text-slate-400 line-clamp-2 max-w-2xl">
              {target.subtitle}
            </p>

            {/* Unboxed metadata with typographic separators */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-400 font-mono tabular-nums pt-0.5">
              <span className="inline-flex items-center gap-1 text-slate-300">
                <Star className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                {formatCompactNumber(target.stars)} stars
              </span>
              {typeof target.forks === 'number' && (
                <>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className="inline-flex items-center gap-1">
                    <GitFork className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                    {formatCompactNumber(target.forks)} forks
                  </span>
                </>
              )}
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>{target.primaryLanguage}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>{target.commitsAnalyzed} commits</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>{target.hasReadme ? 'README found' : 'MISSING_README'}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-orange-400">{roast.personaLabel}</span>
            </div>
          </div>
        </div>

        {/* Score Meter */}
        <div className="shrink-0 lg:text-right space-y-2 lg:min-w-[260px]">
          <div className="flex lg:justify-end items-baseline gap-2.5">
            <span className={`text-xs font-mono uppercase tracking-wider font-semibold ${severity.textClass}`}>
              {severity.label}
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="text-2xl sm:text-3xl font-display font-extrabold text-white tabular-nums">
              {numericScore}
              <span className="text-base font-normal text-slate-500">/100</span>
            </span>
          </div>
          <p className="text-sm font-medium text-slate-200">{roast.roastScore}</p>
          <div className="w-full h-2 rounded-full bg-[#090B10] border border-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${severity.barClass}`}
              style={{ width: `${Math.max(4, numericScore)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Savage Roast Points */}
      <div className="p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#FF4D2D]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-slate-200 tracking-wide">
              {roast.personaLabel} Verdict
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {roast.roastPoints.length} observations
          </span>
        </div>

        <ul className="divide-y divide-slate-800/70">
          {roast.roastPoints.map((point, index) => (
            <li key={index} className="py-3.5 first:pt-1 last:pb-1 flex items-start gap-3.5">
              <span className="font-mono text-xs font-semibold text-[#FF4D2D] tabular-nums mt-1 shrink-0">
                0{index + 1}.
              </span>
              <p className="text-[15px] leading-relaxed text-slate-200">
                {point}
              </p>
            </li>
          ))}
        </ul>

        {/* Action Bar */}
        <div className="pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
            <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Persona: {roast.personaLabel}</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleCopyRoast}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-700 bg-[#161B26] hover:bg-slate-800 text-sm font-medium text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                  <span>Copied! ✅</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-slate-400" aria-hidden="true" />
                  <span>Copy Roast</span>
                </>
              )}
            </button>

            <a
              href={shareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-100 hover:bg-white text-slate-950 text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <svg
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
              <span>Share on X</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
