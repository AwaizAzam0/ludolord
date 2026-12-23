const PRIMARY_WORD_MAP: Record<string, number> = {
  '1': 1,
  one: 1,
  won: 1,
  ek: 1,
  uno: 1,

  '2': 2,
  two: 2,
  too: 2,
  tu: 2,
  dos: 2,

  '3': 3,
  three: 3,
  tree: 3,
  free: 3,
  teen: 3,
  tres: 3,

  '4': 4,
  four: 4,
  fore: 4,
  char: 4,
  cuatro: 4,

  '5': 5,
  five: 5,
  hive: 5,
  fife: 5,
  paanch: 5,
  panch: 5,
  cinco: 5,

  '6': 6,
  six: 6,
  sicks: 6,
  sick: 6,
  sex: 6,
  sax: 6,
  chakka: 6,
  chhakka: 6,
  chhe: 6,
  seis: 6,
};

const SOLE_HOMOPHONE_MAP: Record<string, number> = {
  to: 2,
  do: 2,
  for: 4,
};

/**
 * Extracts a dice value (1..6) from a spoken speech transcript.
 * Scans from the end of the transcript so phrases like "roll six" or "give me five"
 * resolve to the most recently spoken number.
 */
export function parseSpokenDiceValue(transcript: string): number | null {
  const cleaned = transcript
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim();

  if (!cleaned) return null;

  const tokens = cleaned.split(/\s+/).filter(Boolean);
  for (let i = tokens.length - 1; i >= 0; i--) {
    const val = PRIMARY_WORD_MAP[tokens[i]];
    if (val !== undefined) return val;
  }

  // Contextual homophones ("to" = 2, "for" = 4) only match when spoken directly
  if (tokens.length === 1 && SOLE_HOMOPHONE_MAP[tokens[0]] !== undefined) {
    return SOLE_HOMOPHONE_MAP[tokens[0]];
  }
  if (
    tokens.length === 2 &&
    (tokens[0] === 'number' || tokens[0] === 'roll') &&
    SOLE_HOMOPHONE_MAP[tokens[1]] !== undefined
  ) {
    return SOLE_HOMOPHONE_MAP[tokens[1]];
  }

  return null;
}
