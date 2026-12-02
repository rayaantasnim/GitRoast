import { FormEvent, useEffect, useState } from 'react';
import { ExternalLink, Eye, EyeOff, KeyRound } from 'lucide-react';

interface ApiKeyPopoverProps {
  isOpen: boolean;
  savedKey: string;
  notice?: string | null;
  onClose: () => void;
  onSaveKey: (key: string) => void;
  onClearKey: () => void;
}

const GEMINI_KEY_HELP_URL = 'https://aistudio.google.com/apikey';

export function ApiKeyPopover({
  isOpen,
  savedKey,
  notice,
  onClose,
  onSaveKey,
  onClearKey,
}: ApiKeyPopoverProps) {
  const [draftKey, setDraftKey] = useState(savedKey);
  const [showKey, setShowKey] = useState(false);

  useEffect(() => {
    setDraftKey(savedKey);
  }, [savedKey, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const hasSavedKey = savedKey.trim().length > 0;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = draftKey.trim().replace(/^["']|["']$/g, '');
    if (!cleaned) return;
    onSaveKey(cleaned);
  };

  return (
    <div
      role="dialog"
      aria-label="Gemini API Key Settings"
      className="absolute right-0 top-full mt-2.5 w-[min(92vw,380px)] rounded-2xl border border-zinc-800 bg-zinc-950/95 backdrop-blur-xl shadow-[0_24px_60px_-12px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.06)] p-4 space-y-3.5 z-50"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-100">
          <KeyRound className="w-3.5 h-3.5 text-orange-400" aria-hidden="true" />
          <span>Gemini API Key (BYOK)</span>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-mono ${
            hasSavedKey ? 'text-emerald-400' : 'text-amber-400'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              hasSavedKey
                ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]'
                : 'bg-amber-400 animate-pulse'
            }`}
            aria-hidden="true"
          />
          <span>{hasSavedKey ? 'Key Saved' : 'Key Missing'}</span>
        </span>
      </div>

      {notice && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200 leading-relaxed">
          {notice}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 focus-within:border-orange-500/70 transition-colors">
          <input
            type={showKey ? 'text' : 'password'}
            value={draftKey}
            onChange={(e) => setDraftKey(e.target.value)}
            placeholder="AIzaSy..."
            aria-label="Gemini API Key"
            autoComplete="off"
            spellCheck={false}
            className="w-full bg-transparent py-2 text-xs font-mono text-white placeholder:text-zinc-600 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowKey((prev) => !prev)}
            aria-label={showKey ? 'Hide API key' : 'Show API key'}
            className="p-1 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer shrink-0"
          >
            {showKey ? (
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
          <span>Get your free Gemini API key in 10 seconds →</span>
          <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
        </a>

        <div className="flex items-center justify-between gap-2 pt-1 border-t border-zinc-800/80">
          <button
            type="button"
            onClick={() => {
              setDraftKey('');
              onClearKey();
            }}
            disabled={!hasSavedKey && !draftKey}
            className="px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium text-zinc-300 transition-colors cursor-pointer"
          >
            Clear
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
              disabled={!draftKey.trim()}
              className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 disabled:opacity-45 disabled:cursor-not-allowed text-xs font-semibold text-white transition-all cursor-pointer"
            >
              Save
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
