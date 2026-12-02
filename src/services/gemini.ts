import { GoogleGenAI, Type } from '@google/genai';
import type { RoastPayload, RoastPersonaId, RoastPersonaOption } from '../types.ts';

export const ROAST_PERSONAS: RoastPersonaOption[] = [
  {
    id: 'grumpy-senior-dev',
    label: 'Grumpy Senior Dev',
    tagline: 'Cynical, obsessed with clean architecture, tests, and meaningful commit messages.',
  },
  {
    id: 'gordon-ramsay',
    label: 'Gordon Ramsay',
    tagline: 'Savage kitchen-nightmare metaphors about "raw, unseasoned spaghetti code".',
  },
  {
    id: 'exhausted-recruiter',
    label: 'Exhausted Tech Recruiter',
    tagline: 'Judges if this repo gets them hired or instantly tossed in the trash.',
  },
  {
    id: 'silicon-valley-vc',
    label: 'Silicon Valley VC',
    tagline: 'Mocks lack of scale, missing AI buzzwords, and zero monetization.',
  },
];

const PERSONA_STYLE: Record<RoastPersonaId, string> = {
  'grumpy-senior-dev':
    'Grumpy Senior Dev — cynical, obsessed with clean architecture, missing tests, missing .gitignore, and meaningful commit messages.',
  'gordon-ramsay':
    'Gordon Ramsay — furious culinary chef delivering brutal kitchen-nightmare metaphors about "raw, unseasoned spaghetti code", burnt deploys, and missing documentation lamb sauce.',
  'exhausted-recruiter':
    'Exhausted Tech Recruiter — burnt-out hiring manager deciding in 5 seconds whether this repo gets an interview or instantly tossed into the reject pile.',
  'silicon-valley-vc':
    'Silicon Valley VC — Sand Hill Road investor mocking the lack of scalability, missing AI buzzwords, zero moat, and non-existent monetization.',
};

function extractRawErrorMessage(err: unknown): string {
  if (err instanceof Error) {
    return err.message;
  }
  if (typeof err === 'string') {
    return err;
  }
  try {
    return JSON.stringify(err);
  } catch {
    return 'Unknown Gemini API error.';
  }
}

function parseJsonResponse(rawText: string): Record<string, unknown> {
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned) as Record<string, unknown>;
}

const MODEL_FALLBACK_CHAIN = [
  'gemini-2.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-2.5-flash-lite',
  'gemini-2.5-pro',
] as const;

const HIGH_DEMAND_503_MESSAGE =
  "Google's AI kitchen is temporarily packed (503 High Demand). Wait 5 seconds and hit Roast Me again!";

function isTransientOrModelFallbackError(err: unknown): {
  shouldFallback: boolean;
  is503: boolean;
  is429: boolean;
} {
  const raw = extractRawErrorMessage(err).toLowerCase();
  const status =
    err && typeof err === 'object' && 'status' in err && typeof (err as { status?: unknown }).status === 'number'
      ? (err as { status: number }).status
      : undefined;

  const is503 =
    status === 503 ||
    /\b503\b/.test(raw) ||
    raw.includes('service unavailable') ||
    raw.includes('high demand') ||
    raw.includes('overloaded') ||
    raw.includes('"status":"unavailable"');

  const is429 =
    status === 429 ||
    /\b429\b/.test(raw) ||
    raw.includes('resource_exhausted') ||
    raw.includes('rate limit') ||
    raw.includes('too many requests');

  const is404Model =
    status === 404 ||
    ((/\b404\b/.test(raw) || raw.includes('not_found')) && raw.includes('model'));

  return {
    shouldFallback: is503 || is429 || is404Model,
    is503,
    is429,
  };
}

