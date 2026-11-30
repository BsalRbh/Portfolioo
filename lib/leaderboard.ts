// Shared by the game leaderboards (aviary in the terminal, Tempo Dash):
// name validation, profanity filter and a tiny per-instance rate limiter.
import {
  RegExpMatcher,
  englishDataset,
  englishRecommendedTransformers,
  parseRawPattern,
} from "obscenity";
import { ROMAN_NEPALI_ROOTS, ROMAN_NEPALI_ACRONYMS, DEVANAGARI_ROOTS } from "@/lib/profanity-ne";

// ASCII alphanumerics + a few separators, OR Devanagari script (U+0900–U+097F).
export const NAME_RE = /^[A-Za-z0-9 _.\-ऀ-ॿ]{3,12}$/;

// English + Roman-Nepali roots share the same transformer pipeline
// (leet/skip-non-alphabetic/collapse-duplicates/lowercase), so a name
// like "r4ndi" or "r.a.n.d.i" is normalized before matching.
const nepaliExtended = ROMAN_NEPALI_ROOTS.reduce(
  (ds, root) => ds.addPhrase((p) => p.addPattern(parseRawPattern(root))),
  englishDataset,
);

const profanity = new RegExpMatcher({
  ...nepaliExtended.build(),
  ...englishRecommendedTransformers,
});

// Word-boundary check for short Roman acronyms ("mc", "bc"), so we
// don't false-positive on names like "mcray" or "bcube".
const ACRONYM_RE = new RegExp(
  `(?:^|[^a-z])(${ROMAN_NEPALI_ACRONYMS.map((a) => a.toLowerCase()).join("|")})(?:$|[^a-z])`,
  "i",
);

// obscenity's skipNonAlphabetic transformer is disabled upstream, so
// "r.a.n.d.i" / "m u j i" / "l_o_d_a" slip through. Re-check with the
// allowed separators stripped; acronyms then must equal the whole name
// ("m.c" → "mc") so joined words like "Mac Bcube" don't trip them.
const SEPARATORS_RE = /[\s._\-]+/g;
const ACRONYM_SET = new Set(ROMAN_NEPALI_ACRONYMS.map((a) => a.toLowerCase()));

function matches(text: string): boolean {
  if (profanity.hasMatch(text)) return true;
  for (const root of DEVANAGARI_ROOTS) {
    if (text.includes(root)) return true;
  }
  return false;
}

export function isProfane(input: string): boolean {
  if (matches(input)) return true;
  if (ACRONYM_RE.test(input.toLowerCase())) return true;
  const joined = input.replace(SEPARATORS_RE, "");
  if (joined !== input) {
    if (matches(joined)) return true;
    if (ACRONYM_SET.has(joined.toLowerCase())) return true;
  }
  return false;
}

/** Silent substitution: flagged names save as "Anonymous" without telling the player. */
export function cleanName(name: string): string {
  const trimmed = name.trim();
  return isProfane(trimmed) ? "Anonymous" : trimmed;
}

/**
 * Re-filter names on read so rows saved before a wordlist update are
 * masked too — the DB keeps the original, the API never returns it.
 */
export function cleanRows<T extends { name: string }>(rows: T[]): T[] {
  return rows.map((r) => ({ ...r, name: cleanName(r.name) }));
}

// Tiny per-instance rate limiter. Edge instances are ephemeral, so this only
// blunts naive abuse — a determined attacker can still spam. Good enough for
// a personal portfolio.
const HITS = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 10;

export function rateLimited(req: Request): boolean {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
  const now = Date.now();
  const slot = HITS.get(ip);
  if (!slot || slot.resetAt < now) {
    HITS.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  slot.count++;
  return slot.count > MAX_PER_WINDOW;
}
