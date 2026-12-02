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
      className="border-b border-slate-800/80 bg-[#0D1017]"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 space-y-3">
        {notice && (
          <div className="rounded-lg border border-amber-500/30 bg-amber-950/30 px-4 py-2.5 text-xs sm:text-sm text-amber-200">
            {notice}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="flex flex-col md:flex-row md:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-200">
              <KeyRound className="w-4 h-4 text-[#FF4D2D]" aria-hidden="true" />
              <label htmlFor="byok-gemini-key" className="whitespace-nowrap">
                Gemini API Key
              </label>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 text-xs font-mono font-medium whitespace-nowrap ${
                hasSavedKey ? 'text-emerald-400' : 'text-red-400'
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
            <div className="flex-1 flex items-center gap-2 rounded-lg border border-slate-700/90 bg-[#090B10] px-3 focus-within:border-[#FF4D2D]/80 transition-colors">
              <input
                id="byok-gemini-key"
                type={showKey ? 'text' : 'password'}
                value={draftKey}
                onChange={(e) => setDraftKey(e.target.value)}
                placeholder="Paste your Gemini API key (AIzaSy...)"
                autoComplete="off"
                spellCheck={false}
                className="w-full bg-transparent py-2 text-xs sm:text-sm font-mono text-white placeholder:text-slate-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                aria-label={showKey ? 'Hide Gemini API key' : 'Show Gemini API key'}
                className="p-1 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer shrink-0"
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
                className="px-4 py-2 rounded-lg bg-[#FF4D2D] hover:bg-[#ff5e41] disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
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
                className="px-4 py-2 rounded-lg border border-slate-700 bg-[#161B26] hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium text-slate-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Clear
              </button>
            </div>
          </div>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <a
            href={GEMINI_KEY_HELP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-orange-400 hover:text-orange-300 underline underline-offset-2"
          >
            <span>Get your free Gemini API key in 10 seconds →</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>

          <span className="text-slate-500">
            Stored locally in browser <code className="font-mono text-slate-400">localStorage</code> — zero backend servers.
          </span>
        </div>
      </div>
    </div>
  );
}
