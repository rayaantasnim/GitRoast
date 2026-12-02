# CLAUDE.md - AI Agent Guidelines for GitRoast

## Tech Stack
- TypeScript 7+, React 19, Vite, Tailwind CSS 4
- Google Gemini API (`@google/genai`)
- Lucide React for UI iconography

## Code Conventions
- Strict TypeScript: No `any` types unless interfacing with raw untyped API payloads.
- Components must be functional, typed with explicit props interfaces, and kept in `src/components/`.
- Services interacting with external APIs (GitHub, Gemini) belong in `src/services/`.
- Keep styling inline with Tailwind utility classes matching the modern spatial dark-mode aesthetic.

## Directory Map
- `src/components/`: UI components (ApiKeyPopover, RoastCard, Tilt3DCard, etc.)
- `src/services/`: API integration clients (gemini.ts, github.ts)
- `src/types.ts`: Global TypeScript interfaces and types
- `src/App.tsx`: Main application orchestrator