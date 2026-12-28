const MARKS = /\p{Diacritic}/gu;

/** Letters that hold no separate mark, so they need a spelling of their own. */
const PLAIN_LETTERS: Record<string, string> = { ł: "l", ø: "o", đ: "d", ı: "i", ß: "ss", æ: "ae", œ: "oe" };
const LETTERS_WITHOUT_MARKS = /[łøđıßæœ]/g;

/** Small letters without marks, the way a search compares names. */
export function plain(text: string): string {
  return text
    .normalize("NFD")
    .replace(MARKS, "")
    .toLowerCase()
    .replace(LETTERS_WITHOUT_MARKS, (letter) => PLAIN_LETTERS[letter]);
}
