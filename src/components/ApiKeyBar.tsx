import { FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, Eye, EyeOff, KeyRound, XCircle } from 'lucide-react';

interface ApiKeyBarProps {
  isOpen: boolean;
  savedKey: string;
  notice?: string | null;
  onSaveKey: (key: string) => void;
  onClearKey: () => void;
}

const GEMINI_KEY_HELP_URL = 'https://aistudio.google.com/apikey';

export function ApiKeyBar({
  isOpen,
  savedKey,
  notice,
  onSaveKey,
  onClearKey,
}: ApiKeyBarProps) {
  const [draftKey, setDraftKey] = useState(savedKey);
  const [showKey, setShowKey] = useState(false);

  useEffect(() => {
    setDraftKey(savedKey);
  }, [savedKey]);

  if (!isOpen) return null;

  const hasSavedKey = savedKey.trim().length > 0;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = draftKey.trim();
    if (!cleaned) return;
    onSaveKey(cleaned);
  };

  return (
    <div
      aria-label="Gemini API Key Settings"
      className="max-w-5xl mx-auto px-4 sm:px-6 pt-3"
    >
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/90 backdrop-blur-xl p-4 sm:p-5 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.85)] space-y-3">
        {notice && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs sm:text-sm text-amber-200">
            {notice}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="flex flex-col md:flex-row md:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-2 text-sm font-medium text-zinc-200 tracking-tight">
              <KeyRound className="w-4 h-4 text-orange-400" aria-hidden="true" />
              <label htmlFor="byok-gemini-key" className="whitespace-nowrap">
                Gemini API Key
              </label>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 text-xs font-mono font-medium whitespace-nowrap ${
                hasSavedKey ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {hasSavedKey ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Key Ready</span>
                </>
              ) : (
                <>
                  <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Key Required</span>
                </>
              )}
            </span>
          </div>

          <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 max-w-2xl">
            <div className="flex-1 flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] focus-within:border-orange-500/70 transition-colors">
              <input
                id="byok-gemini-key"
                type={showKey ? 'text' : 'password'}
                value={draftKey}
                onChange={(e) => setDraftKey(e.target.value)}
                placeholder="Paste your Gemini API key (AIzaSy...)"
                autoComplete="off"
                spellCheck={false}
                className="w-full bg-transparent py-2 text-xs sm:text-sm font-mono text-white placeholder:text-zinc-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                aria-label={showKey ? 'Hide Gemini API key' : 'Show Gemini API key'}
                className="p-1 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer shrink-0"
              >
                {showKey ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="submit"
                disabled={!draftKey.trim()}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 disabled:opacity-45 disabled:cursor-not-allowed text-xs font-semibold text-white transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-[0_0_16px_rgba(249,115,22,0.25)]"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraftKey('');
                  onClearKey();
                }}
                disabled={!hasSavedKey && !draftKey}
                className="px-4 py-2 rounded-xl border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium text-zinc-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Clear
              </button>
            </div>
          </div>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400 pt-0.5">
          <a
            href={GEMINI_KEY_HELP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-orange-400 hover:text-orange-300 underline underline-offset-2"
          >
            <span>Get your free Gemini API key in 10 seconds →</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>

          <span className="text-zinc-500">
            Stored locally in browser <code className="font-mono text-zinc-400">localStorage</code> — zero backend servers.
          </span>
        </div>
      </div>
    </div>
  );
}