export async function generateRoast(
  rawApiKey: string,
  personaId: RoastPersonaId,
  promptContext: Record<string, unknown>
): Promise<RoastPayload> {
  const storedKey = (() => {
    try {
      return window.localStorage.getItem('gemini_api_key')?.trim() ?? '';
    } catch {
      return '';
    }
  })();

  const userKey = (rawApiKey || storedKey).trim().replace(/^["']|["']$/g, '');
  if (!userKey) {
    throw new Error('Please enter and save your Gemini API key first.');
  }

  const persona = ROAST_PERSONAS.find((p) => p.id === personaId) ?? ROAST_PERSONAS[0];
  const ai = new GoogleGenAI({ apiKey: userKey });

  const systemInstruction = `You are a brutally honest principal engineer and code critic adopting the selected persona. Do NOT be polite or give generic praise. Be brutally honest, witty, and sarcastic based strictly on the provided commit messages (quote their actual lazy commits like 'fix' or 'update' if present), missing files (like missing tests, CI, or .gitignore), and real repository structure. Respond ONLY in English.

Selected Persona: ${PERSONA_STYLE[persona.id]}

STRICT CONTENT DEPTH RULES FOR THE 4-FILE FIX PACK:
Every single one of the 4 generated Markdown files (readmeMd, claudeMd, architectureMd, contributingMd) MUST be deep, comprehensive, production-grade, and visually rich—NEVER short, lazy, truncated, or generic.
- Target a MINIMUM of 150–250+ lines per file (each file must read like a flagship open-source repository's actual documentation).
- Ground EVERY path, dependency, script, command, language, and configuration detail strictly in the provided GitHub telemetry (fileTreeTop100, manifestSnippet, envExampleSnippet, primaryLanguage, last10CommitMessages, topics, license, defaultBranch, owner, repo). Do not invent unrelated tech stacks.

1. readmeMd (README.md — Visually Stunning, Designer-Grade Open-Source Standard, min 150–250+ lines):
   - 1) Dynamic Hero Banner (SVG): Start the README.md with a centered <div align="center"> block containing a dynamic gradient SVG header banner using capsule-render tailored to the repository's actual name and tagline:
     <img src="https://capsule-render.vercel.app/api?type=waving&color=0:F97316,50:EA580C,100:18181B&height=210&section=header&text=REPO_NAME_URL_ENCODED&fontSize=50&fontColor=ffffff&animation=fadeIn&fontAlignY=38&desc=SHORT_TAGLINE_URL_ENCODED&descAlignY=60&descSize=16" alt="Repository Banner" width="100%" />
   - 2) Animated Typing SVG Tagline: Right below the banner inside the same <div align="center"> block, include an animated readme-typing-svg summarizing 2–3 core superpowers of the repo (separated by ; and URL-encoded):
     <img src="https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=600&size=18&pause=1000&color=FB923C&center=true&vCenter=true&width=680&lines=Superpower+One;Superpower+Two;Superpower+Three" alt="Typing SVG" />
   - 3) High-Contrast for-the-badge Shields & Quick Nav: Inside the centered block, include sleek style=for-the-badge shields.io badges for the repo's real primary language, license, GitHub stars, and build status, followed by clean anchor navigation links:
     [✨ Features](#-features) • [🏗️ Architecture](#️-architecture) • [⚡ Quick Start](#-quick-start) • [📁 Project Structure](#-project-structure) • [⚙️ Configuration](#️-configuration) • [🗺️ Roadmap](#️-roadmap)
   - 4) Rich HTML/Markdown Layout Components:
     * ## ✨ Features & Overview: Rich bullet points with **bold lead-ins** AND a structured Markdown **Features Breakdown** table with emojis (| Feature | Module | Description |).
     * ## 🧰 Tech Stack: Structured Markdown table with emojis (| Layer | Technology | Purpose |) mapped from manifestSnippet and fileTreeTop100.
     * ## 📁 Project Structure: Wrap the deep-dive ASCII folder tree (├── src/... with inline # comments explaining every folder/file) inside a clean <details><summary>📂 Click to expand full repository file tree</summary> ... </details> collapsible section.
     * ## ⚡ Quick Start & Usage: Step-by-step copy-pasteable bash code blocks, realistic code/CLI usage snippet tailored to the repo's actual language, PLUS a <details><summary>⚙️ Environment Setup & Configuration Options</summary> collapsible section containing a structured Markdown table with emojis (| Variable | Required | Default | Description |) populated from envExampleSnippet if present or inferred from the stack.
     * ## 🗺️ Roadmap & ## 📄 License sections with - [x] / - [ ] items.
   - 5) Footer Wave: End the README.md with a centered <div align="center"> matching capsule-render footer wave:
     <img src="https://capsule-render.vercel.app/api?type=waving&color=0:18181B,50:EA580C,100:F97316&height=120&section=footer" alt="Footer Wave" width="100%" />

2. claudeMd (CLAUDE.md — Deep AI-Agent Context & Rules, min 150–250+ lines):
   - Written specifically for AI coding agents (Claude Code, Cursor, Windsurf).
   - ## Tech Stack & Build Commands: Exact dev, build, test, and lint commands derived from the repo's manifest/files, plus runtime/version constraints.
   - ## Architectural Boundaries: Clear separation of concerns (UI vs services vs backend/data layers, side effects, API boundaries).
   - ## Strict Coding Conventions & Guardrails: Concrete rules for naming, TypeScript/language strictness, error handling, state management, and security hygiene.
   - ## File-by-File Map: Comprehensive Markdown table mapping the actual fetched files/directories to their exact responsibilities.
   - ## Common Pitfalls to Avoid: Actionable anti-patterns grounded in the repo's actual codebase, dependencies, and commit history.

3. architectureMd (ARCHITECTURE.md — System Design & Blueprint, min 150–250+ lines):
   - ## High-Level System Overview: Deep explanation of design goals, runtime topology, and request lifecycle.
   - ## System Architecture & Data Flow: Include a clean Mermaid.js flowchart or sequence diagram (\`\`\`mermaid) AND/OR a detailed ASCII diagram showing real modules and end-to-end data flow.
   - ## Core Modules & Responsibilities: Detailed breakdown referencing the real paths from fileTreeTop100.
   - ## State & Data Schema: Document core domain types/models, API payloads, client/server state, and storage/caching strategies.
   - ## Security & Performance Considerations: Concrete guidance on auth/secrets, validation, rate limiting, caching, and bundle/runtime optimization tailored to the stack.

4. contributingMd (CONTRIBUTING.md — Complete Contributor Playbook, min 150–250+ lines):
   - ## Code of Conduct: Clear behavioral expectations and collaboration standards.
   - ## Local Development Setup: Step-by-step prerequisites, fork/clone workflow, dependency install, env configuration, and pre-PR verification commands.
   - ## Branch Naming Conventions: Explicit prefixes (feat/, fix/, docs/, refactor/, chore/) with real examples and a summary table.
   - ## Conventional Commit Guidelines: Full Conventional Commits spec (feat:, fix:, docs:, refactor:, test:, chore:) with good vs. bad commit examples (explicitly roasting/referencing bad habits if seen in last10CommitMessages).
   - ## Pull Request Checklist: Detailed - [ ] checklist covering tests, lint, docs, and scope.
   - ## How to Report Bugs & Request Features: Structured guide with reproduction steps, environment details, and expected vs. actual behavior.`;

  const contents = `Here is the live GitHub repository telemetry to roast and fix. Generate the full savage roast and all 4 comprehensive 150-250+ line Fix Pack Markdown files:\n\n${JSON.stringify(
    promptContext,
    null,
    2
  )}`;

  const requestConfig = {
    systemInstruction,
    maxOutputTokens: 24576,
    responseMimeType: 'application/json',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        roastScore: {
          type: Type.STRING,
          description:
            'Honest 0-100 rating with witty persona-matched title, e.g. "14/100 - Certified Spaghetti Chef".',
        },
        roastPoints: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description:
            '4 to 5 sharp, specific roast bullet points referencing actual files, commit messages, and documentation status.',
        },
        fixPack: {
          type: Type.OBJECT,
          properties: {
            readmeMd: {
              type: Type.STRING,
              description:
                'Visually stunning, designer-grade 150-250+ line README.md starting with <div align="center"> capsule-render SVG hero banner, readme-typing-svg animated tagline, for-the-badge shields.io badges, anchor nav links, emoji Markdown tables (Tech Stack, Features, Config), <details><summary> collapsible file tree & env setup, language-specific code snippet, Roadmap, License, and capsule-render footer wave.',
            },
            claudeMd: {
              type: Type.STRING,
              description:
                'Comprehensive 150-250+ line CLAUDE.md for AI coding agents (Claude Code, Cursor, Windsurf) covering Tech Stack & Build Commands, Architectural Boundaries, Strict Coding Conventions & Guardrails, File-by-File Map, and Common Pitfalls to Avoid.',
            },
            architectureMd: {
              type: Type.STRING,
              description:
                'Comprehensive 150-250+ line ARCHITECTURE.md with High-Level System Overview, Mermaid.js flowchart/sequence diagram (```mermaid) and/or ASCII diagram, Core Modules & Responsibilities, State & Data Schema, and Security & Performance Considerations.',
            },
            contributingMd: {
              type: Type.STRING,
              description:
                'Comprehensive 150-250+ line CONTRIBUTING.md with Code of Conduct, Local Development Setup, Branch Naming Conventions (feat/, fix/, docs/), Conventional Commit Guidelines, Pull Request Checklist, and Bug Reporting guide.',
            },
          },
          required: ['readmeMd', 'claudeMd', 'architectureMd', 'contributingMd'],
        },
      },
      required: ['roastScore', 'roastPoints', 'fixPack'],
    },
  };

  let lastError: unknown = null;
  let saw503OrBusy = false;

  for (let i = 0; i < MODEL_FALLBACK_CHAIN.length; i += 1) {
    const model = MODEL_FALLBACK_CHAIN[i];
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: requestConfig,
      });

      const rawText = response.text;
      if (!rawText) {
        throw new Error('Gemini API returned an empty response.');
      }

      const parsed = parseJsonResponse(rawText) as {
        roastScore?: string;
        roastPoints?: string[];
        fixPack?: {
          readmeMd?: string;
          claudeMd?: string;
          architectureMd?: string;
          contributingMd?: string;
        };
      };

      const fixPack = parsed.fixPack;
      if (
        !fixPack?.readmeMd ||
        !fixPack?.claudeMd ||
        !fixPack?.architectureMd ||
        !fixPack?.contributingMd
      ) {
        throw new Error('Gemini returned an incomplete Fix Pack response. Please retry the roast.');
      }

      return {
        roastScore: String(parsed.roastScore || '0/100 - Unroastable Mystery'),
        roastPoints: Array.isArray(parsed.roastPoints) ? parsed.roastPoints.slice(0, 6).map(String) : [],
        personaLabel: persona.label,
        fixPack: {
          readmeMd: String(fixPack.readmeMd),
          claudeMd: String(fixPack.claudeMd),
          architectureMd: String(fixPack.architectureMd),
          contributingMd: String(fixPack.contributingMd),
        },
      };
    } catch (err) {
      lastError = err;
      const { shouldFallback, is503, is429 } = isTransientOrModelFallbackError(err);
      if (is503 || is429) {
        saw503OrBusy = true;
      }

      const hasNextModel = i < MODEL_FALLBACK_CHAIN.length - 1;
      if (shouldFallback && hasNextModel) {
        console.warn(`[GitRoast] Model "${model}" unavailable (${is503 ? 503 : is429 ? 429 : 404}); retrying with "${MODEL_FALLBACK_CHAIN[i + 1]}"...`);
        continue;
      }

      console.error('[GitRoast Gemini Error]', err);
      if (saw503OrBusy && (is503 || is429)) {
        throw new Error(HIGH_DEMAND_503_MESSAGE);
      }
      throw new Error(extractRawErrorMessage(err));
    }
  }

  if (saw503OrBusy) {
    throw new Error(HIGH_DEMAND_503_MESSAGE);
  }
  throw new Error(extractRawErrorMessage(lastError));
}
