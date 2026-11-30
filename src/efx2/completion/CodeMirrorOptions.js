// The completion items of EfxCompletions as the options of CodeMirror's autocompletion: each kind of
// item with the type of option that picks its icon; a field or node with its type, or else with what
// it is; a function call as a snippet, its parameters fields to fill in, with its signatures as
// information. The options go on being valid while the word they replace is typed, as long as the
// editor would offer the same for it (EfxCompletions.js): a word after a `#` can become one with its
// `#` as it is typed or deleted (`#WI`, `#`, `#i` gives `#include`), so there the editor asks again
// at each change; and the options of a word with its `#` are valid while the word, with at least one
// letter after its `#`, starts one of them: the editor asks again when the `#` is deleted, when a
// letter that starts none is typed (`#D` after `#` in a main section gives the line's words, `WITH`),
// and for the `#` alone, after which the line's words can come first.

import { snippetCompletion } from '@codemirror/autocomplete';
import { WHOLE_WORD } from './EfxCompletions.js';

// The type of option of each kind of item, which picks its icon.
const TYPES = { keyword: 'keyword', function: 'function', property: 'property', field: 'constant', node: 'namespace', variable: 'variable' };

/**
 * The result of a completion source for what EfxCompletions offers at the cursor of a
 * CompletionContext, null when it offers nothing.
 */
export function codeMirrorResult(offered, context) {
  if (offered === null) {
    return null;
  }
  const options = offered.items.map(optionOf);
  // Only a word with its `#` starts with one: any other is a name, an id or a variable, or is empty.
  const hashed = offered.from < context.pos && context.state.sliceDoc(offered.from, offered.from + 1) === '#';
  return { from: offered.from, options, validFor: hashed ? (text) => startsOne(text, options) : stillValid };
}

/** Whether the options of a word go on being valid for the text typed from `from`. */
function stillValid(text, from, to, state) {
  return WHOLE_WORD.test(text) && (from === 0 || state.sliceDoc(from - 1, from) !== '#');
}

/** Whether a word typed with its `#` and a letter at least starts one of the options. */
function startsOne(text, options) {
  return text.length > 1 && text.startsWith('#') && options.some(({ label }) => label.startsWith(text));
}

function optionOf({ label, kind, type, signatures, insert }) {
  switch (kind) {
    case 'function':
      return snippetCompletion(insert, { label, type: TYPES.function, detail: type, info: signatures.join('\n') });
    case 'field':
    case 'node':
      return { label, type: TYPES[kind], detail: type ?? kind };
    case 'variable':
      return { label, type: TYPES.variable };
    default:
      return { label, type: TYPES[kind], detail: type };
  }
}
