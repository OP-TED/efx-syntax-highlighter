// What the editor offers at the cursor, for the language of one kind of EFX text: the words the
// lexer reads there as tokens the parser can take (ExpectedTokens), as the toolkit's completion list
// describes them (CompletionItems); the field and node ids the application gives (efxSymbols) where
// the parser takes one; and the variables of the text (Variables) where it takes a `$`. The items
// replace the word before the cursor: a name, a field id with its part in parentheses (BT-26(m)-Lot)
// or a variable with its `$`; or the word with the `#` before it, where it starts a word that the
// parser can take at the `#`, as the names of the parts of the header section (#HEADING) and
// #include. Nothing is offered inside a comment or a string. Template text takes any word, so
// where it can go the items are offered only when asked for, not while typing.
//
// The items are plain objects, the same for any editor: CodeMirrorOptions.js turns them into the
// options of CodeMirror's autocompletion, and efxCompletions (src/efxCompletions.js) gives them to an
// application without an editor.

import { ensureSyntaxTree, syntaxTree } from '@codemirror/language';
import * as terms from '../parser.terms.js';
import { efxSymbols } from '../../efxSymbols.js';
import { WORDS } from '../../efxWordPattern.js';
import { completionItems } from '../generated/completions.js';
import { CompletionItems } from './CompletionItems.js';
import { ExpectedTokens } from './ExpectedTokens.js';
import { Variables } from './Variables.js';

// The word before the cursor, as efxWordPattern.js tells, or the `$` of a variable alone: a number or
// a minus starts no word, so typing one opens no list and an option never replaces it.
const WORD = new RegExp(`(?:${WORDS[2]}|\\$)?`);

/** A whole word, as typed: what the items offered for a word go on being valid for while it is typed. */
export const WHOLE_WORD = new RegExp(`^${WORD.source}$`);

// The tokens that decide the options besides the words: an expression can start, a field id, a
// node id, a variable, template text.
const ASKED = [terms.OpenParenthesis, terms.FieldId, terms.NodeId, terms.VariablePrefix, terms.FreeText];

// The end of a word that spells a token with the DISPLAY that it can hold, as OTHERWISE DISPLAY.
const DISPLAY = ' DISPLAY';

// The alternatives of a template line that invoke a template, and those that display one.
const INVOKING = new Set(['ChooseInvokeTemplate', 'WhenInvokeTemplate', 'InvokeTemplate']);
const DISPLAYING = new Set(['ChooseNormalTemplate', 'WhenNormalTemplate', 'DisplayNormalTemplate', 'ChooseHeadingTemplate',
  'WhenHeadingTemplate', 'DisplayHeadingTemplate', 'WhenMaskedTemplate', 'UnlessMaskedTemplate']);
// The nodes of a whole template line: the line, and each kind of line it is.
const LINES = new Set(['TemplateLine', 'HeadingLine', 'BulletedLine', 'NormalLine', 'InvokingLine']);

// The nodes inside which nothing is offered.
const QUIET = new Set(['Comment', 'StringLiteral']);

const ITEMS = new CompletionItems(completionItems);

export class EfxCompletions {
  #parser;

  /** The completions of the language a parser reads. */
  constructor(parser) {
    this.#parser = parser;
  }

  /**
   * What is offered for the word before the cursor of a CompletionContext: `from`, where the word
   * starts, and the items; or null when there are none to offer.
   */
  complete(context) {
    const word = context.matchBefore(WORD);
    if (EfxCompletions.#isQuiet(context.state, word.from)) {
      return null;
    }
    const hashed = this.#hashedWords(context.state, word);
    if (hashed !== null && word.from < word.to) {
      return hashed;
    }
    // After a `#` alone, the words of the line where it can go on with them, as after an outline
    // marker, when they are asked for; the words with a `#` where it cannot, and while it is typed.
    const offered = this.#offered(context, word);
    return hashed !== null && (offered === null || offered.items.length === 0) ? hashed : offered;
  }

