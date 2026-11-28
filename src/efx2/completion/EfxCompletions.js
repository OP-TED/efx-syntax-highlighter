// What the editor offers at the cursor, a completion source of @codemirror/autocomplete for the
// language of one kind of EFX text: the words the lexer reads there as tokens the parser can take
// (ExpectedTokens), as the toolkit's completion list describes them (CompletionItems); the field and
// node ids the application gives (efxSymbols) where the parser takes one; and the variables of the
// text (Variables) where it takes a `$`. The options replace the word before the cursor: a name, a
// field id with its part in parentheses (BT-26(m)-Lot) or a variable with its `$`. Nothing is offered
// inside a comment or a string. Template text takes any word, so where it can go the options are
// offered only when asked for, not while typing.

import { ensureSyntaxTree, syntaxTree } from '@codemirror/language';
import * as terms from '../parser.terms.js';
import { efxSymbols } from '../../efxSymbols.js';
import { completionItems } from '../generated/completions.js';
import { CompletionItems } from './CompletionItems.js';
import { ExpectedTokens } from './ExpectedTokens.js';
import { Variables } from './Variables.js';

// The word before the cursor: a name, which starts with a letter as the lexer's Identifier does, or a
// field id with its part in parentheses; with the `$` of a variable or without. A number or a minus
// starts no word, so typing one opens no list and an option never replaces it.
const NAME = String.raw`[A-Za-z_][\w-]*`;
const FIELD_ID_WITH_PART = String.raw`(?:BT|OPP|OPT|OPA)-\d+\((?:BT-\d*|[a-z])?\)?[\w-]*`;
const WORD = new RegExp(String.raw`\$?(?:${FIELD_ID_WITH_PART}|${NAME})?`);
const WHOLE_WORD = new RegExp(`^${WORD.source}$`);

// The tokens that decide the options besides the words: an expression can start, a field id, a
// node id, a variable, template text.
const ASKED = [terms.OpenParenthesis, terms.FieldId, terms.NodeId, terms.VariablePrefix, terms.FreeText];

// The end of a word that spells a token with the DISPLAY that it can hold, as OTHERWISE DISPLAY.
const DISPLAY = ' DISPLAY';

// The alternatives of a template line that invoke a template, and those that display one.
const INVOKING = new Set(['ChooseInvokeTemplate', 'WhenInvokeTemplate', 'InvokeTemplate']);
const DISPLAYING = new Set(['ChooseDisplayTemplate', 'WhenDisplayTemplate', 'DisplayTemplate']);

// The nodes inside which nothing is offered.
const QUIET = new Set(['Comment', 'StringLiteral']);

const ITEMS = new CompletionItems(completionItems);

export class EfxCompletions {
  #parser;

  /** The completions of the language a parser reads. */
  constructor(parser) {
    this.#parser = parser;
  }

  /** The options for the word before the cursor of a CompletionContext, or null when there are none to offer. */
  complete(context) {
    const word = context.matchBefore(WORD);
    if ((word.from === word.to && !context.explicit) || EfxCompletions.#isQuiet(context.state, word.from)) {
      return null;
    }
    const expected = new ExpectedTokens(this.#parser, context.state, word.from, ASKED);
    if (expected.has(terms.FreeText) && !context.explicit) {
      return null;
    }
    const options = [
      ...EfxCompletions.#wordOptions(expected, context.state, word.from),
      ...EfxCompletions.#symbolOptions(expected, context.state),
      ...EfxCompletions.#variableOptions(expected, context.state, word.from),
    ];
    return { from: word.from, options, validFor: WHOLE_WORD };
  }

  static #isQuiet(state, pos) {
    const node = syntaxTree(state).resolveInner(pos, -1);
    return QUIET.has(node.name) && node.from < pos;
  }

  static #wordOptions(expected, state, from) {
    const expressionStarts = expected.has(terms.OpenParenthesis);
    const words = expected.words();
    // Only a word spelled with DISPLAY at its end needs the alternative before the cursor.
    const invoking = words.some((word) => word.endsWith(DISPLAY)) && EfxCompletions.#followsInvokingAlternative(state, from);
    return words.filter((word) => !(invoking && word.endsWith(DISPLAY))).map((word) => ITEMS.optionFor(word, expressionStarts));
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
      if (node.name === 'TemplateLine') {
        let before = node.childBefore(pos);
        while (before?.name === 'Comment') {
          before = before.prevSibling;
        }
        return INVOKING.has(before?.name);
      }
    }
    return false;
  }

  static #symbolOptions(expected, state) {
    const { fields, nodes } = state.facet(efxSymbols);
    // Each id is shown with its type, if the application gives one, or else with what it is.
    const options = (entries, type, what) => entries.map((entry) => (typeof entry === 'string'
      ? { label: entry, type, detail: what }
      : { label: entry.id, type, detail: entry.type ?? what }));
    return [
      ...(expected.has(terms.FieldId) ? options(fields, 'constant', 'field') : []),
      ...(expected.has(terms.NodeId) ? options(nodes, 'namespace', 'node') : []),
    ];
  }

  static #variableOptions(expected, state, pos) {
    if (!expected.has(terms.VariablePrefix)) {
      return [];
    }
    return new Variables(state).usableAt(pos).map((name) => ({ label: name, type: 'variable' }));
  }
}
