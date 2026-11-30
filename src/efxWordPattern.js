// What a word of EFX is, for an editor: a name, such as a keyword, the name of a function, a node id
// or a rule id (count, starts-with, ND-Root, R-AAA-001); a field id, which may hold its part in
// parentheses (BT-26(m)-Lot); a variable with its `$`. A word ends where the lexer's token ends in an
// expression: a dash goes on a name only as the lexer reads it there, so that `BT-26(m)-Lot-1` is a
// field id, a minus and a number. A word is also the start of one as it is typed: `starts-`, `BT-26(`,
// `BT-26(m)-`, as a dash or a dot at the end of the text, where the cursor is, is the start of what
// follows it. A number starts no word.
//
// The versions read names apart. In EFX-2, the dashes of a name may be followed by digits (`x-1` is a
// name), and its dots too, as in an asset name of a code (indicator.true); a field id without a part
// and a node id are names; a variable is a `$` and a name. In EFX-1, the dashes of a name are followed
// by letters only (`x-1` is a subtraction); a field id is read apart, with or without a part, and so is
// a node id whose name starts with a digit; the name of a variable has no dash.
//
// A pattern knows nothing of where it is, and some names outside expressions are read otherwise by
// the lexer; there a word is what an expression would read. In EFX-1, the name of an asset in a
// label may have a dash before a digit, two dashes, or a dash at its end
// (`#{auxiliary|text|foo-1}`, `foo--bar`, `foo-`), which an expression reads as a subtraction: the
// word ends at the dash, `foo`. In EFX-2, the name of a stage in its heading may start with a digit
// or have two dashes (`--- STAGE 1a ---`, `foo--bar`): the word ends at the dash, `foo`, and no
// word starts at the digit of `1a`, where a search finds the word `a`; and a range of notice
// subtypes after IN, which the lexer reads as two subtypes and a dash (`E1-E6`), is one word. The
// `#` of an outline tag, of a shorthand label or of the name of a part of the header section
// (`#notice-info`, `#value`, `#HEADING`) is not part of the word, since the `#` of an outline marker
// can be followed by a word, as in `#DISPLAY`; and in the name of a tag the word stops at two dashes,
// or at a dash at its end, as in an expression (`#foo--bar` gives `foo` and `bar`, `#foo-` gives
// `foo`). EFX-1 has no completions, and no item of EFX-2 is the name of a stage, a notice subtype,
// a tag or a shorthand label; the completions offer the names of the header's parts, and #include,
// with their `#` (src/efx2/completion/EfxCompletions.js). But where a word ends there can change
// what Ctrl+Space offers after it, as `WITH` after `#foo--`.
//
// The patterns are written by hand, not made from the lexer's rules: a regular expression takes the
// first of its alternatives that matches, where the lexer takes the longest token; and an editor
// applies the pattern to a word as it is typed, which no rule of the lexer reads. The test of the
// words (test/words.js) ties them to the lexer of each version: each must match every name, id and
// variable the lexer reads, and every start of one, whole, and stop where the lexer's token stops in
// an expression; and it pins the names read otherwise.

// The id of a business term, which starts a field id.
const BT_ID = String.raw`(?:BT|OPP|OPT|OPA)-\d+`;
// The part of a field id, also as it is typed: `(`, `(m`, `(B`, `(BT-0`, then its `)`.
const PART = String.raw`\((?:B(?:T(?:-\d*)?)?|[a-z])?\)?`;
// The rest of a field id, or of a name of EFX-1: each dash followed by a letter.
const LETTERED_PARTS = String.raw`(?:-[A-Za-z_]\w*)*`;
// A dash, or a dot, at the end of the text, as typed before what follows it.
const TYPED_DASH = String.raw`(?:-(?![\s\S]))?`;
const TYPED_DASH_OR_DOT = String.raw`(?:[-.](?![\s\S]))?`;

/** The source of the pattern of a word, by version. */
export const WORDS = Object.freeze({
  2: String.raw`\$?(?:${BT_ID}${PART}${LETTERED_PARTS}${TYPED_DASH}|[A-Za-z_]\w*(?:[-.]\w+)*${TYPED_DASH_OR_DOT})`,
  1: String.raw`${BT_ID}(?:${PART})?${LETTERED_PARTS}${TYPED_DASH}|ND-\d[0-9A-Za-z]*|[A-Za-z_]\w*${LETTERED_PARTS}${TYPED_DASH}|\$[A-Za-z_]\w*`,
});

/**
 * The pattern of a word of EFX, as an editor finds the word at a position: the word that completions
 * replace, and that the editor highlights elsewhere. The version is 2, unless the options say
 * `{ version: 1 }`; any other version is refused with a RangeError.
 */
export function efxWordPattern({ version = 2 } = {}) {
  if (WORDS[version] === undefined) {
    throw new RangeError(`Unknown version of EFX: ${version}. The versions are ${Object.keys(WORDS).join(", ")}.`);
  }
  return new RegExp(WORDS[version]);
}