  /** What is offered for the word, with the `#` before it, if any, not part of it. */
  #offered(context, word) {
    if (word.from === word.to && !context.explicit) {
      return null;
    }
    const expected = new ExpectedTokens(this.#parser, context.state, word.from, ASKED);
    if (expected.has(terms.FreeText) && !context.explicit) {
      return null;
    }
    const items = [
      ...EfxCompletions.#wordItems(expected, context.state, word.from),
      ...EfxCompletions.#symbolItems(expected, context.state),
      ...EfxCompletions.#variableItems(expected, context.state, word.from),
    ];
    return { from: word.from, items };
  }

  /**
   * The words that start with a `#` which the parser can take at a `#` before the word, as the names
   * of the parts of the header section, where the `#` with the word typed after it starts one of them
   * (`#`, `#HE`, `#in`): those words, which replace the word with its `#`; or null. Otherwise the `#`
   * is not part of the word: after the `#` of an outline marker the line goes on with its words
   * (`#DISPLAY`), and no item is a tag or a shorthand label.
   */
  #hashedWords(state, word) {
    const hash = word.from - 1;
    if (hash < 0 || state.sliceDoc(hash, word.from) !== '#') {
      return null;
    }
    const words = new ExpectedTokens(this.#parser, state, hash, []).words().filter((candidate) => candidate.startsWith('#'));
    return words.some((candidate) => candidate.startsWith(`#${word.text}`))
      ? { from: hash, items: words.map((candidate) => ITEMS.itemFor(candidate, false)) }
      : null;
  }

  static #isQuiet(state, pos) {
    const node = syntaxTree(state).resolveInner(pos, -1);
    return QUIET.has(node.name) && node.from < pos;
  }

  static #wordItems(expected, state, from) {
    const expressionStarts = expected.has(terms.OpenParenthesis);
    const words = expected.words();
    // Only a word spelled with DISPLAY at its end needs the alternative before the cursor.
    const invoking = words.some((word) => word.endsWith(DISPLAY)) && EfxCompletions.#followsInvokingAlternative(state, from);
    return words.filter((word) => !(invoking && word.endsWith(DISPLAY))).map((word) => ITEMS.itemFor(word, expressionStarts));
  }

  /**
   * Whether the cursor follows an alternative of a template line that invokes a template, after which
   * the line can only invoke: the lexer reads OTHERWISE and OTHERWISE DISPLAY as the same token, which
   * the parser takes in a line that invokes too, so the DISPLAY spelling is left out there.
   */
  static #followsInvokingAlternative(state, pos) {
    // The editor may not have parsed as far as the cursor yet; the completions' own parse
    // (ExpectedTokens) found the parser can go on there, so the text before the cursor holds no error.
    const tree = ensureSyntaxTree(state, pos, Infinity) ?? syntaxTree(state);
    for (let node = tree.resolveInner(pos, -1); node !== null; node = node.parent) {
      if (INVOKING.has(node.name)) {
        return true;
      }
      if (DISPLAYING.has(node.name)) {
        return false;
      }
      // Between the alternatives and the `;`, the cursor is in the line itself, after its alternatives
      // and the comments after them.
      if (LINES.has(node.name)) {
        let before = node.childBefore(pos);
        while (before?.name === 'Comment') {
          before = before.prevSibling;
        }
        return INVOKING.has(before?.name);
      }
    }
    return false;
  }

  static #symbolItems(expected, state) {
    const { fields, nodes } = state.facet(efxSymbols);
    // Each id with its type, if the application gives one.
    const items = (entries, kind) => entries.map((entry) => (typeof entry === 'string'
      ? { label: entry, kind, insert: entry }
      : { label: entry.id, kind, ...(entry.type === undefined ? {} : { type: entry.type }), insert: entry.id }));
    return [
      ...(expected.has(terms.FieldId) ? items(fields, 'field') : []),
      ...(expected.has(terms.NodeId) ? items(nodes, 'node') : []),
    ];
  }

  static #variableItems(expected, state, pos) {
    if (!expected.has(terms.VariablePrefix)) {
      return [];
    }
    return new Variables(state).usableAt(pos).map((name) => ({ label: name, kind: 'variable', insert: name }));
  }
}
