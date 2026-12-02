import { FormEvent, useEffect, useState } from 'react';
import { ExternalLink, Eye, EyeOff, KeyRound } from 'lucide-react';

interface ApiKeyPopoverProps {
  isOpen: boolean;
  savedGeminiKey: string;
  savedGithubToken: string;
  notice?: string | null;
  onClose: () => void;
  onSaveKeys: (geminiKey: string, githubToken: string) => void;
  onClearKeys: () => void;
}

const GEMINI_KEY_HELP_URL = 'https://aistudio.google.com/apikey';

export function ApiKeyPopover({
  isOpen,
  savedGeminiKey,
  savedGithubToken,
  notice,
  onClose,
  onSaveKeys,
  onClearKeys,
}: ApiKeyPopoverProps) {
  const [draftGeminiKey, setDraftGeminiKey] = useState(savedGeminiKey);
  const [draftGithubToken, setDraftGithubToken] = useState(savedGithubToken);
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [showGithubToken, setShowGithubToken] = useState(false);

  useEffect(() => {
    setDraftGeminiKey(savedGeminiKey);
    setDraftGithubToken(savedGithubToken);
  }, [savedGeminiKey, savedGithubToken, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const hasSavedGeminiKey = savedGeminiKey.trim().length > 0;
  const hasSavedGithubToken = savedGithubToken.trim().length > 0;
  const hasAnyValue =
    Boolean(savedGeminiKey.trim()) ||
    Boolean(savedGithubToken.trim()) ||
    Boolean(draftGeminiKey.trim()) ||
    Boolean(draftGithubToken.trim());

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedGemini = draftGeminiKey.trim().replace(/^["']|["']$/g, '');
    const cleanedGithub = draftGithubToken.trim().replace(/^["']|["']$/g, '');
    if (!cleanedGemini && !cleanedGithub) return;
    onSaveKeys(cleanedGemini, cleanedGithub);
  };

  return (
    <div
      role="dialog"
      aria-label="API Keys Settings"
      className="absolute right-0 top-full mt-2.5 w-[min(92vw,420px)] rounded-2xl border border-zinc-800 bg-zinc-950/95 backdrop-blur-xl shadow-[0_24px_60px_-12px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.06)] p-4 space-y-3.5 z-50"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-100">
          <KeyRound className="w-3.5 h-3.5 text-orange-400" aria-hidden="true" />
          <span>API Settings (BYOK)</span>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-mono ${
            hasSavedGeminiKey ? 'text-emerald-400' : 'text-amber-400'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              hasSavedGeminiKey
                ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]'
                : 'bg-amber-400 animate-pulse'
            }`}
            aria-hidden="true"
          />
          <span>{hasSavedGeminiKey ? 'Key Saved' : 'Key Missing'}</span>
        </span>
      </div>

      {notice && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200 leading-relaxed">
          {notice}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {/* 1. Gemini API Key (Required for AI Roast & Fix) */}
        <div className="space-y-1.5">
          <label
            htmlFor="popover-gemini-key"
            className="block text-[11px] font-medium text-zinc-200"
          >
            Gemini API Key <span className="text-orange-400">(Required for AI Roast &amp; Fix)</span>
          </label>
          <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 focus-within:border-orange-500/70 transition-colors">
            <input
              id="popover-gemini-key"
              type={showGeminiKey ? 'text' : 'password'}
              value={draftGeminiKey}
              onChange={(e) => setDraftGeminiKey(e.target.value)}
              placeholder="AIzaSy..."
              autoComplete="off"
              spellCheck={false}
              className="w-full bg-transparent py-2 text-xs font-mono text-white placeholder:text-zinc-600 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowGeminiKey((prev) => !prev)}
              aria-label={showGeminiKey ? 'Hide Gemini API key' : 'Show Gemini API key'}
              className="p-1 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer shrink-0"
            >
              {showGeminiKey ? (
                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
          <a
            href={GEMINI_KEY_HELP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-orange-400 hover:text-orange-300 underline underline-offset-2"
          >
            <span>Get a free Gemini API key in 10 seconds →</span>
            <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
          </a>
        </div>

        {/* 2. GitHub Token (Optional - Rate-Limit Boost) */}
        <div className="space-y-1.5 pt-2.5 border-t border-zinc-800/70">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="popover-github-token"
              className="block text-[11px] font-medium text-zinc-200"
            >
              GitHub Token <span className="text-zinc-400">(Optional - Rate-Limit Boost)</span>
            </label>
            <span
              className={`inline-flex items-center gap-1 text-[10px] font-mono ${
                hasSavedGithubToken ? 'text-emerald-400' : 'text-zinc-400'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  hasSavedGithubToken ? 'bg-emerald-400' : 'bg-zinc-600'
                }`}
                aria-hidden="true"
              />
              <span>{hasSavedGithubToken ? '5,000/hr' : '60/hr'}</span>
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 focus-within:border-orange-500/70 transition-colors">
            <input
              id="popover-github-token"
              type={showGithubToken ? 'text' : 'password'}
              value={draftGithubToken}
              onChange={(e) => setDraftGithubToken(e.target.value)}
              placeholder="ghp_... or github_pat_..."
              autoComplete="off"
              spellCheck={false}
              className="w-full bg-transparent py-2 text-xs font-mono text-white placeholder:text-zinc-600 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowGithubToken((prev) => !prev)}
              aria-label={showGithubToken ? 'Hide GitHub token' : 'Show GitHub token'}
              className="p-1 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer shrink-0"
            >
              {showGithubToken ? (
                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Unified Save and Clear All Actions */}
        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-zinc-800/80">
          <button
            type="button"
            onClick={() => {
              setDraftGeminiKey('');
              setDraftGithubToken('');
              onClearKeys();
            }}
            disabled={!hasAnyValue}
            className="px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium text-zinc-300 transition-colors cursor-pointer"
          >
            Clear All
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={!draftGeminiKey.trim() && !draftGithubToken.trim()}
              className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 disabled:opacity-45 disabled:cursor-not-allowed text-xs font-semibold text-white transition-all cursor-pointer"
            >
              Save
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
