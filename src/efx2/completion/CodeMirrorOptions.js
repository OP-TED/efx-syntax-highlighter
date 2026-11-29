// The completion items of EfxCompletions as the options of CodeMirror's autocompletion: each kind of
// item with the type of option that picks its icon; a field or node with its type, or else with what
// it is; a function call as a snippet, its parameters fields to fill in, with its signatures as
// information. The options go on being valid while the word they replace is typed.

import { snippetCompletion } from '@codemirror/autocomplete';
import { WHOLE_WORD } from './EfxCompletions.js';

// The type of option of each kind of item, which picks its icon.
const TYPES = { keyword: 'keyword', function: 'function', property: 'property', field: 'constant', node: 'namespace', variable: 'variable' };

/** The result of a completion source for what EfxCompletions offers, null when it offers nothing. */
export function codeMirrorResult(offered) {
  return offered === null ? null : { from: offered.from, options: offered.items.map(optionOf), validFor: WHOLE_WORD };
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
