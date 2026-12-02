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

export async function generateRoast(
  rawApiKey: string,
  personaId: RoastPersonaId,
  promptContext: Record<string, unknown>
): Promise<RoastPayload> {
  const userKey = rawApiKey.trim().replace(/^["']|["']$/g, '');
  if (!userKey) {
    throw new Error('Please enter and save your Gemini API key first.');
  }

  const response = await fetch('/api/roast', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-gemini-api-key': userKey,
    },
    body: JSON.stringify({
      personaId,
      promptContext,
    }),
  });

  const payload = (await response.json().catch(() => null)) as
    | (RoastPayload & { error?: string })
    | { error?: string }
    | null;

  if (!response.ok) {
    throw new Error(
      payload?.error || `Roast request failed with status ${response.status}.`
    );
  }

  if (!payload || !('fixPack' in payload)) {
    throw new Error('Server returned an invalid roast payload.');
  }

  return payload;
}
