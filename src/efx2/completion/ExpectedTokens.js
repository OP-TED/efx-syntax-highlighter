// What the parser can take at a position of an editor's text: the tokens it is asked about and the
// words the lexer reads there as tokens it can take. The text before the position is parsed as the
// editor parses it, reusing the editor's tree, with the tokenizer wrapped: where a parse stack
// stands at the position, the wrapper asks it which tokens it can take (Stack.canShift) and which
// mode the lexer is in there (the top of the stack of modes the parser keeps), whose words
// (generated/words.js) are those the lexer reads there. The parse is strict, so every stack asked is
// one of the parser's own readings of the text and never one of its recoveries from an error: after
// an error the parser takes nothing.
//
// After a bracket and a colon, the property that follows decides how the lexer gives a field before
// the bracket (src/efx2/lexerOptions.js): a privacy property makes the bracket the field's. As the
// text is cut at the position, no property follows there, so the text is also read as if a privacy
// property did, and the parser's readings of both are kept.

import { syntaxTree } from '@codemirror/language';
import { TreeFragment } from '@lezer/common';
import { ExternalTokenizer } from '@lezer/lr';
import { modeWords } from '../generated/words.js';
import { lexerModes, modeAt } from '../lexer.js';
import * as terms from '../parser.terms.js';

// The end of a text that a privacy property could follow, after the bracket of a field, and one such property.
const AFTER_BRACKET_AND_COLON = /\]\s*:$/;
const PRIVACY_PROPERTY = 'isMasked';

export class ExpectedTokens {
  // One for each time a parse stack at the position is tokenized: the words its lexer mode reads
  // as tokens it can take, and the tokens asked about that it can take.
  #readings = [];

  /** What a language's parser can take at a position of an editor state, asked about some tokens. */
  constructor(parser, state, pos, tokens) {
    const probe = new ExternalTokenizer((input, stack) => {
      if (input.pos === pos) {
        this.#readings.push(ExpectedTokens.#reading(modeAt(input, stack), stack, tokens));
      }
      lexerModes.token(input, stack);
    }, { contextual: true });
    const configured = parser.configure({ strict: true, tokenizers: [{ from: lexerModes, to: probe }] });
    const before = state.doc.sliceString(0, pos);
    const texts = AFTER_BRACKET_AND_COLON.test(before) ? [before, before + PRIVACY_PROPERTY] : [before];
    for (const text of texts) {
      const parse = configured.startParse(text, ExpectedTokens.#fragments(state, pos));
      try {
        while (parse.advance() === null) {
          // On to the end of the text, or to the first error.
        }
      } catch (error) {
        if (!(error instanceof SyntaxError)) {
          throw error;
        }
      }
    }
  }

  /** Whether the parser can take the token there. */
  has(token) {
    return this.#readings.some(({ tokens }) => tokens.has(token));
  }

  /** The words the lexer reads there as tokens the parser can take, each once. */
  words() {
    return [...new Set(this.#readings.flatMap(({ words }) => words))];
  }

  static #reading(mode, stack, tokens) {
    const words = [...modeWords.get(mode) ?? []].filter(([, type]) => terms[type] !== undefined
      && stack.canShift(terms[type])).map(([word]) => word);
    return { words, tokens: new Set(tokens.filter((token) => stack.canShift(token))) };
  }

  /** The editor's tree before the position, for the parse to reuse. */
  static #fragments(state, pos) {
    const cut = { fromA: pos, toA: state.doc.length, fromB: pos, toB: pos };
    return TreeFragment.applyChanges(TreeFragment.addTree(syntaxTree(state)), [cut]);
  }
}
