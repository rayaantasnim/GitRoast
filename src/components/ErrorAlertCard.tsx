import { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, Flame, KeyRound, ShieldAlert } from 'lucide-react';

interface ErrorAlertCardProps {
  rawError: string;
  onUpdateApiKey: () => void;
}

interface TranslatedError {
  title: string;
  message: string;
  actionLabel?: string;
  kind: 'key' | 'empty' | 'github-ratelimit' | 'gemini-ratelimit' | 'generic';
}

function translateError(rawError: string): TranslatedError {
  const lower = rawError.toLowerCase();

  // 1. GitHub API Rate Limit (403 / rate limit exceeded) — MUST check before Gemini errors
  if (
    lower.includes('github_rate_limit') ||
    (lower.includes('github') &&
      (lower.includes('rate limit') || /\b403\b/.test(lower) || /\b429\b/.test(lower)))
  ) {
    return {
      title: 'GitHub API Rate Limit Reached (60/hr)',
      message:
        'GitHub limits unauthenticated browsers to 60 requests per hour. Wait a few minutes, or add an optional free GitHub Personal Access Token in API Keys for 5,000 requests/hr.',
      actionLabel: 'Add GitHub Token 🔑',
      kind: 'github-ratelimit',
    };
  }

  // 2. Invalid Gemini API Key (API_KEY_INVALID / 400 / 401 / 403 / PERMISSION_DENIED)
  if (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('invalid api key') ||
    lower.includes('missing gemini api key') ||
    lower.includes('permission_denied') ||
    /\b400\b/.test(lower) ||
    /\b401\b/.test(lower) ||
    /\b403\b/.test(lower)
  ) {
    return {
      title: 'Invalid Gemini API Key',
      message:
        'Your key looks incorrect or expired (valid keys start with AIza...). Grab a free one in 10 seconds and try again.',
      actionLabel: 'Update API Key 🔑',
      kind: 'key',
    };
  }

  // 3. Gemini 503 High Demand / Service Unavailable
  if (
    /\b503\b/.test(lower) ||
    lower.includes('high demand') ||
    lower.includes('service unavailable') ||
    lower.includes('kitchen is temporarily packed') ||
    lower.includes('overloaded')
  ) {
    return {
      title: 'Kitchen Temporarily Packed (503 High Demand)',
      message:
        "Google's AI kitchen is temporarily packed (503 High Demand). Wait 5 seconds and hit Roast Me again!",
      kind: 'gemini-ratelimit',
    };
  }

  // 4. Gemini API Rate Limit (429 / RESOURCE_EXHAUSTED)
  if (
    /\b429\b/.test(lower) ||
    lower.includes('resource_exhausted') ||
    lower.includes('rate limit') ||
    lower.includes('quota')
  ) {
    return {
      title: 'Kitchen Overheated (Rate Limit)',
      message:
        'Too many requests right now. Give Gemini a 30-second breather and try again.',
      kind: 'gemini-ratelimit',
    };
  }

  // 4. Gemini Model Not Found (404 on model)
  if ((/\b404\b/.test(lower) || lower.includes('not_found')) && lower.includes('model')) {
    return {
      title: 'Gemini Model Unavailable',
      message:
        'The configured Gemini model returned a 404 for your API key. Please check your key permissions or try again shortly.',
      actionLabel: 'Update API Key 🔑',
      kind: 'key',
    };
  }

  // 5. Empty or Private Repo (404 / 409)
  if (
    /\b404\b/.test(lower) ||
    /\b409\b/.test(lower) ||
    lower.includes('private or completely empty') ||
    lower.includes('was not found') ||
    lower.includes('could not find')
  ) {
    return {
      title: 'Nothing to Roast Here',
      message: "This repository is private, doesn't exist, or is completely empty.",
      kind: 'empty',
    };
  }

  // 6. Generic human-friendly fallback (never dump raw JSON directly)
  const looksLikeJson =
    rawError.trim().startsWith('{') ||
    rawError.includes('{"error"') ||
    (rawError.includes('{') && rawError.includes('}'));
  return {
    title: "Couldn't Complete Roast",
    message: looksLikeJson
      ? 'An upstream API error interrupted the roast. Check your repository URL or API key and try again.'
      : rawError,
    kind: 'generic',
  };
}

export function ErrorAlertCard({ rawError, onUpdateApiKey }: ErrorAlertCardProps) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const translated = translateError(rawError);

  return (
    <div
      role="alert"
      className="rounded-2xl border border-red-500/30 bg-gradient-to-br from-red-950/40 to-zinc-950/90 backdrop-blur-xl shadow-[0_0_30px_rgba(239,68,68,0.12),inset_0_1px_0_rgba(255,255,255,0.06)] p-5 sm:p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
        {/* Glowing Animated Warning Icon Badge */}
        <div className="relative shrink-0 w-11 h-11 rounded-xl border border-red-500/35 bg-red-500/15 flex items-center justify-center shadow-[0_0_20px_rgba(239,68,68,0.3)]">
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-xl bg-red-500/20 animate-pulse"
          />
          {translated.kind === 'gemini-ratelimit' || translated.kind === 'github-ratelimit' ? (
            <Flame className="relative w-5 h-5 text-orange-400" aria-hidden="true" />
          ) : translated.kind === 'key' ? (
            <ShieldAlert className="relative w-5 h-5 text-red-400" aria-hidden="true" />
          ) : (
            <AlertTriangle className="relative w-5 h-5 text-red-400" aria-hidden="true" />
          )}
        </div>

        {/* Human-Friendly Title, Message & Action */}
        <div className="flex-1 min-w-0 space-y-3">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-white tracking-tight">
              {translated.title}
            </h3>
            <p className="text-sm text-zinc-300 leading-relaxed">
              {translated.message}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-0.5">
            {translated.actionLabel && (
              <button
                type="button"
                onClick={onUpdateApiKey}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-xs font-semibold text-white shadow-[0_0_18px_rgba(249,115,22,0.3)] transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{translated.actionLabel}</span>
              </button>
            )}

            <button
              type="button"
              aria-expanded={detailsOpen}
              onClick={() => setDetailsOpen((prev) => !prev)}
              className="inline-flex items-center gap-1 text-xs font-mono text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
            >
              <span>Technical Details</span>
              {detailsOpen ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          {detailsOpen && (
            <pre className="mt-2 p-3.5 rounded-xl bg-zinc-950/90 border border-red-500/20 text-[11px] sm:text-xs font-mono text-zinc-400 overflow-x-auto whitespace-pre-wrap break-words leading-relaxed">
              <code>{rawError}</code>
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
