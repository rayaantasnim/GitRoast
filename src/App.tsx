import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  Flame,
  Search,
  Star,
  Terminal,
  TrendingUp,
} from 'lucide-react';
import { ApiKeyPopover } from './components/ApiKeyPopover.tsx';
import { ErrorAlertCard } from './components/ErrorAlertCard.tsx';
import { FixPackSection } from './components/FixPackSection.tsx';
import { PreviewShowcase } from './components/PreviewShowcase.tsx';
import { RoastCard } from './components/RoastCard.tsx';
import { SpatialBackdrop } from './components/SpatialBackdrop.tsx';
import { Tilt3DCard } from './components/Tilt3DCard.tsx';
import { fetchGitHubTargetData } from './services/github.ts';
import { generateRoast, ROAST_PERSONAS } from './services/gemini.ts';
import type { RoastApiResponse, RoastPersonaId } from './types.ts';

// Replace with your repository URL when publishing
const GITHUB_STAR_URL = 'https://github.com/rayaantasnim/GitRoast';
const STORAGE_KEY_NAME = 'gemini_api_key';
const LEGACY_STORAGE_KEY_NAME = 'gitroast_gemini_api_key';
const STORAGE_GITHUB_TOKEN_NAME = 'github_token';
const LEGACY_STORAGE_GITHUB_TOKEN_NAME = 'gitroast_github_token';

const EXAMPLES = [
  { label: 'torvalds/linux', value: 'torvalds/linux' },
  { label: 'facebook/react', value: 'facebook/react' },
  { label: 'rayaantasnim/GitRoast', value: 'rayaantasnim/GitRoast' },
  { label: 'torvalds', value: 'torvalds' },
];

const PERSONA_ICONS: Record<RoastPersonaId, typeof Terminal> = {
  'grumpy-senior-dev': Terminal,
  'gordon-ramsay': Flame,
  'exhausted-recruiter': Briefcase,
  'silicon-valley-vc': TrendingUp,
};

function readStorageItem(primaryKey: string, fallbackKey?: string): string {
  try {
    return (
      window.localStorage.getItem(primaryKey) ??
      (fallbackKey ? window.localStorage.getItem(fallbackKey) : null) ??
      ''
    );
  } catch {
    return '';
  }
}

