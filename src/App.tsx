import { FormEvent, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flame,
  KeyRound,
  Search,
  Star,
  XCircle,
} from 'lucide-react';
import { ApiKeyBar } from './components/ApiKeyBar.tsx';
import { FixPackSection } from './components/FixPackSection.tsx';
import { RoastCard } from './components/RoastCard.tsx';
import { fetchGitHubTargetData } from './services/github.ts';
import { generateClientRoast, ROAST_PERSONAS } from './services/gemini.ts';
import type { RoastApiResponse, RoastPersonaId } from './types.ts';

// Replace with your repository URL when publishing
const GITHUB_STAR_URL = 'https://github.com/rayaantasnim/GitRoast';
const STORAGE_KEY_NAME = 'gitroast_gemini_api_key';

const EXAMPLES = [
  { label: 'torvalds/linux', value: 'torvalds/linux' },
  { label: 'facebook/react', value: 'facebook/react' },
  { label: 'rayaantasnim/GitRoast', value: 'rayaantasnim/GitRoast' },
  { label: 'torvalds', value: 'torvalds' },
];

function readSavedApiKey(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY_NAME) ?? '';
  } catch {
    return '';
  }
}

export default function App() {
  const [apiKey, setApiKey] = useState<string>(() => readSavedApiKey());
  const [keyBarOpen, setKeyBarOpen] = useState<boolean>(() => !readSavedApiKey().trim());
  const [keyBarNotice, setKeyBarNotice] = useState<string | null>(null);

  const [input, setInput] = useState('');
  const [selectedPersona, setSelectedPersona] = useState<RoastPersonaId>('grumpy-senior-dev');
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RoastApiResponse | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const hasSavedKey = apiKey.trim().length > 0;
  const activePersona =
    ROAST_PERSONAS.find((p) => p.id === selectedPersona) ?? ROAST_PERSONAS[0];

  const handleSaveKey = (newKey: string) => {
    try {
      window.localStorage.setItem(STORAGE_KEY_NAME, newKey);
    } catch {
      // Ignore storage quota errors
    }
    setApiKey(newKey);
    setKeyBarNotice(null);
    setError(null);
    setKeyBarOpen(false);
  };

  const handleClearKey = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY_NAME);
    } catch {
      // Ignore storage errors
    }
    setApiKey('');
    setKeyBarOpen(true);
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
      setKeyBarNotice(
        'Please save your free Gemini API key in the settings bar above before clicking Roast Me.'
      );
      setKeyBarOpen(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setLoading(true);
    setError(null);
    setLoadingStep('Fetching live repository metadata, commits, tree & README from GitHub...');

    try {
      const githubData = await fetchGitHubTargetData(trimmed);
      setLoadingStep(
        `Summoning ${activePersona.label} & generating your 4-file Fix Pack...`
      );
      const roast = await generateClientRoast(
        apiKey,
        selectedPersona,
        githubData.promptContext
      );

      setResult({
        target: githubData.targetSummary,
        roast,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to complete roast. Please check the URL and your API key.'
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
    <div className="min-h-screen flex flex-col bg-[#090B10] text-slate-100">
      {/* Top GitHub Star CTA Banner */}
      <div className="bg-[#11141C] border-b border-slate-800/80 px-4 py-2 text-center text-xs sm:text-sm text-slate-300">
        <a
          href={GITHUB_STAR_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 hover:text-white transition-colors"
        >
          <span>Enjoyed the roast? Star this project on GitHub ⭐</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
        </a>
      </div>

      {/* 3-Zone Top Bar */}
      <header className="border-b border-slate-800/70 bg-[#090B10]/95 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#roaster"
            onClick={(e) => {
              e.preventDefault();
              handleReset();
            }}
            className="inline-flex items-center gap-2 text-lg font-display font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            <Flame className="w-5 h-5 text-[#FF4D2D]" aria-hidden="true" />
            <span>GitRoast &amp; Fix</span>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
            <a
              href="#roaster"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Roaster
            </a>
            <a
              href="#how-it-works"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href={GITHUB_STAR_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              GitHub Repo
            </a>
          </nav>

          {/* Zone 3: Single Primary Action — Toggle Top BYOK Settings Bar */}
          <div className="shrink-0">
            <button
              type="button"
              aria-expanded={keyBarOpen}
              onClick={() => {
                setKeyBarNotice(null);
                setKeyBarOpen((prev) => !prev);
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-700/90 bg-[#11141C] hover:bg-slate-800 text-xs font-medium text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <KeyRound className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
              {hasSavedKey ? (
                <span className="inline-flex items-center gap-1 text-emerald-400 font-mono">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Key Ready</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-red-400 font-mono">
                  <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Key Required</span>
                </span>
              )}
              {keyBarOpen ? (
                <ChevronUp className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Collapsible Top BYOK API Key Settings Bar */}
      <ApiKeyBar
        isOpen={keyBarOpen}
        savedKey={apiKey}
        notice={keyBarNotice}
        onSaveKey={handleSaveKey}
        onClearKey={handleClearKey}
      />

      {/* Main Content */}
      <main id="roaster" className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-800/70">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,77,45,0.12),transparent_60%)]"
          />

          <div className="relative max-w-4xl mx-auto px-4 sm:px-6 pt-12 pb-16 sm:pt-16 sm:pb-20 text-center">
            <h1
              className="font-display font-extrabold tracking-tight text-white mx-auto max-w-3xl"
              style={{
                fontSize: 'clamp(2.25rem, 4.6vw, 3.75rem)',
                lineHeight: 1.08,
                textWrap: 'balance',
              }}
            >
              Get Brutally Roasted, Then Get Fixed
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
              Paste any public GitHub repository URL or username. Bring your own free Gemini key,
              pick a roast persona, and walk away with a 4-file Markdown Fix Pack.
            </p>

            {/* Roast Persona Selector (English Only) */}
            <div className="mt-8 max-w-3xl mx-auto space-y-2.5">
              <div
                role="radiogroup"
                aria-label="Roast Persona"
                className="flex flex-wrap items-center justify-center gap-2"
              >
                {ROAST_PERSONAS.map((persona) => {
                  const active = persona.id === selectedPersona;
                  return (
                    <button
                      key={persona.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      disabled={loading}
                      onClick={() => setSelectedPersona(persona.id)}
                      className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium border transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0 ${
                        active
                          ? 'border-[#FF4D2D]/80 bg-[#FF4D2D]/15 text-white'
                          : 'border-slate-800 bg-[#11141C] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      {persona.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-slate-500">{activePersona.tagline}</p>
            </div>

            {/* Input Form */}
            <form onSubmit={handleSubmit} className="mt-6 max-w-2xl mx-auto">
              <div className="flex flex-col sm:flex-row items-stretch gap-3 p-2 rounded-xl bg-[#11141C] border border-slate-800 focus-within:border-[#FF4D2D]/70 transition-colors">
                <div className="flex-1 flex items-center gap-3 px-3 min-w-0">
                  <Search className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="https://github.com/owner/repo or username"
                    aria-label="GitHub repository URL or username"
                    disabled={loading}
                    className="w-full bg-transparent py-2.5 text-sm sm:text-base text-white placeholder:text-slate-500 focus:outline-none font-mono"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="ember-glow inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#FF4D2D] hover:bg-[#ff5e41] disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm sm:text-base transition-all cursor-pointer whitespace-nowrap shrink-0"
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
            </form>

            {/* Instant Clickable Examples */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
              <span className="mr-1 text-slate-500">Try an example:</span>
              {EXAMPLES.map((ex) => (
                <button
                  key={ex.value}
                  type="button"
                  disabled={loading}
                  onClick={() => handleExampleClick(ex.value)}
                  className="px-3 py-1.5 rounded-md border border-slate-800 bg-[#11141C] hover:border-slate-700 hover:text-white font-mono text-xs transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Results / Loading / Error Area */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-amber-500/35 bg-amber-950/25 p-5 flex items-start gap-3.5"
            >
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-amber-200">Heads up</p>
                <p className="text-sm text-amber-100/90">{error}</p>
              </div>
            </div>
          )}

          {loading && (
            <div
              aria-live="polite"
              className="rounded-xl border border-slate-800/90 bg-[#11141C] p-8 space-y-6"
            >
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl bg-slate-800/70 animate-pulse shrink-0" />
                <div className="space-y-2.5 flex-1">
                  <div className="h-5 w-48 rounded bg-slate-800/80 animate-pulse" />
                  <div className="h-4 w-72 max-w-full rounded bg-slate-800/60 animate-pulse" />
                </div>
              </div>
              <div className="space-y-3 pt-2">
                <div className="h-4 w-full rounded bg-slate-800/60 animate-pulse" />
                <div className="h-4 w-11/12 rounded bg-slate-800/60 animate-pulse" />
                <div className="h-4 w-4/5 rounded bg-slate-800/60 animate-pulse" />
              </div>
              <p className="text-xs font-mono text-slate-400">
                {loadingStep || 'Scanning repository & generating Fix Pack...'}
              </p>
            </div>
          )}

          {!loading && result && (
            <div className="space-y-8">
              <RoastCard target={result.target} roast={result.roast} />
              <FixPackSection
                repoTitle={result.target.title}
                fixPack={result.roast.fixPack}
              />
            </div>
          )}
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="max-w-5xl mx-auto px-4 sm:px-6 pb-16 pt-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-xl border border-slate-800/80 bg-[#11141C] space-y-2">
              <span className="font-mono text-xs font-semibold text-[#FF4D2D]">01. BYOK &amp; Scan</span>
              <h3 className="text-base font-display font-bold text-white">
                100% Client-Side Privacy
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Your Gemini key stays in browser <code className="font-mono text-slate-300">localStorage</code> while live commits, file trees, and docs load straight from GitHub.
              </p>
            </div>

            <div className="p-6 rounded-xl border border-slate-800/80 bg-[#11141C] space-y-2">
              <span className="font-mono text-xs font-semibold text-[#FF4D2D]">02. Persona Roast</span>
              <h3 className="text-base font-display font-bold text-white">
                Four Ruthless Critics
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Get judged by a Grumpy Senior Dev, Gordon Ramsay, an Exhausted Tech Recruiter, or a Silicon Valley VC with a 0–100 score.
              </p>
            </div>

            <div className="p-6 rounded-xl border border-slate-800/80 bg-[#11141C] space-y-2">
              <span className="font-mono text-xs font-semibold text-emerald-400">03. Fix Pack</span>
              <h3 className="text-base font-display font-bold text-white">
                4 Tailored Markdown Files
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Walk away with repo-specific <code className="font-mono text-slate-300">README.md</code>, <code className="font-mono text-slate-300">CLAUDE.md</code>, <code className="font-mono text-slate-300">ARCHITECTURE.md</code>, and <code className="font-mono text-slate-300">CONTRIBUTING.md</code>.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Bottom GitHub Star CTA Banner & Footer */}
      <footer className="border-t border-slate-800/80 bg-[#11141C]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm text-slate-300">
            <svg
              className="w-5 h-5 text-slate-400 shrink-0"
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
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-100 hover:bg-white text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
            <span>Star on GitHub</span>
          </a>
        </div>
      </footer>
    </div>
  );
}
