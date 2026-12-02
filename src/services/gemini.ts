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
    tagline: 'Judges if this repo gets you hired or instantly tossed in the trash.',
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

export async function generateClientRoast(
  apiKey: string,
  personaId: RoastPersonaId,
  promptContext: Record<string, unknown>
): Promise<RoastPayload> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error('Please enter and save your Gemini API key first.');
  }

  const persona = ROAST_PERSONAS.find((p) => p.id === personaId) ?? ROAST_PERSONAS[0];
  const ai = new GoogleGenAI({ apiKey: trimmedKey });

  const systemInstruction = `You are a brutally honest code reviewer adopting the selected persona. Do NOT be polite or give generic praise. Be brutally honest, witty, and sarcastic based strictly on the provided commit messages (quote their actual lazy commits like 'fix' or 'update' if present), missing files (like missing tests or .gitignore), and repo structure. Respond ONLY in English.

Selected Persona: ${PERSONA_STYLE[persona.id]}

Output requirements (strict JSON matching the responseSchema):
- roastScore: String formatted like "14/100 - Certified Spaghetti Chef" (honest 0-100 score + witty persona-matched title).
- roastPoints: Array of 4-5 sharp, specific roast bullet points referencing their actual files, commit messages, or MISSING_README status.
- fixPack: An object containing 4 complete, tailored, production-grade Markdown files based on the repo's actual codebase:
  - readmeMd: Complete README.md with shields.io badges, overview, features, tech stack, and setup steps.
  - claudeMd: Complete CLAUDE.md defining AI agent rules, coding conventions, tech stack, and directory map for Claude Code / Cursor.
  - architectureMd: Complete ARCHITECTURE.md with system overview, data flow, component breakdown, and an ASCII or Mermaid.js diagram.
  - contributingMd: Complete CONTRIBUTING.md with PR workflow, branch naming, and code standards.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Here is the live GitHub repository telemetry to roast and fix:\n\n${JSON.stringify(
        promptContext,
        null,
        2
      )}`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            roastScore: {
              type: Type.STRING,
              description: 'String rating out of 100 with title, e.g. "14/100 - Certified Spaghetti Chef".',
            },
            roastPoints: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '4 to 5 sharp, specific roast bullet points referencing actual files and commits.',
            },
            fixPack: {
              type: Type.OBJECT,
              properties: {
                readmeMd: {
                  type: Type.STRING,
                  description: 'Complete README.md with shields.io badges, overview, features, tech stack, and setup steps.',
                },
                claudeMd: {
                  type: Type.STRING,
                  description: 'Complete CLAUDE.md defining AI agent rules, coding conventions, tech stack, and directory map.',
                },
                architectureMd: {
                  type: Type.STRING,
                  description: 'Complete ARCHITECTURE.md with system overview, data flow, component breakdown, and an ASCII or Mermaid.js diagram.',
                },
                contributingMd: {
                  type: Type.STRING,
                  description: 'Complete CONTRIBUTING.md with PR workflow, branch naming, and code standards.',
                },
              },
              required: ['readmeMd', 'claudeMd', 'architectureMd', 'contributingMd'],
            },
          },
          required: ['roastScore', 'roastPoints', 'fixPack'],
        },
      },
    });

    const rawText = response.text;
    if (!rawText) {
      throw new Error('Gemini returned an empty response. Please try again.');
    }

    const parsed = JSON.parse(rawText) as {
      roastScore: string;
      roastPoints: string[];
      fixPack: {
        readmeMd: string;
        claudeMd: string;
        architectureMd: string;
        contributingMd: string;
      };
    };

    return {
      roastScore: String(parsed.roastScore || '0/100 - Unroastable Mystery'),
      roastPoints: Array.isArray(parsed.roastPoints) ? parsed.roastPoints.slice(0, 6) : [],
      personaLabel: persona.label,
      fixPack: {
        readmeMd: String(parsed.fixPack?.readmeMd || ''),
        claudeMd: String(parsed.fixPack?.claudeMd || ''),
        architectureMd: String(parsed.fixPack?.architectureMd || ''),
        contributingMd: String(parsed.fixPack?.contributingMd || ''),
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (
      message.includes('API_KEY_INVALID') ||
      message.includes('API key not valid') ||
      message.includes('400') ||
      message.includes('403') ||
      message.includes('PERMISSION_DENIED')
    ) {
      throw new Error(
        'Your Gemini API key appears invalid or lacks permission. Please verify it in the API Key settings bar above.'
      );
    }
    if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
      throw new Error(
        'Gemini API quota limit reached for your key. Please wait a moment and try again.'
      );
    }
    throw new Error(message || 'Failed to generate roast from Gemini.');
  }
}
