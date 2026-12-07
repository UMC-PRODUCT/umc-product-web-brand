const HANGUL_SYLLABLE_START = 0xac00
const HANGUL_SYLLABLE_END = 0xd7a3
const FINAL_CONSONANT_CYCLE = 28

const LETTER_NAMES_WITH_FINAL_CONSONANT = new Set(["L", "M", "N", "R"])
const DIGIT_NAMES_WITH_FINAL_CONSONANT = new Set(["0", "1", "3", "6", "7", "8"])
const WORD_ENDINGS_WITH_FINAL_CONSONANT = /(?:[blmnp]|ng)$/

function isHangulSyllable(code: number) {
  return code >= HANGUL_SYLLABLE_START && code <= HANGUL_SYLLABLE_END
}

function endsWithFinalConsonant(word: string) {
  const last = word.at(-1)
  if (last === undefined) return false

  const code = last.charCodeAt(0)
  if (isHangulSyllable(code)) {
    return (code - HANGUL_SYLLABLE_START) % FINAL_CONSONANT_CYCLE !== 0
  }
  if (/\d/.test(last)) return DIGIT_NAMES_WITH_FINAL_CONSONANT.has(last)
  if (/[A-Z]/.test(last)) return LETTER_NAMES_WITH_FINAL_CONSONANT.has(last)
  return WORD_ENDINGS_WITH_FINAL_CONSONANT.test(word)
}

export function withTopicParticle(word: string) {
  const trimmed = word.trimEnd()
  return `${trimmed}${endsWithFinalConsonant(trimmed) ? "은" : "는"}`
}
