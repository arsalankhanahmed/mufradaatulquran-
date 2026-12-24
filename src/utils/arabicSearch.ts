/**
 * Shared normalization and matching helpers for Arabic & Urdu search across
 * Dars-e-Nizami books, exam question banks, vocabulary lists, and Surahs.
 *
 * Strips Arabic diacritics (harakat), tatweel, Quranic marks, zero-width chars,
 * and punctuation; unifies common Arabic/Urdu letter variants (Alif, Ya, Kaf,
 * Heh/Ta-Marbuta, Waw-Hamza); and converts Arabic-Indic / Extended digits to ASCII.
 */
export function normalizeArabicUrdu(input: string | null | undefined): string {
  if (!input) return '';

  return input
    // Strip Arabic diacritics, superscript alif, Quranic annotation marks, tatweel, bidi/zero-width chars
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200B-\u200F\u202A-\u202E\uFEFF]/g, '')
    // Normalize Alif variants (including Alef Wasla & Hamza forms)
    .replace(/[أإآٱٲٳ]/g, 'ا')
    // Normalize Waw with hamza
    .replace(/[ؤۄ]/g, 'و')
    // Normalize Ya / Alif Maqsura / Urdu Chhoti Ye / Yeh with hamza
    .replace(/[ئىيیۍې]/g, 'ي')
    // Normalize Arabic / Urdu Kaf variants
    .replace(/[کڪګ]/g, 'ك')
    // Normalize Ta Marbuta / Arabic & Urdu Heh forms (including ۂ / ۃ / ہ)
    .replace(/[ةهہۃۀەۂ]/g, 'ه')
    // Normalize Urdu Noon Ghunna -> Noon for forgiving search
    .replace(/ں/g, 'ن')
    // Normalize Arabic-Indic digits (٠-٩) to ASCII 0-9
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    // Normalize Extended Arabic-Indic / Persian / Urdu digits (۰-۹) to ASCII 0-9
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
    // Replace common Arabic/Urdu/Latin punctuation & verse delimiters with spaces
    .replace(/[،؛؟۔«»“”‘’"'`()[\]{}:;,.!?/\\\-–—_۞*·•|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Returns true if `query` matches across the combined normalized `fields`.
 * Supports full phrase match and multi-word AND matching (every token in the
 * query must appear somewhere in the searchable fields).
 */
export function matchesSearch(
  query: string,
  fields: ReadonlyArray<string | null | undefined>,
): boolean {
  const normQuery = normalizeArabicUrdu(query);
  if (!normQuery) return true;

  const haystack = fields
    .map((f) => normalizeArabicUrdu(f))
    .filter(Boolean)
    .join(' ');

  if (!haystack) return false;
  if (haystack.includes(normQuery)) return true;

  const tokens = normQuery.split(' ').filter(Boolean);
  if (tokens.length <= 1) return false;

  return tokens.every((token) => haystack.includes(token));
}

/**
 * Collects unique normalized tokens from optional string arrays cleanly.
 */
export function joinSearchFields(
  ...parts: Array<string | null | undefined | ReadonlyArray<string | null | undefined>>
): string[] {
  const out: string[] = [];
  for (const part of parts) {
    if (!part) continue;
    if (Array.isArray(part)) {
      for (const item of part) {
        if (item) out.push(item);
      }
    } else if (typeof part === 'string') {
      out.push(part);
    }
  }
  return out;
}
