# ARCHITECTURE.md - GitRoast

## System Overview
GitRoast is a client-side single-page application (SPA) built with React and TypeScript, leveraging Vite for lightning-fast module bundling. It communicates directly with the GitHub REST API to fetch repository telemetry and passes structured context to the Google Gemini API to generate brutal roasts and automated documentation fix packs.

```mermaid
graph TD
    A[User Input: GitHub URL] --> B[src/services/github.ts]
    B -->|Fetch Repo Data & Commits| C[GitHub REST API]
    C -->|Return Metadata & Commit Tree| B
    B --> D[src/App.tsx]
    D --> E[src/services/gemini.ts]
    E -->|Analyze Telemetry Prompt| F[Google Gemini API]
    F -->|Return Roast & FixPack| D
    D --> G[UI Render: RoastCard & MarkdownPreview]
```

## Component Breakdown
- **GitHub Service (`github.ts`)**: Parses repository owner and name from arbitrary URLs and fetches public repository details and recent commit messages.
- **Gemini Service (`gemini.ts`)**: Constructs prompts containing repo telemetry and requests structured Markdown and scoring.
- **UI Layer (`src/components/`)**: Features 3D tilt cards, spatial backdrops, API key management popovers, and interactive markdown previews.