export default function App() {
  const [apiKey, setApiKey] = useState<string>(() =>
    readStorageItem(STORAGE_KEY_NAME, LEGACY_STORAGE_KEY_NAME)
  );
  const [githubToken, setGithubToken] = useState<string>(() =>
    readStorageItem(STORAGE_GITHUB_TOKEN_NAME, LEGACY_STORAGE_GITHUB_TOKEN_NAME)
  );
  const [keyPopoverOpen, setKeyPopoverOpen] = useState<boolean>(false);
  const [keyNotice, setKeyNotice] = useState<string | null>(null);

  const [input, setInput] = useState('');
  const [selectedPersona, setSelectedPersona] = useState<RoastPersonaId>('grumpy-senior-dev');
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RoastApiResponse | null>(null);
  const [roastGenerationId, setRoastGenerationId] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const popoverWrapperRef = useRef<HTMLDivElement>(null);

  const hasSavedKey = apiKey.trim().length > 0;
  const activePersona =
    ROAST_PERSONAS.find((p) => p.id === selectedPersona) ?? ROAST_PERSONAS[0];

  // Cmd/Ctrl+K focuses the 3D Command Deck search bar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Close API Keys popover when clicking outside
  useEffect(() => {
    if (!keyPopoverOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        popoverWrapperRef.current &&
        !popoverWrapperRef.current.contains(e.target as Node)
      ) {
        setKeyPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [keyPopoverOpen]);

  const handleSaveKeys = (newGeminiKey: string, newGithubToken: string) => {
    try {
      if (newGeminiKey) {
        window.localStorage.setItem(STORAGE_KEY_NAME, newGeminiKey);
      } else {
        window.localStorage.removeItem(STORAGE_KEY_NAME);
      }
      window.localStorage.removeItem(LEGACY_STORAGE_KEY_NAME);

      if (newGithubToken) {
        window.localStorage.setItem(STORAGE_GITHUB_TOKEN_NAME, newGithubToken);
      } else {
        window.localStorage.removeItem(STORAGE_GITHUB_TOKEN_NAME);
      }
      window.localStorage.removeItem(LEGACY_STORAGE_GITHUB_TOKEN_NAME);
    } catch {
      // Ignore storage quota errors
    }
    setApiKey(newGeminiKey);
    setGithubToken(newGithubToken);
    setKeyNotice(null);
    setError(null);
    setKeyPopoverOpen(false);
  };

  const handleClearKeys = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY_NAME);
      window.localStorage.removeItem(LEGACY_STORAGE_KEY_NAME);
      window.localStorage.removeItem(STORAGE_GITHUB_TOKEN_NAME);
      window.localStorage.removeItem(LEGACY_STORAGE_GITHUB_TOKEN_NAME);
    } catch {
      // Ignore storage errors
    }
    setApiKey('');
    setGithubToken('');
  };

  const runRoast = async (targetValue: string) => {
    const trimmed = targetValue.trim();
    if (!trimmed) {
      setError(
        'Enter a GitHub repository URL (e.g. https://github.com/facebook/react) or a username.'
      );
      return;
    }

    if (!apiKey.trim()) {
      setKeyNotice(
        'Paste and save your free Gemini API key to run the AI roast & Fix Pack.'
      );
      setKeyPopoverOpen(true);
      return;
    }

    setLoading(true);
    setError(null);
    setLoadingStep('Fetching live repository metadata, commits, tree & README from GitHub...');

    try {
      const githubData = await fetchGitHubTargetData(trimmed, githubToken);
      setLoadingStep(
        `Summoning ${activePersona.label} & generating your 4-file Fix Pack...`
      );
      const roast = await generateRoast(
        apiKey,
        selectedPersona,
        githubData.promptContext
      );

      setRoastGenerationId((prev) => prev + 1);
      setResult({
        target: githubData.targetSummary,
        roast,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : typeof err === 'string'
            ? err
            : 'Unexpected error while calling GitHub or Gemini API.'
      );
    } finally {
      setLoading(false);
      setLoadingStep('');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runRoast(input);
  };

  const handleExampleClick = (exampleValue: string) => {
    setInput(exampleValue);
    void runRoast(exampleValue);
  };

  const handleReset = () => {
    setResult(null);
    setError(null);
    setInput('');
    inputRef.current?.focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-[#09090B] text-zinc-100">
      {/* 3D Perspective Cyber-Grid Floor + Floating 3D Wireframe Cubes & Particles */}
      <SpatialBackdrop />

      {/* Clean Full-Width Sticky Glass Header */}
      <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-[#09090B]/75 backdrop-blur-xl h-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between gap-6">
          {/* Left: Flame logo + bold GitRoast + subtle BETA badge */}
          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href="#roaster"
              onClick={(e) => {
                e.preventDefault();
                handleReset();
              }}
              className="inline-flex items-center gap-2 text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0"
            >
              <Flame className="w-5 h-5 text-orange-500" aria-hidden="true" />
              <span>GitRoast</span>
            </a>
            <span className="px-1.5 py-0.5 rounded-md border border-orange-500/30 bg-orange-500/10 text-[10px] font-mono font-semibold tracking-wider text-orange-400">
              BETA
            </span>
          </div>

          {/* Center: Clean subtle links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400">
            <a
              href="#how-it-works"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              How it works
            </a>
            <a
              href={GITHUB_STAR_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              GitHub ⭐
            </a>
          </nav>

          {/* Right: Compact API Keys Pill Button + Dropdown Popover */}
          <div ref={popoverWrapperRef} className="relative shrink-0">
            <button
              type="button"
              aria-expanded={keyPopoverOpen}
              aria-haspopup="dialog"
              onClick={() => {
                setKeyNotice(null);
                setKeyPopoverOpen((prev) => !prev);
              }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-white/10 bg-zinc-900/90 hover:bg-zinc-800/90 text-xs font-medium text-zinc-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span aria-hidden="true">🔑</span>
              <span>API Keys</span>
              <span
                className={`w-2 h-2 rounded-full ${
                  hasSavedKey
                    ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
                    : 'bg-amber-400 animate-pulse'
                }`}
                aria-label={hasSavedKey ? 'Gemini API key saved' : 'Gemini API key missing'}
              />
            </button>

            <ApiKeyPopover
              isOpen={keyPopoverOpen}
              savedGeminiKey={apiKey}
              savedGithubToken={githubToken}
              notice={keyNotice}
              onClose={() => {
                setKeyPopoverOpen(false);
                setKeyNotice(null);
              }}
              onSaveKeys={handleSaveKeys}
              onClearKeys={handleClearKeys}
            />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="roaster" className="relative z-10 flex-1">
        {/* Compact Hero Stage */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-10 sm:pt-14 sm:pb-12 text-center">
          {/* Small top pill badge */}
          <div className="mb-5 flex justify-center">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border border-white/10 bg-zinc-900/80 backdrop-blur-md text-xs font-medium text-zinc-300 shadow-[0_0_24px_rgba(249,115,22,0.12)]">
              ✨ BYOK • LocalStorage Keys • 4-File Fix Pack
            </span>
          </div>

          <h1
            className="text-4xl md:text-6xl font-extrabold tracking-tight text-center mx-auto max-w-4xl leading-[1.08]"
            style={{ textWrap: 'balance' }}
          >
            <span className="bg-gradient-to-b from-white via-zinc-100 to-zinc-400 bg-clip-text text-transparent">
              Your Code is Raw. Let AI{' '}
            </span>
            <span className="bg-gradient-to-r from-orange-400 via-orange-500 to-amber-400 bg-clip-text text-transparent">
              Roast &amp; Fix It.
            </span>
          </h1>

          <p className="mt-4 text-sm sm:text-base text-[#A1A1AA] max-w-2xl mx-auto leading-relaxed">
            Scan any public GitHub repo with your Gemini API key, pick a savage critic persona,
            and generate a tailored 4-file Markdown Fix Pack.
          </p>

          {/* 3D Interactive Tilt Persona Cards */}
          <div className="mt-9 max-w-5xl mx-auto text-left">
            <div className="flex items-center justify-between mb-3 px-0.5">
              <span className="text-xs font-medium text-zinc-400">
                Choose Roast Persona
              </span>
              <span className="text-xs font-mono text-zinc-500">
                English Only · 3D Interactive
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label="Roast Persona"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
            >
              {ROAST_PERSONAS.map((persona) => {
                const active = persona.id === selectedPersona;
                const Icon = PERSONA_ICONS[persona.id];
                return (
                  <Tilt3DCard
                    key={persona.id}
                    maxTilt={10}
                    glareOpacity={active ? 0.22 : 0.14}
                    className={`rounded-xl border transition-colors duration-150 ${
                      active
                        ? 'border-orange-500/80 bg-orange-500/12 shadow-[0_0_26px_rgba(249,115,22,0.22),inset_0_1px_0_rgba(255,255,255,0.12)]'
                        : 'border-zinc-800/90 bg-zinc-900/75 backdrop-blur-md hover:border-zinc-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_12px_28px_-14px_rgba(0,0,0,0.8)]'
                    }`}
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={active}
                      disabled={loading}
                      onClick={() => setSelectedPersona(persona.id)}
                      className="w-full h-full text-left p-4 cursor-pointer disabled:opacity-50 preserve-3d"
                    >
                      <div className="flex items-center gap-2 mb-1.5 translate-z-20">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            active ? 'text-orange-400' : 'text-zinc-400'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="text-[13px] font-semibold tracking-tight text-white leading-snug">
                          {persona.label}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed translate-z-14">
                        {persona.tagline}
                      </p>
                    </button>
                  </Tilt3DCard>
                );
              })}
            </div>
          </div>

          {/* 3D Floating Command Deck (Search Bar) */}
          <form onSubmit={handleSubmit} className="mt-8 max-w-3xl mx-auto">
            <div className="relative rounded-2xl p-[1px] bg-gradient-to-b from-orange-500/45 via-white/15 to-zinc-800/80 shadow-[0_30px_70px_-15px_rgba(0,0,0,0.95),0_0_50px_-14px_rgba(249,115,22,0.26)]">
              <div className="flex flex-col sm:flex-row items-stretch gap-3 p-2.5 rounded-[15px] bg-zinc-950/85 backdrop-blur-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] focus-within:bg-zinc-900/90 transition-colors">
                <div className="flex-1 flex items-center gap-3 px-3 min-w-0">
                  <Search className="w-4 h-4 text-orange-400/80 shrink-0" aria-hidden="true" />
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="https://github.com/owner/repo or username"
                    aria-label="GitHub repository URL or username"
                    disabled={loading}
                    className="w-full bg-transparent py-3 text-sm sm:text-base text-white placeholder:text-zinc-500 focus:outline-none font-mono"
                  />
                  <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md border border-zinc-700/80 bg-zinc-900 text-[11px] font-mono text-zinc-400 shrink-0 shadow-[inset_0_-1px_0_rgba(255,255,255,0.06)]">
                    ⌘K
                  </kbd>
                </div>

                {/* Tactile 3D Push-Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-b from-orange-400 via-orange-500 to-orange-600 hover:from-orange-300 hover:via-orange-500 hover:to-orange-600 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm sm:text-base transition-all duration-100 cursor-pointer whitespace-nowrap shrink-0 shadow-[0_5px_0_#9a3412,0_14px_30px_-4px_rgba(249,115,22,0.5)] active:translate-y-1 active:shadow-[0_1px_0_#9a3412,0_6px_16px_-4px_rgba(249,115,22,0.4)]"
                >
                  {loading ? (
                    <>
                      <span
                        className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"
                        aria-hidden="true"
                      />
                      <span>Roasting...</span>
                    </>
                  ) : (
                    <span>Roast Me 🔥</span>
                  )}
                </button>
              </div>
            </div>
          </form>

          {/* Instant Clickable Examples */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs text-zinc-400">
            <span className="mr-1 text-zinc-500">Try an example:</span>
            {EXAMPLES.map((ex) => (
              <button
                key={ex.value}
                type="button"
                disabled={loading}
                onClick={() => handleExampleClick(ex.value)}
                className="px-3 py-1.5 rounded-lg border border-zinc-800/90 bg-zinc-900/75 backdrop-blur-sm hover:border-orange-500/50 hover:text-white font-mono text-xs transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {ex.label}
              </button>
            ))}
          </div>
        </section>

        {/* Results / Loading / Error Area */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-8 space-y-8">
          {error && (
            <ErrorAlertCard
              rawError={error}
              onUpdateApiKey={() => {
                setKeyNotice(
                  'Enter a valid Gemini API key (AIzaSy...) or optional GitHub Token and click Save.'
                );
                setKeyPopoverOpen(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {loading && (
            <div
              aria-live="polite"
              className="rounded-2xl border border-zinc-800/80 bg-zinc-900/75 backdrop-blur-xl p-8 space-y-6 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)]"
            >
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl bg-zinc-800/80 animate-pulse shrink-0" />
                <div className="space-y-2.5 flex-1">
                  <div className="h-5 w-48 rounded bg-zinc-800/90 animate-pulse" />
                  <div className="h-4 w-72 max-w-full rounded bg-zinc-800/70 animate-pulse" />
                </div>
              </div>
              <div className="space-y-3 pt-2">
                <div className="h-4 w-full rounded bg-zinc-800/70 animate-pulse" />
                <div className="h-4 w-11/12 rounded bg-zinc-800/70 animate-pulse" />
                <div className="h-4 w-4/5 rounded bg-zinc-800/70 animate-pulse" />
              </div>
              <p className="text-xs font-mono text-zinc-400">
                {loadingStep || 'Scanning repository & generating Fix Pack...'}
              </p>
            </div>
          )}

          {!loading && result && (
            <div className="space-y-8">
              <RoastCard
                key={roastGenerationId}
                target={result.target}
                roast={result.roast}
              />
              <FixPackSection
                repoTitle={result.target.title}
                fixPack={result.roast.fixPack}
              />
            </div>
          )}
        </section>

        {/* Visual Preview / Mockup Teaser (shown before running a search) */}
        {!loading && !result && (
          <PreviewShowcase onTryExample={handleExampleClick} />
        )}

        {/* How It Works Section */}
        <section id="how-it-works" className="max-w-5xl mx-auto px-4 sm:px-6 pb-16 pt-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="p-6 rounded-2xl border border-zinc-800/80 bg-zinc-900/60 backdrop-blur-md space-y-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
              <span className="font-mono text-xs font-semibold text-orange-400">01. BYOK &amp; Scan</span>
              <h3 className="text-base font-bold text-white tracking-tight">
                Bring Your Own Key
              </h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Your Gemini key and optional GitHub token stay in browser <code className="font-mono text-zinc-300">localStorage</code> while live commits, file trees, and docs load straight from GitHub.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-zinc-800/80 bg-zinc-900/60 backdrop-blur-md space-y-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
              <span className="font-mono text-xs font-semibold text-orange-400">02. Persona Roast</span>
              <h3 className="text-base font-bold text-white tracking-tight">
                Four Ruthless Critics
              </h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Get judged by a Grumpy Senior Dev, Gordon Ramsay, an Exhausted Tech Recruiter, or a Silicon Valley VC with a 0–100 score.
              </p>
            </div>

            <div className="p-6 rounded-2xl border border-zinc-800/80 bg-zinc-900/60 backdrop-blur-md space-y-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
              <span className="font-mono text-xs font-semibold text-emerald-400">03. Fix Pack</span>
              <h3 className="text-base font-bold text-white tracking-tight">
                4 Tailored Markdown Files
              </h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Walk away with repo-specific <code className="font-mono text-zinc-300">README.md</code>, <code className="font-mono text-zinc-300">CLAUDE.md</code>, <code className="font-mono text-zinc-300">ARCHITECTURE.md</code>, and <code className="font-mono text-zinc-300">CONTRIBUTING.md</code>.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Bottom GitHub Star CTA Banner & Footer */}
      <footer className="relative z-10 border-t border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm text-zinc-300">
            <svg
              className="w-5 h-5 text-zinc-400 shrink-0"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
              />
            </svg>
            <span>Enjoyed the roast? Star this project on GitHub ⭐</span>
          </div>

          <a
            href={GITHUB_STAR_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
            <span>Star on GitHub</span>
          </a>
        </div>
      </footer>
    </div>
  );
}
