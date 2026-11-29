// The completions at a position of an EFX text without an editor, for an application that offers them
// in its own way, such as an editor that is not CodeMirror: what an editor holding the text would
// offer at that position, from the same code (efx2/completion/EfxCompletions.js), as plain items.
import { CompletionContext } from "@codemirror/autocomplete";
import { ensureSyntaxTree } from "@codemirror/language";
import { EditorState, Text } from "@codemirror/state";
import { EfxCompletions } from "./efx2/completion/EfxCompletions.js";
import { efx, languageOf } from "./efxLanguage.js";
import { efxSymbols } from "./efxSymbols.js";

// The completions of each EFX-2 language, by its parser: EFX-1 offers none.
const COMPLETIONS = new Map();

/**
 * What an editor holding a text of one kind of EFX would offer with its cursor at a position, an
 * offset in the text: `from`, where the word that the items replace starts, the word running up to
 * the position; and the items, each with its label, its kind, its type if it has one, a function's
 * signatures, and the text that replaces the word, where a function's parameters are fields to fill
 * in, written as CodeMirror's snippets write them: `count(${field})`. After an error in the text
 * before the position, the items are none. Null where nothing is to be offered: in a comment or a
 * string, and in EFX-1, which has no completions; and, while typing, for an empty word and where
 * template text can go: `explicit` says that the completions are asked for. `fields` and `nodes` are
 * the field and node ids to offer, as efxSymbols takes them. The kinds and versions are those of
 * efx(); a position outside the text is refused with a RangeError.
 */
export function efxCompletions(text, position, kind, { version = 2, explicit = false, fields = [], nodes = [] } = {}) {
  const { parser } = languageOf(kind, version);
  if (!Number.isInteger(position) || position < 0 || position > text.length) {
    throw new RangeError(`The position ${position} is not in the text, which runs from 0 to ${text.length}.`);
  }
  if (version !== 2) {
    return null;
  }
  // The text as it is: an editor's state given a string makes each \r\n and \r a \n, which would move
  // the positions after them. Split at each \n, the \r of a line end stays in its line, as the lexer
  // reads it.
  const doc = Text.of(text.split("\n"));
  const created = EditorState.create({ doc, extensions: [efx(kind), efxSymbols.of({ fields, nodes })] });
  // The whole text parsed, as a variable declared anywhere in it is offered: an editor's state holds
  // only the part of the tree parsed when it was made, and takes the rest with its next transaction.
  ensureSyntaxTree(created, text.length, Infinity);
  const state = created.update({}).state;
  if (!COMPLETIONS.has(parser)) {
    COMPLETIONS.set(parser, new EfxCompletions(parser));
  }
  return COMPLETIONS.get(parser).complete(new CompletionContext(state, position, explicit));
}
